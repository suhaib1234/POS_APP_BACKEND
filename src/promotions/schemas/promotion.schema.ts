import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type PromotionDocument = HydratedDocument<Promotion>;

@Schema({
  collection: 'promotions',
  ...defaultSchemaOptions,
})
export class Promotion {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, trim: true, uppercase: true, maxlength: 32 })
  code: string;

  @Prop({ required: true, enum: ['percent', 'fixed', 'bxgy'] })
  type: 'percent' | 'fixed' | 'bxgy';

  @Prop({ required: true, min: 0 })
  value: number;

  @Prop({ min: 1 })
  buyQty?: number;

  @Prop({ min: 1 })
  getQty?: number;

  @Prop({ min: 0 })
  minOrder?: number;

  @Prop({ min: 0 })
  maxDiscount?: number;

  @Prop({ required: true })
  expiresAt: Date;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: 0, min: 0 })
  usageCount: number;

  @Prop({ default: 0, min: 0 })
  totalSaved: number;
}

export const PromotionSchema = SchemaFactory.createForClass(Promotion);
PromotionSchema.index({ restaurantId: 1, code: 1 }, { unique: true });
PromotionSchema.index({ restaurantId: 1, isActive: 1, expiresAt: 1 });
