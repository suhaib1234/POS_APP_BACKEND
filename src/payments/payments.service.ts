import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { OrderAuditService } from '../audit/order-audit.service';
import { CashierService } from '../cashier/cashier.service';
import { CashService } from '../cash/cash.service';
import { RequestUser } from '../common/models/request-user.model';
import { mapPaymentToResponse } from '../common/mappers/response.mapper';
import { CounterService } from '../common/services/counter.service';
import { requireStaffToken } from '../common/utils/staff-auth.util';
import { rid } from '../common/utils/mongo.util';
import { roundMoney } from '../common/utils/money.util';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import { CreatePaymentDto } from './dto/payment.dto';
import { Payment, PaymentDocument } from './schemas/payment.schema';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel(Payment.name)
    private readonly paymentModel: Model<PaymentDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    private readonly counterService: CounterService,
    private readonly cashService: CashService,
    private readonly cashierService: CashierService,
    private readonly auditService: OrderAuditService,
  ) {}

  async findByOrder(restaurantId: string, orderCode: string) {
    const payments = await this.paymentModel
      .find({ restaurantId: rid(restaurantId), orderCode, status: 'completed' })
      .sort({ paymentNo: 1 })
      .lean()
      .exec();
    return payments.map(mapPaymentToResponse);
  }

  async getPaidAmount(restaurantId: string, orderCode: string): Promise<number> {
    const payments = await this.paymentModel
      .find({ restaurantId: rid(restaurantId), orderCode, status: 'completed' })
      .lean()
      .exec();
    return roundMoney(payments.reduce((sum, p) => sum + p.amount, 0));
  }

  async recordPayment(
    restaurantId: string,
    user: RequestUser,
    orderCode: string,
    dto: CreatePaymentDto,
  ) {
    requireStaffToken(user);

    const order = await this.orderModel
      .findOne({ restaurantId: rid(restaurantId), orderCode })
      .lean()
      .exec();

    if (!order) throw new NotFoundException('Order not found');
    if (order.status === 'completed') {
      throw new BadRequestException('Cannot pay a completed order');
    }

    const alreadyPaid = roundMoney(
      order.paidAmount ??
        (await this.getPaidAmount(restaurantId, orderCode)) ??
        (order.isPaid ? order.total : 0),
    );
    const balanceDue = roundMoney(order.total - alreadyPaid);

    if (balanceDue <= 0 || order.paymentStatus === 'paid') {
      throw new BadRequestException('Order is already fully paid');
    }

    const amount = roundMoney(dto.amount ?? balanceDue);
    if (amount <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero');
    }
    if (amount > balanceDue) {
      throw new BadRequestException(
        `Payment amount cannot exceed balance due (₹${balanceDue})`,
      );
    }

    const staff = await this.resolveStaff(restaurantId, user);

    let cashTendered: number | undefined;
    let changeAmount: number | undefined;
    if (dto.method === 'cash') {
      if (dto.cashTendered !== undefined && dto.cashTendered < amount) {
        throw new BadRequestException(
          'Cash tendered is less than payment amount',
        );
      }
      cashTendered = dto.cashTendered ?? amount;
      changeAmount = roundMoney(cashTendered - amount);
    }

    const paymentNo = await this.counterService.nextValue(
      restaurantId,
      'payment',
    );

    const payment = await this.paymentModel.create({
      restaurantId: rid(restaurantId),
      orderCode,
      paymentNo,
      amount,
      method: dto.method,
      status: 'completed',
      cashTendered,
      changeAmount,
      upiReference: dto.upiReference?.trim(),
      staffNumber: staff.staffNumber,
      staffName: staff.name,
      note: dto.note?.trim(),
    });

    const newPaidAmount = roundMoney(alreadyPaid + amount);
    const fullyPaid = newPaidAmount >= order.total;
    const paymentStatus = fullyPaid ? 'paid' : 'partial';

    await this.orderModel.updateOne(
      { _id: order._id },
      {
        $set: {
          paidAmount: newPaidAmount,
          paymentStatus,
          isPaid: fullyPaid,
          paymentMethod: dto.method,
        },
      },
    );

    if (dto.method === 'cash') {
      await this.cashService.recordSale(
        restaurantId,
        amount,
        orderCode,
        staff.name,
      );
      await this.cashierService.recordCashSale(
        restaurantId,
        staff.staffNumber,
        staff.name,
        amount,
        orderCode,
        paymentNo,
      );
    } else {
      await this.cashierService.recordUpiSale(
        restaurantId,
        staff.staffNumber,
        amount,
      );
    }

    await this.auditService.log(
      restaurantId,
      orderCode,
      'payment_recorded',
      user,
      {
        staffName: staff.name,
        staffRole: staff.role,
        meta: {
          method: dto.method,
          amount,
          paymentNo,
          cashTendered,
          changeAmount,
          paidAmount: newPaidAmount,
          balanceDue: roundMoney(order.total - newPaidAmount),
        },
      },
    );

    return mapPaymentToResponse(payment.toObject());
  }

  async getLatestPaymentMethod(restaurantId: string, orderCode: string) {
    const payment = await this.paymentModel
      .findOne({
        restaurantId: rid(restaurantId),
        orderCode,
        status: 'completed',
      })
      .sort({ paymentNo: -1 })
      .lean()
      .exec();
    return payment?.method;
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
}
