import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type MenuCategoryDocument = HydratedDocument<MenuCategory>;

@Schema({ collection: 'menu_categories', ...defaultSchemaOptions })
export class MenuCategory {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  categoryNumber: number;

  @Prop({ required: true, trim: true, maxlength: 60 })
  name: string;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ default: 0 })
  sortOrder: number;
}

export const MenuCategorySchema = SchemaFactory.createForClass(MenuCategory);
MenuCategorySchema.index({ restaurantId: 1, categoryNumber: 1 }, { unique: true });
MenuCategorySchema.index({ restaurantId: 1, name: 1 }, { unique: true });
