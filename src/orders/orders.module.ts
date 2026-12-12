import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartsModule } from '../carts/carts.module';
import { CounterModule } from '../common/counter.module';
import { MenuModule } from '../menu/menu.module';
import { PaymentsModule } from '../payments/payments.module';
import { PromotionsModule } from '../promotions/promotions.module';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { Staff, StaffSchema } from '../staff/schemas/staff.schema';
import { FloorTable, FloorTableSchema } from '../tables/schemas/floor-table.schema';
import { Order, OrderSchema } from './schemas/order.schema';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  imports: [
    CounterModule,
    MenuModule,
    forwardRef(() => PromotionsModule),
    forwardRef(() => CartsModule),
    forwardRef(() => PaymentsModule),
    MongooseModule.forFeature([
      { name: Order.name, schema: OrderSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Staff.name, schema: StaffSchema },
      { name: FloorTable.name, schema: FloorTableSchema },
    ]),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
