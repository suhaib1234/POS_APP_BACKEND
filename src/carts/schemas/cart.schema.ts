import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

@Schema({ _id: false })
export class CartLineItem {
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

export type CartDocument = HydratedDocument<Cart>;

@Schema({
  collection: 'carts',
  ...defaultSchemaOptions,
})
export class Cart {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 32 })
  cartCode: string;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true })
  staffName: string;

  @Prop({ trim: true, default: 'Takeaway', maxlength: 32 })
  tableNo: string;

  @Prop({ trim: true, default: '', maxlength: 120 })
  customerName: string;

  @Prop({ trim: true, default: '', maxlength: 30 })
  customerPhone: string;

  @Prop({ type: [CartLineItem], default: [] })
  lines: CartLineItem[];

  @Prop({ default: 0, min: 0 })
  subtotal: number;

  @Prop({ default: 0, min: 0 })
  tax: number;

  @Prop({ default: 0, min: 0 })
  serviceCharge: number;

  @Prop({ default: 0, min: 0 })
  discountAmount: number;

  @Prop({ default: 0, min: 0 })
  total: number;

  @Prop({ type: Types.ObjectId, ref: 'Promotion' })
  promotionId?: Types.ObjectId;

  @Prop({ trim: true, uppercase: true })
  promotionCode?: string;

  @Prop({
    required: true,
    enum: ['active', 'converted', 'abandoned'],
    default: 'active',
  })
  status: 'active' | 'converted' | 'abandoned';

  @Prop({ trim: true })
  orderCode?: string;
}

export const CartSchema = SchemaFactory.createForClass(Cart);
CartSchema.index({ restaurantId: 1, cartCode: 1 }, { unique: true });
CartSchema.index(
  { restaurantId: 1, staffNumber: 1, status: 1 },
  { partialFilterExpression: { status: 'active' } },
);
