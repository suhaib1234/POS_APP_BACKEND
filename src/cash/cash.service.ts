import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { mapCashSessionToResponse } from '../common/mappers/response.mapper';
import { AddCashTransactionDto, CloseCashSessionDto, OpenCashSessionDto } from './dto/cash.dto';
import { CashSession, CashSessionDocument } from './schemas/cash-session.schema';

@Injectable()
export class CashService {
  constructor(
    @InjectModel(CashSession.name)
    private readonly cashSessionModel: Model<CashSessionDocument>,
  ) {}

  async getCurrentSession(restaurantId: string) {
    const date = new Date().toISOString().slice(0, 10);
    let session = await this.cashSessionModel
      .findOne({ restaurantId, date, isOpen: true })
      .lean()
      .exec();

    if (!session) {
      session = await this.cashSessionModel
        .findOne({ restaurantId, date })
        .sort({ createdAt: -1 })
        .lean()
        .exec();
    }

    if (!session) {
      throw new NotFoundException('No cash session found for today');
    }

    return mapCashSessionToResponse(session);
  }

  async openSession(restaurantId: string, dto: OpenCashSessionDto) {
    const date = new Date().toISOString().slice(0, 10);

    const session = await this.cashSessionModel
      .findOneAndUpdate(
        { restaurantId, date },
        {
          $setOnInsert: {
            restaurantId: new Types.ObjectId(restaurantId),
            date,
            openedByStaffNumber: dto.openedByStaffNumber,
            openedByName: dto.openedByName,
            openingAmount: dto.openingAmount,
            closingAmount: null,
            isOpen: true,
            transactions: [],
          },
        },
        { upsert: true, new: true },
      )
      .lean()
      .exec();

    return mapCashSessionToResponse(session!);
  }

  async closeSession(restaurantId: string, dto: CloseCashSessionDto) {
    const date = new Date().toISOString().slice(0, 10);
    const session = await this.cashSessionModel
      .findOneAndUpdate(
        { restaurantId, date, isOpen: true },
        {
          $set: {
            isOpen: false,
            closingAmount: dto.closingAmount,
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!session) throw new NotFoundException('Open cash session not found');
    return mapCashSessionToResponse(session);
  }

  async addTransaction(restaurantId: string, dto: AddCashTransactionDto) {
    const date = new Date().toISOString().slice(0, 10);
    const time = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    const session = await this.cashSessionModel
      .findOneAndUpdate(
        { restaurantId, date, isOpen: true },
        {
          $push: {
            transactions: {
              type: dto.type,
              amount: dto.amount,
              note: dto.note ?? '',
              time,
              staffName: dto.staffName,
              orderId: dto.orderId,
            },
          },
        },
        { new: true },
      )
      .lean()
      .exec();

    if (!session) throw new NotFoundException('Open cash session not found');
    return mapCashSessionToResponse(session);
  }

  async recordSale(
    restaurantId: string,
    amount: number,
    orderId: string,
    staffName: string,
  ) {
    const date = new Date().toISOString().slice(0, 10);
    const time = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });

    await this.cashSessionModel.updateOne(
      { restaurantId, date, isOpen: true },
      {
        $push: {
          transactions: {
            type: 'cash_sale',
            amount,
            note: `Order ${orderId}`,
            time,
            staffName,
            orderId,
          },
        },
      },
      { upsert: false },
    );
  }
}
