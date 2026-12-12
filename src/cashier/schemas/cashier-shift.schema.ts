import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type CashierShiftDocument = HydratedDocument<CashierShift>;

@Schema({
  collection: 'cashier_shifts',
  ...defaultSchemaOptions,
})
export class CashierShift {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ required: true, trim: true })
  staffRole: string;

  @Prop({ required: true, trim: true, maxlength: 20 })
  date: string;

  @Prop({ required: true })
  clockInAt: Date;

  @Prop({ type: Date, default: null })
  clockOutAt: Date | null;

  @Prop({ required: true, min: 0 })
  openingAmount: number;

  @Prop({ type: Number, min: 0, default: null })
  closingAmount: number | null;

  @Prop({ default: 0, min: 0 })
  cashSalesTotal: number;

  @Prop({ default: 0, min: 0 })
  upiSalesTotal: number;

  @Prop({ default: 0, min: 0 })
  orderCount: number;

  @Prop({ default: 0, min: 0 })
  cashInTotal: number;

  @Prop({ default: 0, min: 0 })
  cashOutTotal: number;

  @Prop({ type: Number, min: 0, default: null })
  expectedCash: number | null;

  @Prop({ type: Number, default: null })
  variance: number | null;

  @Prop({ default: true })
  isOpen: boolean;
}

export const CashierShiftSchema = SchemaFactory.createForClass(CashierShift);
CashierShiftSchema.index({ restaurantId: 1, staffNumber: 1, isOpen: 1 });
CashierShiftSchema.index({ restaurantId: 1, date: 1 });
