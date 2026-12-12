import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CheckoutCartDto } from '../carts/dto/cart.dto';
import { CartsService } from '../carts/carts.service';
import { OrderAuditService } from '../audit/order-audit.service';
import { RequestUser } from '../common/models/request-user.model';
import { mapOrderToResponse } from '../common/mappers/response.mapper';
import { CacheService } from '../common/cache/cache.service';
import { CounterService } from '../common/services/counter.service';
import { requireStaffToken } from '../common/utils/staff-auth.util';
import { dayRangeInTimezone } from '../common/utils/date.util';
import { rid } from '../common/utils/mongo.util';
import { roundMoney } from '../common/utils/money.util';
import { buildOrderPricing } from '../common/utils/order-pricing.util';
import { MenuService } from '../menu/menu.service';
import { PaymentsService } from '../payments/payments.service';
import { PromotionsService } from '../promotions/promotions.service';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import { FloorTable, FloorTableDocument } from '../tables/schemas/floor-table.schema';
import {
  CompleteOrderDto,
  CreateOrderDto,
  PayOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { Order, OrderDocument, OrderLineItem } from './schemas/order.schema';

const STATUS_FLOW: Record<
  Order['status'],
  Array<Order['status']>
> = {
  pending: ['preparing'],
  preparing: ['ready'],
  ready: [],
  completed: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    @InjectModel(FloorTable.name)
    private readonly tableModel: Model<FloorTableDocument>,
    private readonly menuService: MenuService,
    private readonly promotionsService: PromotionsService,
    private readonly counterService: CounterService,
    private readonly cache: CacheService,
    @Inject(forwardRef(() => CartsService))
    private readonly cartsService: CartsService,
    @Inject(forwardRef(() => PaymentsService))
    private readonly paymentsService: PaymentsService,
    private readonly auditService: OrderAuditService,
  ) {}

  async getAuditTrail(restaurantId: string, orderCode: string) {
    return this.auditService.findByOrder(restaurantId, orderCode);
  }

  private async bustOrderCache(restaurantId: string) {
    await this.cache.invalidatePrefix(`orders:active:${restaurantId}`);
  }

  async findActive(restaurantId: string) {
    const cacheKey = `orders:active:${restaurantId}`;
    const cached =
      await this.cache.get<ReturnType<typeof mapOrderToResponse>[]>(cacheKey);
    if (cached) return cached;

    const orders = await this.orderModel
      .find({
        restaurantId: rid(restaurantId),
        status: { $in: ['pending', 'preparing', 'ready'] },
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    const mapped = orders.map(mapOrderToResponse);
    await this.cache.set(cacheKey, mapped, 5);
    return mapped;
  }

  async findCompleted(restaurantId: string, date?: string) {
    const { start, end } = dayRangeInTimezone(date);

    const orders = await this.orderModel
      .find({
        restaurantId: rid(restaurantId),
        status: 'completed',
        completedAt: { $gte: start, $lte: end },
      })
      .sort({ completedAt: -1 })
      .lean()
      .exec();

    return orders.map(mapOrderToResponse);
  }

  async findOne(restaurantId: string, orderCode: string) {
    const order = await this.orderModel
      .findOne({ restaurantId: rid(restaurantId), orderCode })
      .lean()
      .exec();

    if (!order) throw new NotFoundException('Order not found');
    return mapOrderToResponse(order);
  }

  async createFromCart(
    restaurantId: string,
    user: RequestUser,
    cartCode: string,
    _dto: CheckoutCartDto,
  ) {
    requireStaffToken(user);

    const payload = await this.cartsService.checkoutPayload(
      restaurantId,
      user,
      cartCode,
    );

    const invoiceNo = await this.counterService.nextValue(
      restaurantId,
      'invoice',
    );
    const orderCode = `ORD-${String(invoiceNo).padStart(3, '0')}`;

    const order = await this.orderModel.create({
      restaurantId: rid(restaurantId),
      orderCode,
      invoiceNo,
      cartId: payload.cart._id,
      cartCode,
      tableNo: payload.tableNo,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      cart: payload.lines as OrderLineItem[],
      subtotal: payload.subtotal,
      serviceCharge: payload.serviceCharge ?? 0,
      tax: payload.tax,
      discountAmount: payload.discountAmount,
      total: payload.total,
      status: 'pending',
      paymentStatus: 'unpaid',
      isPaid: false,
      promotionId: payload.promotionId,
      promotionCode: payload.promotionCode,
      staffNumber: payload.staff.staffNumber,
      staffName: payload.staff.name,
    });

    await this.cartsService.markConverted(restaurantId, cartCode, orderCode);
    await this.syncTableOccupancy(
      restaurantId,
      payload.tableNo,
      orderCode,
      payload.customerName,
    );

    if (payload.promotionId && payload.discountAmount > 0) {
      await this.promotionsService.recordUsage(
        String(payload.promotionId),
        payload.discountAmount,
      );
    }

    await this.bustOrderCache(restaurantId);

    await this.auditService.log(
      restaurantId,
      orderCode,
      'cart_checkout',
      user,
      {
        staffName: payload.staff.name,
        staffRole: payload.staff.role,
        meta: { total: payload.total, tableNo: payload.tableNo },
      },
    );

    return mapOrderToResponse(order.toObject());
  }

  /** Legacy direct create — kept for backward compatibility */
  async create(restaurantId: string, user: RequestUser, dto: CreateOrderDto) {
    requireStaffToken(user);

    const restaurant = await this.restaurantModel
      .findById(restaurantId)
      .lean()
      .exec();
    if (!restaurant) throw new NotFoundException('Restaurant not found');

    const staff = await this.resolveStaff(restaurantId, user);
    const itemNumbers = dto.cart.map((line) => line.itemId);
    const menuItems = await this.menuService.findByItemNumbers(
      restaurantId,
      itemNumbers,
    );

    const promotion = dto.promotionCode
      ? await this.promotionsService.findByCode(restaurantId, dto.promotionCode)
      : null;

    const pricing = await buildOrderPricing({
      restaurant,
      menuItems,
      cartInput: dto.cart,
      promotion,
    });

    const invoiceNo = await this.counterService.nextValue(
      restaurantId,
      'invoice',
    );
    const orderCode = `ORD-${String(invoiceNo).padStart(3, '0')}`;

    const order = await this.orderModel.create({
      restaurantId: rid(restaurantId),
      orderCode,
      invoiceNo,
      tableNo: dto.tableNo,
      customerName: dto.customer?.name?.trim() || 'Walk-in',
      customerPhone: dto.customer?.phone?.trim() ?? '',
      cart: pricing.lines as OrderLineItem[],
      subtotal: pricing.subtotal,
      serviceCharge: pricing.serviceCharge,
      tax: pricing.tax,
      discountAmount: pricing.discountAmount,
      total: pricing.total,
      status: 'pending',
      paymentStatus: 'unpaid',
      isPaid: false,
      promotionId: pricing.promotionId,
      promotionCode: pricing.promotionCode,
      staffNumber: staff.staffNumber,
      staffName: staff.name,
    });

    await this.syncTableOccupancy(
      restaurantId,
      dto.tableNo,
      orderCode,
      order.customerName,
    );

    if (pricing.promotionId && pricing.discountAmount > 0) {
      await this.promotionsService.recordUsage(
        String(pricing.promotionId),
        pricing.discountAmount,
      );
    }

    await this.bustOrderCache(restaurantId);

    await this.auditService.log(restaurantId, orderCode, 'created', user, {
      staffName: staff.name,
      staffRole: staff.role,
      meta: { total: pricing.total, tableNo: dto.tableNo },
    });

    return mapOrderToResponse(order.toObject());
  }

  async updateStatus(
    restaurantId: string,
    user: RequestUser,
    orderCode: string,
    dto: UpdateOrderStatusDto,
  ) {
    requireStaffToken(user);
    const existing = await this.orderModel
      .findOne({ restaurantId: rid(restaurantId), orderCode })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Order not found');

    const allowed = STATUS_FLOW[existing.status] ?? [];
    if (!allowed.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot move order from ${existing.status} to ${dto.status}`,
      );
    }

    const order = await this.orderModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), orderCode },
        { $set: { status: dto.status } },
        { new: true },
      )
      .lean()
      .exec();

    if (!order) throw new NotFoundException('Order not found');

    const staff = await this.resolveStaff(restaurantId, user);
    await this.auditService.log(
      restaurantId,
      orderCode,
      'status_changed',
      user,
      {
        fromStatus: existing.status,
        toStatus: dto.status,
        staffName: staff.name,
        staffRole: staff.role,
      },
    );

    await this.bustOrderCache(restaurantId);
    return mapOrderToResponse(order);
  }

  async pay(
    restaurantId: string,
    user: RequestUser,
    orderCode: string,
    dto: PayOrderDto,
  ) {
    requireStaffToken(user);
    await this.paymentsService.recordPayment(restaurantId, user, orderCode, {
      method: dto.paymentMethod,
      amount: dto.amount,
      cashTendered: dto.cashTendered,
    });

    const order = await this.orderModel
      .findOne({ restaurantId: rid(restaurantId), orderCode })
      .lean()
      .exec();
    if (!order) throw new NotFoundException('Order not found');

    await this.bustOrderCache(restaurantId);
    return mapOrderToResponse(order);
  }

  async complete(
    restaurantId: string,
    user: RequestUser,
    orderCode: string,
    _dto: CompleteOrderDto,
  ) {
    requireStaffToken(user);
    const existing = await this.orderModel
      .findOne({ restaurantId: rid(restaurantId), orderCode })
      .lean()
      .exec();
    if (!existing) throw new NotFoundException('Order not found');

    if (existing.status === 'completed') {
      throw new BadRequestException('Order is already completed');
    }

    const paidAmount = roundMoney(
      existing.paidAmount ?? (existing.isPaid ? existing.total : 0),
    );
    const balanceDue = roundMoney(existing.total - paidAmount);

    if (existing.paymentStatus !== 'paid' && balanceDue > 0) {
      throw new BadRequestException(
        `Order is not fully paid. Balance due: ₹${balanceDue}`,
      );
    }

    const order = await this.orderModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), orderCode },
        {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            paymentStatus: 'paid',
            isPaid: true,
            paidAmount: existing.total,
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!order) throw new NotFoundException('Order not found');

    const staff = await this.resolveStaff(restaurantId, user);
    const paymentMethod =
      await this.paymentsService.getLatestPaymentMethod(
        restaurantId,
        orderCode,
      );
    await this.auditService.log(restaurantId, orderCode, 'completed', user, {
      staffName: staff.name,
      staffRole: staff.role,
      meta: { paymentMethod },
    });

    await this.releaseTable(restaurantId, order.tableNo);
    await this.bustOrderCache(restaurantId);
    return mapOrderToResponse(order);
  }

  private async resolveStaff(restaurantId: string, user: RequestUser) {
    const staffNumber = requireStaffToken(user);
    const staff = await this.staffModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isActive: true,
      })
      .lean()
      .exec();
    if (!staff) throw new BadRequestException('Staff member not found');
    return staff;
  }

  private async syncTableOccupancy(
    restaurantId: string,
    tableNo: string,
    orderCode: string,
    guestName: string,
  ) {
    if (tableNo === 'Takeaway') return;

    const match = tableNo.match(/T-(\d+)/i);
    if (!match) return;

    await this.tableModel.updateOne(
      { restaurantId: rid(restaurantId), number: Number(match[1]) },
      {
        $set: {
          status: 'occupied',
          guestName,
          orderId: orderCode,
        },
      },
    );
  }

  private async releaseTable(restaurantId: string, tableNo: string) {
    if (tableNo === 'Takeaway') return;
    const match = tableNo.match(/T-(\d+)/i);
    if (!match) return;

    await this.tableModel.updateOne(
      { restaurantId: rid(restaurantId), number: Number(match[1]) },
      {
        $set: {
          status: 'available',
          guestName: '',
          orderId: '',
        },
      },
    );
  }
}
