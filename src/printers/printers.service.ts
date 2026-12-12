import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { mapPrinterToResponse } from '../common/mappers/response.mapper';
import { CreatePrinterDto, UpdatePrinterDto } from './dto/printer.dto';
import { Printer, PrinterDocument } from './schemas/printer.schema';

@Injectable()
export class PrintersService {
  constructor(
    @InjectModel(Printer.name)
    private readonly printerModel: Model<PrinterDocument>,
  ) {}

  async findAll(restaurantId: string) {
    const printers = await this.printerModel
      .find({ restaurantId })
      .sort({ isDefault: -1, name: 1 })
      .lean()
      .exec();

    return printers.map(mapPrinterToResponse);
  }

  async create(restaurantId: string, dto: CreatePrinterDto) {
    if (dto.isDefault) {
      await this.printerModel.updateMany(
        { restaurantId },
        { $set: { isDefault: false } },
      );
    }

    const printer = await this.printerModel.create({
      restaurantId: new Types.ObjectId(restaurantId),
      name: dto.name.trim(),
      ip: dto.ip.trim(),
      type: dto.type,
      paperSize: dto.paperSize,
      isDefault: dto.isDefault ?? false,
      isConnected: dto.isConnected ?? false,
    });

    return mapPrinterToResponse(printer.toObject());
  }

  async update(restaurantId: string, printerId: string, dto: UpdatePrinterDto) {
    if (dto.isDefault) {
      await this.printerModel.updateMany(
        { restaurantId },
        { $set: { isDefault: false } },
      );
    }

    const printer = await this.printerModel
      .findOneAndUpdate(
        { _id: printerId, restaurantId },
        { $set: dto },
        { new: true },
      )
      .lean()
      .exec();

    if (!printer) throw new NotFoundException('Printer not found');
    return mapPrinterToResponse(printer);
  }

  async remove(restaurantId: string, printerId: string) {
    const result = await this.printerModel
      .deleteOne({ _id: printerId, restaurantId })
      .exec();

    if (result.deletedCount === 0) {
      throw new NotFoundException('Printer not found');
    }

    return { deleted: true, id: printerId };
  }
}
