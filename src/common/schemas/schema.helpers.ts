export const defaultSchemaOptions = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    versionKey: false,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
      ret.id = String(ret._id);
      delete ret._id;
      if ('pinHash' in ret) delete ret.pinHash;
      if ('passwordHash' in ret) delete ret.passwordHash;
      return ret;
    },
  },
};
