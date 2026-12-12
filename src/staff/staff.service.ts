import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthService } from '../auth/auth.service';
import { CounterService } from '../common/services/counter.service';
import { mapStaffToResponse } from '../common/mappers/response.mapper';
import { isDuplicateKeyError, rid } from '../common/utils/mongo.util';
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import {
  AttendanceRecord,
  AttendanceRecordDocument,
} from './schemas/attendance-record.schema';
import { Staff, StaffDocument } from './schemas/staff.schema';

@Injectable()
export class StaffService {
  constructor(
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    @InjectModel(AttendanceRecord.name)
    private readonly attendanceModel: Model<AttendanceRecordDocument>,
    private readonly counterService: CounterService,
  ) {}

  async findAll(restaurantId: string) {
    const staff = await this.staffModel
      .find({ restaurantId: rid(restaurantId), isActive: true })
      .sort({ staffNumber: 1 })
      .lean()
      .exec();

    return staff.map(mapStaffToResponse);
  }

  async create(restaurantId: string, dto: CreateStaffDto) {
    const staffNumber = await this.counterService.nextValue(
      restaurantId,
      'staff',
    );

    try {
      const staff = await this.staffModel.create({
        restaurantId: new Types.ObjectId(restaurantId),
        staffNumber,
        name: dto.name.trim(),
        role: dto.role.trim(),
        emoji: dto.emoji ?? '👤',
        pinHash: await AuthService.hashPin(dto.pin),
        phone: dto.phone?.trim() ?? '',
        email: dto.email?.trim().toLowerCase() ?? '',
        joinDate: dto.joinDate ?? new Date().toISOString().slice(0, 10),
      });

      return mapStaffToResponse(staff.toObject());
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException('Staff member already exists');
      }
      throw error;
    }
  }

  async update(
    restaurantId: string,
    staffNumber: number,
    dto: UpdateStaffDto,
  ) {
    const update: Record<string, unknown> = {};

    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.role !== undefined) update.role = dto.role.trim();
    if (dto.emoji !== undefined) update.emoji = dto.emoji;
    if (dto.phone !== undefined) update.phone = dto.phone.trim();
    if (dto.email !== undefined) update.email = dto.email.trim().toLowerCase();
    if (dto.clockedIn !== undefined) update.clockedIn = dto.clockedIn;
    if (dto.isActive !== undefined) update.isActive = dto.isActive;
    if (dto.pin !== undefined) {
      update.pinHash = await AuthService.hashPin(dto.pin);
    }

    const staff = await this.staffModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), staffNumber, isActive: true },
        { $set: update },
        { new: true },
      )
      .lean()
      .exec();

    if (!staff) throw new NotFoundException('Staff member not found');
    return mapStaffToResponse(staff);
  }

  async remove(restaurantId: string, staffNumber: number) {
    const staff = await this.staffModel
      .findOneAndUpdate(
        { restaurantId: rid(restaurantId), staffNumber },
        { $set: { isActive: false, clockedIn: false } },
        { new: true },
      )
      .lean()
      .exec();

    if (!staff) throw new NotFoundException('Staff member not found');
    return { deleted: true, id: staffNumber };
  }

  async getTodayAttendance(restaurantId: string) {
    const date = new Date().toISOString().slice(0, 10);
    const records = await this.attendanceModel
      .find({ restaurantId: rid(restaurantId), date })
      .sort({ staffNumber: 1 })
      .lean()
      .exec();

    return records.map((record) => ({
      staffId: record.staffNumber,
      date: record.date,
      clockIn: record.clockIn,
      clockOut: record.clockOut,
    }));
  }
}
