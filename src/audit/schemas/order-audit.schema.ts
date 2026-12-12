import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type OrderAuditDocument = HydratedDocument<OrderAudit>;

@Schema({
  collection: 'order_audit_logs',
  ...defaultSchemaOptions,
})
export class OrderAudit {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, index: true })
  orderCode: string;

  @Prop({
    required: true,
    enum: [
      'created',
      'status_changed',
      'payment_recorded',
      'completed',
      'cart_checkout',
    ],
  })
  action:
    | 'created'
    | 'status_changed'
    | 'payment_recorded'
    | 'completed'
    | 'cart_checkout';

  @Prop({ trim: true })
  fromStatus?: string;

  @Prop({ trim: true })
  toStatus?: string;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ trim: true })
  staffRole?: string;

  @Prop({ type: Object, default: {} })
  meta: Record<string, unknown>;
}

export const OrderAuditSchema = SchemaFactory.createForClass(OrderAudit);
OrderAuditSchema.index({ restaurantId: 1, orderCode: 1, createdAt: -1 });
