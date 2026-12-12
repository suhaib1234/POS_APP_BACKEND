import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type MenuItemDocument = HydratedDocument<MenuItem>;

@Schema({
  collection: 'menu_items',
  ...defaultSchemaOptions,
})
export class MenuItem {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  itemNumber: number;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ trim: true, maxlength: 120 })
  nameHi: string;

  @Prop({ required: true, min: 0 })
  price: number;

  @Prop({ required: true, trim: true, maxlength: 60 })
  category: string;

  @Prop({ trim: true, maxlength: 60, default: '' })
  subcategory: string;

  @Prop({ trim: true, default: '🍽️', maxlength: 8 })
  emoji: string;

  @Prop({ default: true })
  isVeg: boolean;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ default: 0 })
  sortOrder: number;
}

export const MenuItemSchema = SchemaFactory.createForClass(MenuItem);
MenuItemSchema.index({ restaurantId: 1, itemNumber: 1 }, { unique: true });
MenuItemSchema.index({ restaurantId: 1, category: 1, isAvailable: 1 });
MenuItemSchema.index(
  { restaurantId: 1, name: 'text', nameHi: 'text' },
  { weights: { name: 2, nameHi: 1 } },
);
