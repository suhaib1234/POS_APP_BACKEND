import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CashierModule } from '../cashier/cashier.module';
import { CounterModule } from '../common/counter.module';
import { CashModule } from '../cash/cash.module';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Staff, StaffSchema } from '../staff/schemas/staff.schema';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';
import { Payment, PaymentSchema } from './schemas/payment.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Payment.name, schema: PaymentSchema },
      { name: Order.name, schema: OrderSchema },
      { name: Staff.name, schema: StaffSchema },
    ]),
    CounterModule,
    forwardRef(() => CashModule),
    forwardRef(() => CashierModule),
  ],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
