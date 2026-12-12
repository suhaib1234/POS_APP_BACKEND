import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { rid } from '../common/utils/mongo.util';
import { mapFloorTableToResponse } from '../common/mappers/response.mapper';
import { CreateTableDto, UpdateTableDto } from './dto/table.dto';
import { FloorTable, FloorTableDocument } from './schemas/floor-table.schema';

@Injectable()
export class TablesService {
  constructor(
    @InjectModel(FloorTable.name)
    private readonly tableModel: Model<FloorTableDocument>,
  ) {}

  async findAll(restaurantId: string, section?: string) {
    const filter: Record<string, unknown> = {
      restaurantId: rid(restaurantId),
    };
    if (section) filter.section = section;

    const tables = await this.tableModel
      .find(filter)
      .sort({ section: 1, number: 1 })
      .lean()
      .exec();

    return tables.map(mapFloorTableToResponse);
  }

  async create(restaurantId: string, dto: CreateTableDto) {
    const table = await this.tableModel.create({
      restaurantId: rid(restaurantId),
      number: dto.number,
      seats: dto.seats,
      shape: dto.shape,
      status: dto.status ?? 'available',
      section: dto.section,
      x: dto.x ?? 80,
      y: dto.y ?? 80,
      width: dto.width ?? (dto.shape === 'rectangle' ? 140 : 90),
      height: dto.height ?? (dto.shape === 'round' ? 80 : 90),
      guestName: '',
      orderId: '',
    });

    return mapFloorTableToResponse(table.toObject());
  }

  async update(restaurantId: string, tableId: string, dto: UpdateTableDto) {
    const table = await this.tableModel
      .findOneAndUpdate(
        { _id: tableId, restaurantId: rid(restaurantId) },
        { $set: dto },
        { new: true },
      )
      .lean()
      .exec();

    if (!table) throw new NotFoundException('Table not found');
    return mapFloorTableToResponse(table);
  }

  async remove(restaurantId: string, tableId: string) {
    const result = await this.tableModel
      .deleteOne({ _id: tableId, restaurantId: rid(restaurantId) })
      .exec();

    if (result.deletedCount === 0) {
      throw new NotFoundException('Table not found');
    }

    return { deleted: true, id: tableId };
  }
}
