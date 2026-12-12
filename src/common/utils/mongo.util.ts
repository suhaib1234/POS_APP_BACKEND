import { Types } from 'mongoose';

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: number }).code === 11000
  );
}

/** Cast tenant id for indexed MongoDB queries (Mongoose 9 strict matching). */
export function rid(restaurantId: string): Types.ObjectId {
  return new Types.ObjectId(restaurantId);
}
