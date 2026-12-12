import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { defaultSchemaOptions } from '../../common/schemas/schema.helpers';

export type UserDocument = HydratedDocument<User>;

@Schema({
  collection: 'users',
  ...defaultSchemaOptions,
})
export class User {
  @Prop({ type: Types.ObjectId, ref: 'Restaurant', required: true, index: true })
  restaurantId: Types.ObjectId;

  @Prop({ required: true, trim: true, maxlength: 120 })
  name: string;

  @Prop({
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 255,
  })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ enum: ['owner', 'admin'], default: 'admin' })
  role: 'owner' | 'admin';

  @Prop({ default: true })
  isActive: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ restaurantId: 1, isActive: 1 });
