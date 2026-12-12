import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type StaffDocument = HydratedDocument<Staff>;

@Schema({
  collection: 'staff',
  ...defaultSchemaOptions,
})
export class Staff {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({ required: true, trim: true, maxlength: 60 })
  role: string;

  @Prop({ trim: true, default: '👤', maxlength: 8 })
  emoji: string;

  @Prop({ required: true, select: false })
  pinHash: string;

  @Prop({ default: false })
  clockedIn: boolean;

  @Prop({ trim: true, maxlength: 30 })
  phone: string;

  @Prop({ trim: true, lowercase: true, maxlength: 255 })
  email: string;

  @Prop({ trim: true, maxlength: 20 })
  joinDate: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const StaffSchema = SchemaFactory.createForClass(Staff);
StaffSchema.index({ restaurantId: 1, staffNumber: 1 }, { unique: true });
StaffSchema.index({ restaurantId: 1, clockedIn: 1, isActive: 1 });
