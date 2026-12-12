import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

@Schema({ _id: false })
export class CashTransaction {
  @Prop({ required: true, enum: ['cash_sale', 'cash_in', 'cash_out'] })
  type: 'cash_sale' | 'cash_in' | 'cash_out';

  @Prop({ required: true, min: 0 })
  amount: number;

  @Prop({ trim: true, default: '' })
  note: string;

  @Prop({ required: true, trim: true, maxlength: 10 })
  time: string;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ trim: true })
  orderId?: string;
}

export type CashSessionDocument = HydratedDocument<CashSession>;

@Schema({
  collection: 'cash_sessions',
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      return ret;
    },
  },
})
export class CashSession {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 20 })
  date: string;

  @Prop({ required: true, min: 1 })
  openedByStaffNumber: number;

  @Prop({ required: true, trim: true })
  openedByName: string;

  @Prop({ required: true, min: 0 })
  openingAmount: number;

  @Prop({ type: Number, min: 0, default: null })
  closingAmount: number | null;

  @Prop({ default: true })
  isOpen: boolean;

  @Prop({ type: [CashTransaction], default: [] })
  transactions: CashTransaction[];
}

export const CashSessionSchema = SchemaFactory.createForClass(CashSession);
CashSessionSchema.index({ restaurantId: 1, date: 1 }, { unique: true });
CashSessionSchema.index({ restaurantId: 1, isOpen: 1 });
