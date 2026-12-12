import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { mapInventoryToResponse } from '../common/mappers/response.mapper';
import { CounterService } from '../common/services/counter.service';
import { CreateInventoryDto } from './dto/inventory.dto';
import { UpdateInventoryDto } from './dto/inventory.dto';
import { InventoryItem, InventoryItemDocument } from './schemas/inventory-item.schema';

@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(InventoryItem.name)
    private readonly inventoryModel: Model<InventoryItemDocument>,
    private readonly counterService: CounterService,
  ) {}

  async findAll(restaurantId: string) {
    const items = await this.inventoryModel
      .find({ restaurantId })
      .sort({ category: 1, itemNumber: 1 })
      .lean()
      .exec();

    return items.map(mapInventoryToResponse);
  }

  async create(restaurantId: string, dto: CreateInventoryDto) {
    const itemNumber = await this.counterService.nextValue(
      restaurantId,
      'inventory',
    );

    const item = await this.inventoryModel.create({
      restaurantId: new Types.ObjectId(restaurantId),
      itemNumber,
      name: dto.name.trim(),
      category: dto.category.trim(),
      unit: dto.unit.trim(),
      currentStock: dto.currentStock,
      minStock: dto.minStock,
      costPrice: dto.costPrice,
      supplier: dto.supplier?.trim() ?? '',
      lastUpdated: new Date().toISOString().slice(0, 10),
    });

    return mapInventoryToResponse(item.toObject());
  }

  async update(
    restaurantId: string,
    itemNumber: number,
    dto: UpdateInventoryDto,
  ) {
    const item = await this.inventoryModel
      .findOneAndUpdate(
        { restaurantId, itemNumber },
        {
          $set: {
            ...(dto.name !== undefined && { name: dto.name.trim() }),
            ...(dto.category !== undefined && { category: dto.category.trim() }),
            ...(dto.unit !== undefined && { unit: dto.unit.trim() }),
            ...(dto.currentStock !== undefined && { currentStock: dto.currentStock }),
            ...(dto.minStock !== undefined && { minStock: dto.minStock }),
            ...(dto.costPrice !== undefined && { costPrice: dto.costPrice }),
            ...(dto.supplier !== undefined && { supplier: dto.supplier.trim() }),
            lastUpdated: new Date().toISOString().slice(0, 10),
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!item) throw new NotFoundException('Inventory item not found');
    return mapInventoryToResponse(item);
  }

  async remove(restaurantId: string, itemNumber: number) {
    const result = await this.inventoryModel
      .deleteOne({ restaurantId, itemNumber })
      .exec();

    if (result.deletedCount === 0) {
      throw new NotFoundException('Inventory item not found');
    }

    return { deleted: true, id: itemNumber };
  }
}
