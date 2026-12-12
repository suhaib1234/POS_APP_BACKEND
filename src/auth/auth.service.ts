import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
import {
  CashierService,
  isCashRole,
} from '../cashier/cashier.service';
import { rid } from '../common/utils/mongo.util';
import { RequestUser } from '../common/models/request-user.model';
import { Restaurant, RestaurantDocument } from '../restaurants/schemas/restaurant.schema';
import { Staff, StaffDocument } from '../staff/schemas/staff.schema';
import { LoginDto } from './dto/login.dto';
import { PinLoginDto } from './dto/pin-login.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { User, UserDocument } from './schemas/user.schema';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Staff.name) private readonly staffModel: Model<StaffDocument>,
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<RestaurantDocument>,
    private readonly jwtService: JwtService,
    private readonly cashierService: CashierService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.userModel
      .findOne({ email: dto.email.trim().toLowerCase(), isActive: true })
      .select('+passwordHash')
      .lean<{ _id: unknown; email: string; name: string; role: 'owner' | 'admin'; restaurantId: unknown; passwordHash: string }>()
      .exec();

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const payload: JwtPayload = {
      sub: String(user._id),
      email: user.email,
      restaurantId: String(user.restaurantId),
      role: user.role,
      type: 'admin',
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        restaurantId: String(user.restaurantId),
      },
    };
  }

  async verifyPin(dto: PinLoginDto, restaurantId: string) {
    const staff = await this.staffModel
      .findOne({
        restaurantId: rid(restaurantId),
        staffNumber: dto.staffId,
        isActive: true,
      })
      .select('+pinHash')
      .lean<{
        _id: unknown;
        staffNumber: number;
        name: string;
        role: string;
        emoji: string;
        clockedIn: boolean;
        phone: string;
        email: string;
        joinDate: string;
        pinHash: string;
      }>()
      .exec();

    if (!staff) {
      throw new UnauthorizedException('Invalid staff or PIN');
    }

    const valid = await bcrypt.compare(dto.pin, staff.pinHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid staff or PIN');
    }

    const needsCash = isCashRole(staff.role);
    let shiftReport = null;
    const wasClockedIn = staff.clockedIn;

    if (!wasClockedIn) {
      if (needsCash && dto.openingAmount === undefined) {
        throw new BadRequestException(
          'Opening cash amount is required for cashier clock-in',
        );
      }

      if (needsCash) {
        shiftReport = await this.cashierService.openShift(
          restaurantId,
          {
            staffNumber: staff.staffNumber,
            name: staff.name,
            role: staff.role,
          },
          dto.openingAmount ?? 0,
        );
      } else {
        await this.cashierService.recordAttendanceClockIn(
          restaurantId,
          staff.staffNumber,
        );
      }

      await this.staffModel.updateOne(
        { _id: new Types.ObjectId(String(staff._id)) },
        { $set: { clockedIn: true } },
      );
    } else if (needsCash) {
      shiftReport = await this.cashierService.getCurrentShift(
        restaurantId,
        staff.staffNumber,
      );

      if (!shiftReport && dto.openingAmount !== undefined) {
        shiftReport = await this.cashierService.openShift(
          restaurantId,
          {
            staffNumber: staff.staffNumber,
            name: staff.name,
            role: staff.role,
          },
          dto.openingAmount,
        );
      }
    }

    const payload: JwtPayload = {
      sub: String(staff._id),
      email: staff.email,
      restaurantId,
      role: 'admin',
      staffId: String(staff._id),
      staffNumber: staff.staffNumber,
      staffRole: staff.role,
      type: 'staff',
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      staff: {
        id: staff.staffNumber,
        name: staff.name,
        role: staff.role,
        emoji: staff.emoji,
        clockedIn: true,
        phone: staff.phone,
        email: staff.email,
        joinDate: staff.joinDate,
      },
      action: wasClockedIn ? 'resume' : 'clock_in',
      requiresCash: needsCash,
      requiresOpeningCash: needsCash && !shiftReport,
      shiftReport,
    };
  }

  async listStaffForPinScreenBySlug(slug: string) {
    const restaurant = await this.restaurantModel
      .findOne({ slug: slug.toLowerCase(), isActive: true })
      .select('_id')
      .lean()
      .exec();

    if (!restaurant) {
      throw new UnauthorizedException('Restaurant not found');
    }

    return this.listStaffForPinScreen(String(restaurant._id));
  }

  async clockOutStaff(user: RequestUser) {
    if (user.type !== 'staff' || !user.staffNumber) {
      throw new BadRequestException('Staff session required');
    }

    await this.cashierService.recordAttendanceClockOut(
      user.restaurantId,
      user.staffNumber,
    );

    await this.staffModel.updateOne(
      {
        restaurantId: rid(user.restaurantId),
        staffNumber: user.staffNumber,
        isActive: true,
      },
      { $set: { clockedIn: false } },
    );

    return { clockedOut: true, staffNumber: user.staffNumber };
  }

  async listStaffForPinScreen(restaurantId: string) {
    const staff = await this.staffModel
      .find({ restaurantId: rid(restaurantId), isActive: true })
      .sort({ staffNumber: 1 })
      .select('-pinHash')
      .lean()
      .exec();

    return staff.map((member) => ({
      id: member.staffNumber,
      name: member.name,
      role: member.role,
      emoji: member.emoji,
      clockedIn: member.clockedIn,
      phone: member.phone,
      email: member.email,
      joinDate: member.joinDate,
    }));
  }

  static hashPassword(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
  }

  static hashPin(plain: string): Promise<string> {
    return bcrypt.hash(plain, BCRYPT_ROUNDS);
  }
}
