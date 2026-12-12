import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type CashEntryDocument = HydratedDocument<CashEntry>;

@Schema({
  collection: 'cash_entries',
  ...defaultSchemaOptions,
})
export class CashEntry {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'CashierShift', required: true, index: true })
  shiftId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ required: true, enum: ['sale', 'cash_in', 'cash_out'] })
  type: 'sale' | 'cash_in' | 'cash_out';

  @Prop({ required: true, min: 0 })
  amount: number;

  @Prop({ trim: true })
  orderCode?: string;

  @Prop({ min: 1 })
  paymentNo?: number;

  @Prop({ trim: true, default: '' })
  note: string;
}

export const CashEntrySchema = SchemaFactory.createForClass(CashEntry);
CashEntrySchema.index({ restaurantId: 1, shiftId: 1, createdAt: -1 });
