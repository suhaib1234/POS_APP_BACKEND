import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RequestUser } from '../common/models/request-user.model';
import { rid } from '../common/utils/mongo.util';
import { roundMoney } from '../common/utils/money.util';
import {
  AttendanceRecord,
  AttendanceRecordDocument,
} from '../staff/schemas/attendance-record.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import { CashEntry, CashEntryDocument } from './schemas/cash-entry.schema';
import {
  CashierShift,
  CashierShiftDocument,
} from './schemas/cashier-shift.schema';

const CASH_ROLES = new Set(['Cashier', 'Manager']);

export function isCashRole(role: string) {
  return CASH_ROLES.has(role);
}

@Injectable()
export class CashierService {
  constructor(
    @InjectModel(CashierShift.name)
    private readonly shiftModel: Model<CashierShiftDocument>,
    @InjectModel(CashEntry.name)
    private readonly entryModel: Model<CashEntryDocument>,
    @InjectModel(AttendanceRecord.name)
    private readonly attendanceModel: Model<AttendanceRecordDocument>,
    @InjectModel(Staff.name)
    private readonly staffModel: Model<StaffDocument>,
  ) {}

  requireStaffToken(user: RequestUser) {
    if (user.type !== 'staff' || !user.staffNumber) {
      throw new ForbiddenException(
        'Staff PIN login required for this action',
      );
    }
  }

  private today() {
    return new Date().toISOString().slice(0, 10);
  }

  private nowTime() {
    return new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  private mapShift(shift: Record<string, unknown>) {
    const expected =
      shift.expectedCash ??
      roundMoney(
        Number(shift.openingAmount) +
          Number(shift.cashSalesTotal) +
          Number(shift.cashInTotal) -
          Number(shift.cashOutTotal),
      );

    return {
      id: String(shift._id ?? shift.id),
      staffNumber: shift.staffNumber,
      staffName: shift.staffName,
      staffRole: shift.staffRole,
      date: shift.date,
      clockInAt: shift.clockInAt,
      clockOutAt: shift.clockOutAt ?? null,
      openingAmount: shift.openingAmount,
      closingAmount: shift.closingAmount ?? null,
      cashSalesTotal: shift.cashSalesTotal,
      upiSalesTotal: shift.upiSalesTotal,
      orderCount: shift.orderCount,
      cashInTotal: shift.cashInTotal,
      cashOutTotal: shift.cashOutTotal,
      expectedCash: expected,
      variance: shift.variance ?? null,
      isOpen: shift.isOpen,
    };
  }

  async recordAttendanceClockIn(restaurantId: string, staffNumber: number) {
    const date = this.today();
    await this.attendanceModel.findOneAndUpdate(
      {
        restaurantId: rid(restaurantId),
        staffNumber,
        date,
      },
      {
        $setOnInsert: {
          restaurantId: rid(restaurantId),
          staffNumber,
          date,
        },
        $set: { clockIn: this.nowTime(), clockOut: '' },
      },
      { upsert: true },
    );
  }

  async recordAttendanceClockOut(restaurantId: string, staffNumber: number) {
    const date = this.today();
    await this.attendanceModel.updateOne(
      {
        restaurantId: rid(restaurantId),
        staffNumber,
        date,
      },
      { $set: { clockOut: this.nowTime() } },
    );
  }

  async openShift(
    restaurantId: string,
    staff: { staffNumber: number; name: string; role: string },
    openingAmount: number,
  ) {
    const existing = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber: staff.staffNumber,
        isOpen: true,
      })
      .lean()
      .exec();

    if (existing) {
      return this.mapShift(existing as unknown as Record<string, unknown>);
    }

    const date = this.today();
    const shift = await this.shiftModel.create({
      restaurantId: rid(restaurantId),
      staffNumber: staff.staffNumber,
      staffName: staff.name,
      staffRole: staff.role,
      date,
      clockInAt: new Date(),
      openingAmount,
      isOpen: true,
    });

    await this.attendanceModel.findOneAndUpdate(
      {
        restaurantId: rid(restaurantId),
        staffNumber: staff.staffNumber,
        date,
      },
      {
        $setOnInsert: {
          restaurantId: rid(restaurantId),
          staffNumber: staff.staffNumber,
          date,
        },
        $set: { clockIn: this.nowTime(), clockOut: '' },
      },
      { upsert: true },
    );

    return this.mapShift(shift.toObject() as unknown as Record<string, unknown>);
  }

  async closeShift(
    restaurantId: string,
    staffNumber: number,
    closingAmount: number,
  ) {
    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    if (!shift) {
      throw new NotFoundException('No open cashier shift found');
    }

    const expectedCash = roundMoney(
      shift.openingAmount +
        shift.cashSalesTotal +
        shift.cashInTotal -
        shift.cashOutTotal,
    );
    const variance = roundMoney(closingAmount - expectedCash);

    shift.closingAmount = closingAmount;
    shift.expectedCash = expectedCash;
    shift.variance = variance;
    shift.isOpen = false;
    shift.clockOutAt = new Date();
    await shift.save();

    const date = shift.date;
    await this.attendanceModel.updateOne(
      {
        restaurantId: rid(restaurantId),
        staffNumber,
        date,
      },
      { $set: { clockOut: this.nowTime() } },
    );

    return this.mapShift(shift.toObject() as unknown as Record<string, unknown>);
  }

  async getCurrentShift(restaurantId: string, staffNumber: number) {
    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .lean()
      .exec();

    if (!shift) return null;
    return this.mapShift(shift as unknown as Record<string, unknown>);
  }

  async recordCashSale(
    restaurantId: string,
    staffNumber: number,
    staffName: string,
    amount: number,
    orderCode: string,
    paymentNo: number,
  ) {
    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    if (!shift) return;

    shift.cashSalesTotal = roundMoney(shift.cashSalesTotal + amount);
    shift.orderCount += 1;
    await shift.save();

    await this.entryModel.create({
      restaurantId: rid(restaurantId),
      shiftId: shift._id,
      staffNumber,
      staffName,
      type: 'sale',
      amount,
      orderCode,
      paymentNo,
      note: `Cash payment for ${orderCode}`,
    });
  }

  async recordUpiSale(restaurantId: string, staffNumber: number, amount: number) {
    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    if (!shift) return;

    shift.upiSalesTotal = roundMoney(shift.upiSalesTotal + amount);
    shift.orderCount += 1;
    await shift.save();
  }

  async cashOut(
    restaurantId: string,
    user: RequestUser,
    amount: number,
    note?: string,
  ) {
    this.requireStaffToken(user);
    const staffNumber = user.staffNumber!;

    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    if (!shift) {
      throw new BadRequestException('Open a cashier shift before cash out');
    }

    shift.cashOutTotal = roundMoney(shift.cashOutTotal + amount);
    await shift.save();

    await this.entryModel.create({
      restaurantId: rid(restaurantId),
      shiftId: shift._id,
      staffNumber,
      staffName: shift.staffName,
      type: 'cash_out',
      amount,
      note: note?.trim() ?? 'Cash out',
    });

    return this.mapShift(shift.toObject() as unknown as Record<string, unknown>);
  }

  async cashIn(
    restaurantId: string,
    user: RequestUser,
    amount: number,
    note?: string,
  ) {
    this.requireStaffToken(user);
    const staffNumber = user.staffNumber!;

    const shift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    if (!shift) {
      throw new BadRequestException('Open a cashier shift before cash in');
    }

    shift.cashInTotal = roundMoney(shift.cashInTotal + amount);
    await shift.save();

    await this.entryModel.create({
      restaurantId: rid(restaurantId),
      shiftId: shift._id,
      staffNumber,
      staffName: shift.staffName,
      type: 'cash_in',
      amount,
      note: note?.trim() ?? 'Cash in',
    });

    return this.mapShift(shift.toObject() as unknown as Record<string, unknown>);
  }

  async closeShiftFromToken(
    restaurantId: string,
    user: RequestUser,
    closingAmount: number,
  ) {
    this.requireStaffToken(user);
    const staffNumber = user.staffNumber!;

    const openShift = await this.shiftModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber,
        isOpen: true,
      })
      .exec();

    let report;
    if (openShift) {
      report = await this.closeShift(
        restaurantId,
        staffNumber,
        closingAmount,
      );
    } else {
      const staff = await this.staffModel
        .findOne({
          restaurantId: rid(restaurantId),
          staffNumber,
          isActive: true,
        })
        .lean<{ name: string; role: string }>()
        .exec();

      report = this.mapShift({
        id: 'none',
        staffNumber,
        staffName: staff?.name ?? 'Staff',
        staffRole: staff?.role ?? 'Cashier',
        date: this.today(),
        clockInAt: new Date(),
        clockOutAt: new Date(),
        openingAmount: 0,
        closingAmount,
        cashSalesTotal: 0,
        upiSalesTotal: 0,
        orderCount: 0,
        cashInTotal: 0,
        cashOutTotal: 0,
        expectedCash: 0,
        variance: roundMoney(closingAmount),
        isOpen: false,
      });
      await this.recordAttendanceClockOut(restaurantId, staffNumber);
    }

    await this.staffModel.updateOne(
      { restaurantId: rid(restaurantId), staffNumber, isActive: true },
      { $set: { clockedIn: false } },
    );

    return report;
  }

  async listShiftReports(restaurantId: string, date?: string) {
    const day = date ?? this.today();
    const shifts = await this.shiftModel
      .find({ restaurantId: rid(restaurantId), date: day })
      .sort({ clockInAt: -1 })
      .lean()
      .exec();

    return shifts.map((s) =>
      this.mapShift(s as unknown as Record<string, unknown>),
    );
  }

  async getShiftReport(restaurantId: string, shiftId: string) {
    const shift = await this.shiftModel
      .findOne({ _id: shiftId, restaurantId: rid(restaurantId) })
      .lean()
      .exec();

    if (!shift) throw new NotFoundException('Shift report not found');

    const entries = await this.entryModel
      .find({ shiftId: new Types.ObjectId(shiftId) })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    return {
      shift: this.mapShift(shift as unknown as Record<string, unknown>),
      entries: entries.map((e) => ({
        id: String(e._id),
        type: e.type,
        amount: e.amount,
        orderCode: e.orderCode,
        paymentNo: e.paymentNo,
        note: e.note,
        createdAt: (e as { createdAt?: Date }).createdAt,
      })),
    };
  }
}
