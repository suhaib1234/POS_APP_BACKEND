import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { RequestUser } from '../common/models/request-user.model';
import { rid } from '../common/utils/mongo.util';
import { OrderAudit, OrderAuditDocument } from './schemas/order-audit.schema';

export type OrderAuditAction = OrderAudit['action'];

@Injectable()
export class OrderAuditService {
  constructor(
    @InjectModel(OrderAudit.name)
    private readonly auditModel: Model<OrderAuditDocument>,
  ) {}

  async log(
    restaurantId: string,
    orderCode: string,
    action: OrderAuditAction,
    user: RequestUser,
    opts?: {
      fromStatus?: string;
      toStatus?: string;
      staffName?: string;
      staffRole?: string;
      meta?: Record<string, unknown>;
    },
  ) {
    if (!user.staffNumber) return;

    await this.auditModel.create({
      restaurantId: rid(restaurantId),
      orderCode,
      action,
      fromStatus: opts?.fromStatus,
      toStatus: opts?.toStatus,
      staffNumber: user.staffNumber,
      staffName: opts?.staffName ?? user.email,
      staffRole: opts?.staffRole,
      meta: opts?.meta ?? {},
    });
  }

  async findByOrder(restaurantId: string, orderCode: string) {
    const logs = await this.auditModel
      .find({ restaurantId: rid(restaurantId), orderCode })
      .sort({ createdAt: 1 })
      .lean()
      .exec();

    return logs.map((entry) => ({
      id: String(entry._id),
      orderCode: entry.orderCode,
      action: entry.action,
      fromStatus: entry.fromStatus,
      toStatus: entry.toStatus,
      staffNumber: entry.staffNumber,
      staffName: entry.staffName,
      staffRole: entry.staffRole,
      meta: entry.meta,
      createdAt: (entry as { createdAt?: Date }).createdAt,
    }));
  }
}
