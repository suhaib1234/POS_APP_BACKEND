import { ForbiddenException } from '@nestjs/common';
import { RequestUser } from '../models/request-user.model';

export function requireStaffToken(user: RequestUser) {
  if (user.type !== 'staff' || !user.staffNumber) {
    throw new ForbiddenException('Staff PIN login required for this action');
  }
  return user.staffNumber;
}
