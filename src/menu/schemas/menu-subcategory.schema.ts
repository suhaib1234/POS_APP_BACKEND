import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type MenuSubcategoryDocument = HydratedDocument<MenuSubcategory>;

@Schema({ collection: 'menu_subcategories', ...defaultSchemaOptions })
export class MenuSubcategory {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  subcategoryNumber: number;

  @Prop({ required: true, min: 1 })
  categoryNumber: number;

  @Prop({ required: true, trim: true, maxlength: 60 })
  categoryName: string;

  @Prop({ required: true, trim: true, maxlength: 60 })
  name: string;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ default: 0 })
  sortOrder: number;
}

export const MenuSubcategorySchema = SchemaFactory.createForClass(MenuSubcategory);
MenuSubcategorySchema.index(
  { restaurantId: 1, subcategoryNumber: 1 },
  { unique: true },
);
MenuSubcategorySchema.index(
  { restaurantId: 1, categoryNumber: 1, name: 1 },
  { unique: true },
);
