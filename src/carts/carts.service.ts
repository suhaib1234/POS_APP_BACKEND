import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RequestUser } from '../common/models/request-user.model';
import { CounterService } from '../common/services/counter.service';
import { rid } from '../common/utils/mongo.util';
import { buildOrderPricing } from '../common/utils/order-pricing.util';
import { MenuService } from '../menu/menu.service';
import { PromotionsService } from '../promotions/promotions.service';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import {
  CheckoutCartDto,
  UpdateCartLinesDto,
  UpdateCartMetaDto,
} from './dto/cart.dto';
import { Cart, CartDocument } from './schemas/cart.schema';

export interface CartResponse {
  id: string;
  tableNo: string;
  customerName: string;
  customerPhone: string;
  lines: Array<{
    item: {
      id: number;
      name: string;
      nameHi: string;
      price: number;
      category: string;
      emoji: string;
      isVeg: boolean;
    };
    qty: number;
  }>;
  subtotal: number;
  serviceCharge: number;
  tax: number;
  discountAmount: number;
  total: number;
  promotionCode?: string;
  status: string;
  orderCode?: string;
}

function mapCartToResponse(cart: Cart): CartResponse {
  return {
    id: cart.cartCode,
    tableNo: cart.tableNo,
    customerName: cart.customerName,
    customerPhone: cart.customerPhone,
    lines: cart.lines.map((line) => ({
      item: {
        id: line.itemNumber,
        name: line.name,
        nameHi: line.nameHi,
        price: line.price,
        category: line.category,
        emoji: line.emoji,
        isVeg: line.isVeg,
      },
      qty: line.qty,
    })),
    subtotal: cart.subtotal,
    serviceCharge: cart.serviceCharge ?? 0,
    tax: cart.tax,
    discountAmount: cart.discountAmount,
    total: cart.total,
    promotionCode: cart.promotionCode,
    status: cart.status,
    orderCode: cart.orderCode,
  };
}

@Injectable()
export class CartsService {
  constructor(
    @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<RestaurantDocument>,
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    private readonly menuService: MenuService,
    private readonly promotionsService: PromotionsService,
    private readonly counterService: CounterService,
  ) {}

  async getActive(restaurantId: string, user: RequestUser) {
    const staff = await this.resolveStaff(restaurantId, user);
    let cart = await this.cartModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber: staff.staffNumber,
        status: 'active',
      })
      .lean()
      .exec();

    if (!cart) {
      const cartNo = await this.counterService.nextValue(restaurantId, 'cart');
      const created = await this.cartModel.create({
        restaurantId: rid(restaurantId),
        cartCode: `CAR-${String(cartNo).padStart(3, '0')}`,
        staffNumber: staff.staffNumber,
        staffName: staff.name,
        status: 'active',
      });
      cart = created.toObject();
    }

    return mapCartToResponse(cart as Cart);
  }

  async findOne(restaurantId: string, cartCode: string) {
    const cart = await this.cartModel
      .findOne({ restaurantId: rid(restaurantId), cartCode })
      .lean()
      .exec();
    if (!cart) throw new NotFoundException('Cart not found');
    return mapCartToResponse(cart as Cart);
  }

  async updateLines(
    restaurantId: string,
    user: RequestUser,
    cartCode: string,
    dto: UpdateCartLinesDto,
  ) {
    const activeCart = await this.getActiveDocument(restaurantId, cartCode);

    if (!dto.lines.length) {
      const cleared = await this.cartModel
        .findOneAndUpdate(
          { restaurantId: rid(restaurantId), cartCode, status: 'active' },
          {
            $set: {
              lines: [],
              subtotal: 0,
              serviceCharge: 0,
              tax: 0,
              discountAmount: 0,
              total: 0,
              promotionId: undefined,
              promotionCode: undefined,
            },
          },
          { new: true },
        )
        .lean()
        .exec();
      if (!cleared) throw new NotFoundException('Active cart not found');
      return mapCartToResponse(cleared as Cart);
    }

    const pricing = await this.buildPricing(
      restaurantId,
      dto.lines,
      activeCart.promotionCode,
    );
    const updated = await this.cartModel
      .findOneAndUpdate(
        { _id: activeCart._id, status: 'active' },
        {
          $set: {
            lines: pricing.lines,
            subtotal: pricing.subtotal,
            serviceCharge: pricing.serviceCharge,
            tax: pricing.tax,
            discountAmount: pricing.discountAmount,
            total: pricing.total,
            promotionId: pricing.promotionId,
            promotionCode: pricing.promotionCode,
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!updated) throw new NotFoundException('Active cart not found');
    return mapCartToResponse(updated as Cart);
  }

  async updateMeta(
    restaurantId: string,
    cartCode: string,
    dto: UpdateCartMetaDto,
  ) {
    const cart = await this.getActiveDocument(restaurantId, cartCode);
    const linesInput =
      cart.lines.length > 0
        ? cart.lines.map((line) => ({ itemId: line.itemNumber, qty: line.qty }))
        : [];

    let promotionCode = cart.promotionCode;
    if (dto.promotionCode === null) {
      promotionCode = undefined;
    } else if (dto.promotionCode !== undefined) {
      promotionCode = dto.promotionCode.trim().toUpperCase();
    }

    const pricing =
      linesInput.length > 0
        ? await this.buildPricing(restaurantId, linesInput, promotionCode)
        : {
            lines: cart.lines,
            subtotal: 0,
            serviceCharge: 0,
            tax: 0,
            discountAmount: 0,
            total: 0,
            promotionId: undefined,
            promotionCode: promotionCode || undefined,
          };

    const updated = await this.cartModel
      .findOneAndUpdate(
        { _id: cart._id, status: 'active' },
        {
          $set: {
            ...(dto.tableNo !== undefined && { tableNo: dto.tableNo }),
            ...(dto.customer !== undefined && {
              customerName: dto.customer.name?.trim() ?? '',
              customerPhone: dto.customer.phone?.trim() ?? '',
            }),
            lines: pricing.lines,
            subtotal: pricing.subtotal,
            serviceCharge: pricing.serviceCharge,
            tax: pricing.tax,
            discountAmount: pricing.discountAmount,
            total: pricing.total,
            promotionId: pricing.promotionId,
            promotionCode: pricing.promotionCode,
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!updated) throw new NotFoundException('Active cart not found');
    return mapCartToResponse(updated as Cart);
  }

  async abandon(restaurantId: string, cartCode: string) {
    const cart = await this.cartModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), cartCode, status: 'active' },
        { $set: { status: 'abandoned' } },
        { new: true },
      )
      .lean()
      .exec();
    if (!cart) throw new NotFoundException('Active cart not found');
    return mapCartToResponse(cart as Cart);
  }

  async markConverted(
    restaurantId: string,
    cartCode: string,
    orderCode: string,
  ) {
    await this.cartModel.updateOne(
      { restaurantId: rid(restaurantId), cartCode, status: 'active' },
      { $set: { status: 'converted', orderCode } },
    );
  }

  async checkoutPayload(
    restaurantId: string,
    user: RequestUser,
    cartCode: string,
  ) {
    const cart = await this.getActiveDocument(restaurantId, cartCode);
    if (!cart.lines.length) {
      throw new BadRequestException('Cart is empty');
    }

    const staff = await this.resolveStaff(restaurantId, user);
    return {
      cart,
      staff,
      tableNo: cart.tableNo || 'Takeaway',
      customerName: cart.customerName?.trim() || 'Walk-in',
      customerPhone: cart.customerPhone?.trim() ?? '',
      lines: cart.lines,
      subtotal: cart.subtotal,
      serviceCharge: cart.serviceCharge ?? 0,
      tax: cart.tax,
      discountAmount: cart.discountAmount,
      total: cart.total,
      promotionId: cart.promotionId,
      promotionCode: cart.promotionCode,
    };
  }

  private async getActiveDocument(restaurantId: string, cartCode: string) {
    const cart = await this.cartModel
      .findOne({
        restaurantId: rid(restaurantId),
        cartCode,
        status: 'active',
      })
      .lean()
      .exec();
    if (!cart) throw new NotFoundException('Active cart not found');
    return cart;
  }

  private async buildPricing(
    restaurantId: string,
    lines: Array<{ itemId: number; qty: number }>,
    promotionCode?: string,
  ) {
    const restaurant = await this.restaurantModel
      .findById(restaurantId)
      .lean()
      .exec();
    if (!restaurant) throw new NotFoundException('Restaurant not found');

    const itemNumbers = lines.map((line) => line.itemId);
    const menuItems = await this.menuService.findByItemNumbers(
      restaurantId,
      itemNumbers,
    );
    if (menuItems.length !== new Set(itemNumbers).size) {
      throw new BadRequestException('One or more menu items are invalid');
    }

    const promotion = promotionCode
      ? await this.promotionsService.findByCode(restaurantId, promotionCode)
      : null;

    return buildOrderPricing({
      restaurant,
      menuItems,
      cartInput: lines,
      promotion,
    });
  }

  private async resolveStaff(restaurantId: string, user: RequestUser) {
    if (user.staffNumber) {
      const staff = await this.staffModel
        .findOne({
          restaurantId: rid(restaurantId),
          staffNumber: user.staffNumber,
          isActive: true,
        })
        .lean()
        .exec();
      if (staff) return staff;
    }

    const fallback = await this.staffModel
      .findOne({ restaurantId: rid(restaurantId), isActive: true })
      .sort({ staffNumber: 1 })
      .lean()
      .exec();
    if (!fallback) throw new BadRequestException('No active staff found');
    return fallback;
  }
}
