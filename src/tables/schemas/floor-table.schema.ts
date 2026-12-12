import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type FloorTableDocument = HydratedDocument<FloorTable>;

@Schema({
  collection: 'floor_tables',
  ...defaultSchemaOptions,
})
export class FloorTable {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  number: number;

  @Prop({ required: true, min: 1 })
  seats: number;

  @Prop({ required: true, enum: ['square', 'round', 'rectangle'] })
  shape: 'square' | 'round' | 'rectangle';

  @Prop({
    required: true,
    enum: ['available', 'occupied', 'reserved'],
    default: 'available',
  })
  status: 'available' | 'occupied' | 'reserved';

  @Prop({ required: true, trim: true, maxlength: 60 })
  section: string;

  @Prop({ required: true, default: 0 })
  x: number;

  @Prop({ required: true, default: 0 })
  y: number;

  @Prop({ required: true, default: 90 })
  width: number;

  @Prop({ required: true, default: 90 })
  height: number;

  @Prop({ trim: true, default: '' })
  guestName: string;

  @Prop({ trim: true, default: '' })
  orderId: string;
}

export const FloorTableSchema = SchemaFactory.createForClass(FloorTable);
FloorTableSchema.index({ restaurantId: 1, section: 1, number: 1 }, { unique: true });
FloorTableSchema.index({ restaurantId: 1, status: 1 });
