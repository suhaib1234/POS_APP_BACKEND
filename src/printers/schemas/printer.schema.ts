import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type PrinterDocument = HydratedDocument<Printer>;

@Schema({
  collection: 'printers',
  ...defaultSchemaOptions,
})
export class Printer {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, trim: true, maxlength: 45 })
  ip: string;

  @Prop({ required: true, enum: ['receipt', 'kot'] })
  type: 'receipt' | 'kot';

  @Prop({ required: true, enum: ['58mm', '80mm'] })
  paperSize: '58mm' | '80mm';

  @Prop({ default: false })
  isDefault: boolean;

  @Prop({ default: false })
  isConnected: boolean;
}

export const PrinterSchema = SchemaFactory.createForClass(Printer);
PrinterSchema.index({ restaurantId: 1, name: 1 }, { unique: true });
