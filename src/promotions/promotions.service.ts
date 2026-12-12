import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { mapPromotionToResponse } from '../common/mappers/response.mapper';
import { calculatePromotionDiscount } from '../common/utils/promo.util';
import {
  CreatePromotionDto,
  UpdatePromotionDto,
  ValidatePromotionDto,
} from './dto/promotion.dto';
import { Promotion, PromotionDocument } from './schemas/promotion.schema';

@Injectable()
export class PromotionsService {
  constructor(
    @InjectModel(Promotion.name)
    private readonly promotionModel: Model<PromotionDocument>,
  ) {}

  async findAll(restaurantId: string) {
    const promotions = await this.promotionModel
      .find({ restaurantId })
      .sort({ isActive: -1, expiresAt: 1 })
      .lean()
      .exec();

    return promotions.map(mapPromotionToResponse);
  }

  async findByCode(restaurantId: string, code: string) {
    const promo = await this.promotionModel
      .findOne({
        restaurantId,
        code: code.trim().toUpperCase(),
        isActive: true,
        expiresAt: { $gte: new Date() },
      })
      .lean()
      .exec();

    if (!promo) {
      throw new BadRequestException('Invalid or expired promotion code');
    }

    return promo;
  }

  async validate(restaurantId: string, dto: ValidatePromotionDto) {
    const promo = await this.findByCode(restaurantId, dto.code);
    const discountAmount = calculatePromotionDiscount(
      promo,
      dto.subtotal,
      dto.cart.map((line) => ({ price: line.price, qty: line.qty })),
    );

    return {
      valid: discountAmount > 0 || promo.type === 'bxgy',
      promotion: mapPromotionToResponse(promo),
      discountAmount,
    };
  }

  async create(restaurantId: string, dto: CreatePromotionDto) {
    const promo = await this.promotionModel.create({
      restaurantId: new Types.ObjectId(restaurantId),
      name: dto.name.trim(),
      code: dto.code.trim().toUpperCase(),
      type: dto.type,
      value: dto.value,
      buyQty: dto.buyQty,
      getQty: dto.getQty,
      minOrder: dto.minOrder,
      maxDiscount: dto.maxDiscount,
      expiresAt: new Date(dto.expiresAt),
      isActive: dto.isActive ?? true,
    });

    return mapPromotionToResponse(promo.toObject());
  }

  async update(
    restaurantId: string,
    promotionId: string,
    dto: UpdatePromotionDto,
  ) {
    const promo = await this.promotionModel
      .findOneAndUpdate(
        { _id: promotionId, restaurantId },
        {
          $set: {
            ...(dto.name !== undefined && { name: dto.name.trim() }),
            ...(dto.code !== undefined && { code: dto.code.trim().toUpperCase() }),
            ...(dto.type !== undefined && { type: dto.type }),
            ...(dto.value !== undefined && { value: dto.value }),
            ...(dto.buyQty !== undefined && { buyQty: dto.buyQty }),
            ...(dto.getQty !== undefined && { getQty: dto.getQty }),
            ...(dto.minOrder !== undefined && { minOrder: dto.minOrder }),
            ...(dto.maxDiscount !== undefined && { maxDiscount: dto.maxDiscount }),
            ...(dto.expiresAt !== undefined && { expiresAt: new Date(dto.expiresAt) }),
            ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!promo) throw new NotFoundException('Promotion not found');
    return mapPromotionToResponse(promo);
  }

  async recordUsage(promotionId: string, savedAmount: number) {
    await this.promotionModel.updateOne(
      { _id: promotionId },
      {
        $inc: { usageCount: 1, totalSaved: savedAmount },
      },
    );
  }
}
