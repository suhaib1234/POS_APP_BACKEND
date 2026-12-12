import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../auth/schemas/user.schema';
import { CounterModule } from '../common/counter.module';
import { CashSession, CashSessionSchema } from '../cash/schemas/cash-session.schema';
import { InventoryItem, InventoryItemSchema } from '../inventory/schemas/inventory-item.schema';
import { MenuCategory, MenuCategorySchema } from '../menu/schemas/menu-category.schema';
import { MenuItem, MenuItemSchema } from '../menu/schemas/menu-item.schema';
import { MenuSubcategory, MenuSubcategorySchema } from '../menu/schemas/menu-subcategory.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { Printer, PrinterSchema } from '../printers/schemas/printer.schema';
import { Promotion, PromotionSchema } from '../promotions/schemas/promotion.schema';
import { Restaurant, RestaurantSchema } from '../restaurants/schemas/restaurant.schema';
import { AttendanceRecord, AttendanceRecordSchema } from '../staff/schemas/attendance-record.schema';
import { Staff, StaffSchema } from '../staff/schemas/staff.schema';
import { FloorTable, FloorTableSchema } from '../tables/schemas/floor-table.schema';
import { SeedController } from './seed.controller';
import { SeedService } from './seed.service';

@Module({
  imports: [
    CounterModule,
    MongooseModule.forFeature([
      { name: Restaurant.name, schema: RestaurantSchema },
      { name: User.name, schema: UserSchema },
      { name: Staff.name, schema: StaffSchema },
      { name: MenuItem.name, schema: MenuItemSchema },
      { name: MenuCategory.name, schema: MenuCategorySchema },
      { name: MenuSubcategory.name, schema: MenuSubcategorySchema },
      { name: Promotion.name, schema: PromotionSchema },
      { name: FloorTable.name, schema: FloorTableSchema },
      { name: Order.name, schema: OrderSchema },
      { name: InventoryItem.name, schema: InventoryItemSchema },
      { name: Printer.name, schema: PrinterSchema },
      { name: CashSession.name, schema: CashSessionSchema },
      { name: AttendanceRecord.name, schema: AttendanceRecordSchema },
    ]),
  ],
  controllers: [SeedController],
  providers: [SeedService],
  exports: [SeedService],
})
export class SeedModule {}
