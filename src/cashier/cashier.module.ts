import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { StaffModule } from '../staff/staff.module';
import {
  AttendanceRecord,
  AttendanceRecordSchema,
} from '../staff/schemas/attendance-record.schema';
import { Staff, StaffSchema } from '../staff/schemas/staff.schema';
import { CashierController } from './cashier.controller';
import { CashierService } from './cashier.service';
import { CashEntry, CashEntrySchema } from './schemas/cash-entry.schema';
import {
  CashierShift,
  CashierShiftSchema,
} from './schemas/cashier-shift.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CashierShift.name, schema: CashierShiftSchema },
      { name: CashEntry.name, schema: CashEntrySchema },
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
      { name: Staff.name, schema: StaffSchema },
    ]),
    forwardRef(() => StaffModule),
  ],
  controllers: [CashierController],
  providers: [CashierService],
  exports: [CashierService, MongooseModule],
})
export class CashierModule {}
