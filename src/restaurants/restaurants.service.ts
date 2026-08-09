import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { Restaurant, RestaurantDocument } from './schemas/restaurant.schema';

@Injectable()
export class RestaurantsService {
  constructor(
    @InjectModel(Restaurant.name)
    private readonly restaurantModel: Model<RestaurantDocument>,
  ) {}

  async create(dto: CreateRestaurantDto) {
    const slug = dto.slug ?? this.generateSlug(dto.name);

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
        country: dto.country?.trim().toUpperCase() ?? 'US',
        timezone: dto.timezone ?? 'America/New_York',
        currency: dto.currency?.trim().toUpperCase() ?? 'USD',
        taxRate: dto.taxRate ?? 0,
        isActive: dto.isActive ?? true,
      });

      return restaurant.toJSON();
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException(
          `Restaurant with slug "${slug}" already exists`,
        );
      }

      throw new InternalServerErrorException('Failed to create restaurant');
    }
  }

  private generateSlug(name: string): string {
    const base = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const suffix = Date.now().toString(36).slice(-4);
    return `${base}-${suffix}`;
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code: number }).code === 11000
    );
  }
}
