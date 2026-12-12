import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

@Schema({ _id: false })
export class OrderModes {
  @Prop({ default: true })
  dineIn: boolean;

  @Prop({ default: true })
  takeaway: boolean;

  @Prop({ default: false })
  delivery: boolean;
}

@Schema({ _id: false })
export class RestaurantSettings {
  @Prop({ trim: true, maxlength: 200 })
  tagline?: string;

  @Prop({ trim: true, maxlength: 20 })
  pincode?: string;

  @Prop({ trim: true, uppercase: true, maxlength: 20 })
  gstin?: string;

  @Prop({ trim: true, maxlength: 20 })
  fssaiNo?: string;

  @Prop({ trim: true, maxlength: 10 })
  openTime?: string;

  @Prop({ trim: true, maxlength: 10 })
  closeTime?: string;

  @Prop({ type: [String], default: [] })
  openDays: string[];

  @Prop({ type: OrderModes, default: () => ({}) })
  modes: OrderModes;

  @Prop({ default: 5, min: 0, max: 100 })
  gstRate: number;

  @Prop({ default: 0, min: 0, max: 100 })
  serviceCharge: number;

  @Prop({ trim: true, maxlength: 240, default: 'Thank you for dining with us!' })
  receiptFooter?: string;

  @Prop({ default: true })
  kotEnabled?: boolean;

  @Prop({ default: true })
  autoPrintReceipt?: boolean;

  @Prop({ trim: true, maxlength: 120 })
  upiVpa?: string;
}

export type RestaurantDocument = HydratedDocument<Restaurant>;

@Schema({
  collection: 'restaurants',
  ...defaultSchemaOptions,
})
export class Restaurant {
  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true, maxlength: 120 })
  slug: string;

  @Prop({ trim: true, lowercase: true, maxlength: 255 })
  email?: string;

  @Prop({ trim: true, maxlength: 30 })
  phone?: string;

  @Prop({ trim: true, maxlength: 255 })
  address?: string;

  @Prop({ trim: true, maxlength: 100 })
  city?: string;

  @Prop({ trim: true, maxlength: 100 })
  state?: string;

  @Prop({ trim: true, maxlength: 20 })
  zipCode?: string;

  @Prop({ trim: true, uppercase: true, default: 'IN', maxlength: 2 })
  country: string;

  @Prop({ trim: true, default: 'Asia/Kolkata', maxlength: 64 })
  timezone: string;

  @Prop({ trim: true, uppercase: true, default: 'INR', maxlength: 3 })
  currency: string;

  @Prop({ default: 0.05, min: 0, max: 1 })
  taxRate: number;

  @Prop({ type: RestaurantSettings, default: () => ({}) })
  settings: RestaurantSettings;

  @Prop({ default: true })
  isActive: boolean;
}

export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);
RestaurantSchema.index({ isActive: 1 });
