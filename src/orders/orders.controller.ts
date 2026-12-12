import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import {
  CompleteOrderDto,
  CreateOrderDto,
  PayOrderDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  findActive(@CurrentUser() user: RequestUser) {
    return this.ordersService.findActive(user.restaurantId);
  }

  @Get('completed')
  findCompleted(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
  ) {
    return this.ordersService.findCompleted(user.restaurantId, date);
  }

  @Get(':orderCode/audit')
  getAudit(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
  ) {
    return this.ordersService.getAuditTrail(user.restaurantId, orderCode);
  }

  @Get(':orderCode')
  findOne(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
  ) {
    return this.ordersService.findOne(user.restaurantId, orderCode);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateOrderDto) {
    return this.ordersService.create(user.restaurantId, user, dto);
  }

  @Patch(':orderCode/status')
  updateStatus(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(
      user.restaurantId,
      user,
      orderCode,
      dto,
    );
  }

  @Post(':orderCode/payment')
  pay(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
    @Body() dto: PayOrderDto,
  ) {
    return this.ordersService.pay(user.restaurantId, user, orderCode, dto);
  }

  @Post(':orderCode/complete')
  complete(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
    @Body() dto: CompleteOrderDto,
  ) {
    return this.ordersService.complete(user.restaurantId, user, orderCode, dto);
  }
}
