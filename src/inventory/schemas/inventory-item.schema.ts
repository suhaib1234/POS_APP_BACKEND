import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type InventoryItemDocument = HydratedDocument<InventoryItem>;

@Schema({
  collection: 'inventory_items',
  ...defaultSchemaOptions,
})
export class InventoryItem {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  itemNumber: number;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, trim: true, maxlength: 60 })
  category: string;

  @Prop({ required: true, trim: true, maxlength: 20 })
  unit: string;

  @Prop({ required: true, min: 0 })
  currentStock: number;

  @Prop({ required: true, min: 0 })
  minStock: number;

  @Prop({ required: true, min: 0 })
  costPrice: number;

  @Prop({ trim: true, maxlength: 120 })
  supplier: string;

  @Prop({ trim: true, maxlength: 20 })
  lastUpdated: string;
}

export const InventoryItemSchema = SchemaFactory.createForClass(InventoryItem);
InventoryItemSchema.index({ restaurantId: 1, itemNumber: 1 }, { unique: true });
InventoryItemSchema.index({ restaurantId: 1, category: 1 });
InventoryItemSchema.index({ restaurantId: 1, currentStock: 1 });
