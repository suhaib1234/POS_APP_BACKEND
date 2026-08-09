import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type RestaurantDocument = HydratedDocument<Restaurant>;

@Schema({
  collection: 'restaurants',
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

  @Prop({ trim: true, uppercase: true, default: 'US', maxlength: 2 })
  country: string;

  @Prop({ trim: true, default: 'America/New_York', maxlength: 64 })
  timezone: string;

  @Prop({ trim: true, uppercase: true, default: 'USD', maxlength: 3 })
  currency: string;

  @Prop({ default: 0, min: 0, max: 1 })
  taxRate: number;

  @Prop({ default: true })
  isActive: boolean;
}

export const RestaurantSchema = SchemaFactory.createForClass(Restaurant);

RestaurantSchema.index({ isActive: 1 });
