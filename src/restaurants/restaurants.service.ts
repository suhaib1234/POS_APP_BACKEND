import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { isDuplicateKeyError } from '../common/utils/mongo.util';
import { slugify } from '../common/utils/slug.util';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { Restaurant, RestaurantDocument } from './schemas/restaurant.schema';

@Injectable()
export class RestaurantsService {
  constructor(
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<RestaurantDocument>,
  ) {}

  async create(dto: CreateRestaurantDto) {
    const slug = dto.slug ?? slugify(dto.name);

    try {
      const restaurant = await this.restaurantModel.create({
        name: dto.name.trim(),
        slug,
        email: dto.email?.trim().toLowerCase(),
        phone: dto.phone?.trim(),
        address: dto.address?.trim(),
        city: dto.city?.trim(),
        state: dto.state?.trim(),
        zipCode: dto.zipCode?.trim(),
        country: dto.country?.trim().toUpperCase() ?? 'IN',
        timezone: dto.timezone ?? 'Asia/Kolkata',
        currency: dto.currency?.trim().toUpperCase() ?? 'INR',
        taxRate: dto.taxRate ?? 0.05,
        isActive: dto.isActive ?? true,
      });

      return this.toSettingsResponse(
        restaurant.toJSON() as unknown as Record<string, unknown>,
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          `Restaurant with slug "${slug}" already exists`,
        );
      }
      throw new InternalServerErrorException('Failed to create restaurant');
    }
  }

  async getById(restaurantId: string) {
    const restaurant = await this.restaurantModel.findById(restaurantId).lean().exec();
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return this.toSettingsResponse(
      restaurant as unknown as Record<string, unknown>,
    );
  }

  async getBySlug(slug: string) {
    const restaurant = await this.restaurantModel
      .findOne({ slug: slug.trim().toLowerCase(), isActive: true })
      .lean()
      .exec();
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    const settings = (restaurant.settings ?? {}) as unknown as Record<string, unknown>;
    return {
      name: restaurant.name,
      tagline: settings.tagline ?? '',
      city: restaurant.city ?? '',
      slug: restaurant.slug,
    };
  }

  async updateSettings(restaurantId: string, dto: UpdateSettingsDto) {
    const update: Record<string, unknown> = {};

    if (dto.name !== undefined) update.name = dto.name.trim();
    if (dto.phone !== undefined) update.phone = dto.phone.trim();
    if (dto.email !== undefined) update.email = dto.email.trim().toLowerCase();
    if (dto.address !== undefined) update.address = dto.address.trim();
    if (dto.city !== undefined) update.city = dto.city.trim();
    if (dto.state !== undefined) update.state = dto.state.trim();
    if (dto.pincode !== undefined) update.zipCode = dto.pincode.trim();
    if (dto.currency !== undefined) {
      update.currency = dto.currency.trim().toUpperCase();
    }
    if (dto.timezone !== undefined) update.timezone = dto.timezone.trim();
    if (dto.gstRate !== undefined) {
      update['settings.gstRate'] = dto.gstRate;
      update.taxRate = dto.gstRate / 100;
    }
    if (dto.serviceCharge !== undefined) {
      update['settings.serviceCharge'] = dto.serviceCharge;
    }
    if (dto.tagline !== undefined) update['settings.tagline'] = dto.tagline.trim();
    if (dto.gstin !== undefined) update['settings.gstin'] = dto.gstin.trim();
    if (dto.fssaiNo !== undefined) update['settings.fssaiNo'] = dto.fssaiNo.trim();
    if (dto.openTime !== undefined) update['settings.openTime'] = dto.openTime;
    if (dto.closeTime !== undefined) update['settings.closeTime'] = dto.closeTime;
    if (dto.openDays !== undefined) update['settings.openDays'] = dto.openDays;
    if (dto.modes !== undefined) update['settings.modes'] = dto.modes;
    if (dto.receiptFooter !== undefined) {
      update['settings.receiptFooter'] = dto.receiptFooter.trim();
    }
    if (dto.kotEnabled !== undefined) update['settings.kotEnabled'] = dto.kotEnabled;
    if (dto.autoPrintReceipt !== undefined) {
      update['settings.autoPrintReceipt'] = dto.autoPrintReceipt;
    }
    if (dto.upiVpa !== undefined) update['settings.upiVpa'] = dto.upiVpa.trim();

    const restaurant = await this.restaurantModel
      .findByIdAndUpdate(restaurantId, { $set: update }, { new: true })
      .lean()
      .exec();

    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return this.toSettingsResponse(
      restaurant as unknown as Record<string, unknown>,
    );
  }

  private toSettingsResponse(restaurant: Record<string, unknown>) {
    const settings = (restaurant.settings ?? {}) as unknown as Record<string, unknown>;

    return {
      id: String(restaurant._id ?? restaurant.id),
      slug: restaurant.slug,
      name: restaurant.name,
      tagline: settings.tagline ?? '',
      address: restaurant.address ?? '',
      city: restaurant.city ?? '',
      state: restaurant.state ?? '',
      pincode: restaurant.zipCode ?? '',
      phone: restaurant.phone ?? '',
      email: restaurant.email ?? '',
      gstin: settings.gstin ?? '',
      fssaiNo: settings.fssaiNo ?? '',
      openTime: settings.openTime ?? '11:00',
      closeTime: settings.closeTime ?? '23:00',
      openDays: settings.openDays ?? [],
      modes: settings.modes ?? { dineIn: true, takeaway: true, delivery: false },
      gstRate: settings.gstRate ?? 5,
      serviceCharge: settings.serviceCharge ?? 0,
      receiptFooter:
        settings.receiptFooter ?? 'Thank you for dining with us!',
      kotEnabled: settings.kotEnabled ?? true,
      autoPrintReceipt: settings.autoPrintReceipt ?? true,
      upiVpa: settings.upiVpa ?? '',
      currency: restaurant.currency ?? 'INR',
      timezone: restaurant.timezone ?? 'Asia/Kolkata',
      taxRate: restaurant.taxRate ?? 0.05,
    };
  }
}
