import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CounterModule } from '../common/counter.module';
import { MenuModule } from '../menu/menu.module';
import { OrdersModule } from '../orders/orders.module';
import { PromotionsModule } from '../promotions/promotions.module';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { Staff, StaffSchema } from '../staff/schemas/staff.schema';
import { CartsController } from './carts.controller';
import { CartsService } from './carts.service';
import { Cart, CartSchema } from './schemas/cart.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Cart.name, schema: CartSchema },
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: Staff.name, schema: StaffSchema },
    ]),
    CounterModule,
    MenuModule,
    PromotionsModule,
    forwardRef(() => OrdersModule),
  ],
  controllers: [CartsController],
  providers: [CartsService],
  exports: [CartsService],
})
export class CartsModule {}
