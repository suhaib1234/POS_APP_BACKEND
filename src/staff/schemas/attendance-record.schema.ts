import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type AttendanceRecordDocument = HydratedDocument<AttendanceRecord>;

@Schema({
  collection: 'attendance_records',
  ...defaultSchemaOptions,
})
export class AttendanceRecord {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, min: 1 })
  staffNumber: number;

  @Prop({ required: true, trim: true, maxlength: 20 })
  date: string;

  @Prop({ required: true, trim: true, maxlength: 10 })
  clockIn: string;

  @Prop({ trim: true, maxlength: 10, default: '' })
  clockOut: string;
}

export const AttendanceRecordSchema =
  SchemaFactory.createForClass(AttendanceRecord);
AttendanceRecordSchema.index(
  { restaurantId: 1, staffNumber: 1, date: 1 },
  { unique: true },
);
