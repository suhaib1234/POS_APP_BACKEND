export class RequestUser {
  sub!: string;
  email!: string;
  restaurantId!: string;
  role!: 'owner' | 'admin';
  staffId?: string;
  staffNumber?: number;
  staffRole?: string;
  type!: 'admin' | 'staff';
}
