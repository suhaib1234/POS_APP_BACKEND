import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

@Schema({ _id: false })
export class OrderLineItem {
  @Prop({ required: true, min: 1 })
  itemNumber: number;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true, default: '' })
  nameHi: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, trim: true })
  category: string;

  @Prop({ trim: true, default: '🍽️' })
  emoji: string;

  @Prop({ default: true })
  isVeg: boolean;

  @Prop({ required: true, min: 1 })
  qty: number;
}

export type OrderDocument = HydratedDocument<Order>;

@Schema({
  collection: 'orders',
  ...defaultSchemaOptions,
})
export class Order {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 32 })
  orderCode: string;

  @Prop({ required: true, min: 1 })
  invoiceNo: number;

  @Prop({ required: true, trim: true, maxlength: 32 })
  tableNo: string;

  @Prop({ trim: true, default: 'Walk-in', maxlength: 120 })
  customerName: string;

  @Prop({ trim: true, maxlength: 30 })
  customerPhone: string;

  @Prop({ type: Types.ObjectId, ref: 'Cart' })
  cartId?: Types.ObjectId;

  @Prop({ trim: true, maxlength: 32 })
  cartCode?: string;

  @Prop({ required: true, min: 0 })
  subtotal: number;

  @Prop({ required: true, min: 0 })
  tax: number;

  @Prop({ default: 0, min: 0 })
  serviceCharge: number;

  @Prop({ default: 0, min: 0 })
  discountAmount: number;

  @Prop({ required: true, min: 0 })
  total: number;

  @Prop({
    required: true,
    enum: ['pending', 'preparing', 'ready', 'completed'],
    default: 'pending',
  })
  status: 'pending' | 'preparing' | 'ready' | 'completed';

  @Prop({ type: [OrderLineItem], default: [] })
  cart: OrderLineItem[];

  @Prop({
    required: true,
    enum: ['unpaid', 'partial', 'paid'],
    default: 'unpaid',
  })
  paymentStatus: 'unpaid' | 'partial' | 'paid';

  @Prop({ default: 0, min: 0 })
  paidAmount: number;

  @Prop({ default: false })
  isPaid: boolean;

  @Prop({ enum: ['cash', 'upi'] })
  paymentMethod?: 'cash' | 'upi';

  @Prop({ type: Types.ObjectId, ref: 'Promotion' })
  promotionId?: Types.ObjectId;

  @Prop({ trim: true, uppercase: true })
  promotionCode?: string;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop()
  completedAt?: Date;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ restaurantId: 1, orderCode: 1 }, { unique: true });
OrderSchema.index({ restaurantId: 1, invoiceNo: 1 }, { unique: true });
OrderSchema.index({ restaurantId: 1, status: 1, createdAt: -1 });
OrderSchema.index({ restaurantId: 1, paymentStatus: 1, createdAt: -1 });
OrderSchema.index({ restaurantId: 1, completedAt: -1 });
