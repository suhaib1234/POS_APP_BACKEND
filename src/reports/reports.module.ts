import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CashSession, CashSessionSchema } from '../cash/schemas/cash-session.schema';
import { CashEntry, CashEntrySchema } from '../cashier/schemas/cash-entry.schema';
import {
  CashierShift,
  CashierShiftSchema,
} from '../cashier/schemas/cashier-shift.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Promotion, PromotionSchema } from '../promotions/schemas/promotion.schema';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: CashSession.name, schema: CashSessionSchema },
      { name: CashierShift.name, schema: CashierShiftSchema },
      { name: CashEntry.name, schema: CashEntrySchema },
      { name: Promotion.name, schema: PromotionSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
