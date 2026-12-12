import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type PaymentDocument = HydratedDocument<Payment>;

@Schema({
  collection: 'payments',
  ...defaultSchemaOptions,
})
export class Payment {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 32, index: true })
  orderCode: string;

  @Prop({ required: true, min: 1 })
  paymentNo: number;

  @Prop({ required: true, min: 0 })
  amount: number;

  @Prop({ required: true, enum: ['cash', 'upi'] })
  method: 'cash' | 'upi';

  @Prop({
    required: true,
    enum: ['completed', 'refunded'],
    default: 'completed',
  })
  status: 'completed' | 'refunded';

  @Prop({ min: 0 })
  cashTendered?: number;

  @Prop({ min: 0 })
  changeAmount?: number;

  @Prop({ trim: true, maxlength: 120 })
  upiReference?: string;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ trim: true, maxlength: 240 })
  note?: string;
}

export const PaymentSchema = SchemaFactory.createForClass(Payment);
PaymentSchema.index({ restaurantId: 1, orderCode: 1, paymentNo: 1 }, { unique: true });
PaymentSchema.index({ restaurantId: 1, createdAt: -1 });
