import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Counter, CounterDocument } from '../schemas/counter.schema';

@Injectable()
export class CounterService {
  constructor(
    @InjectModel(Counter.name)
    private readonly counterModel: Model<CounterDocument>,
  ) {}

  async nextValue(restaurantId: string, key: string): Promise<number> {
    const counter = await this.counterModel
      .findOneAndUpdate(
        {
          restaurantId: new Types.ObjectId(restaurantId),
          key,
        },
        { $inc: { value: 1 } },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .lean()
      .exec();

    return counter!.value;
  }

  async setValue(
    restaurantId: string,
    key: string,
    value: number,
  ): Promise<void> {
    await this.counterModel.updateOne(
      { restaurantId: new Types.ObjectId(restaurantId), key },
      { $set: { value } },
      { upsert: true },
    );
  }
}
