import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/models/request-user.model';
import { OrdersService } from '../orders/orders.service';
import {
  CheckoutCartDto,
  UpdateCartLinesDto,
  UpdateCartMetaDto,
} from './dto/cart.dto';
import { CartsService } from './carts.service';

@Controller('carts')
export class CartsController {
  constructor(
    private readonly cartsService: CartsService,
    private readonly ordersService: OrdersService,
  ) {}

  @Get('active')
  getActive(@CurrentUser() user: RequestUser) {
    return this.cartsService.getActive(user.restaurantId, user);
  }

  @Get(':cartCode')
  findOne(
    @CurrentUser() user: RequestUser,
    @Param('cartCode') cartCode: string,
  ) {
    return this.cartsService.findOne(user.restaurantId, cartCode);
  }

  @Patch(':cartCode/lines')
  updateLines(
    @CurrentUser() user: RequestUser,
    @Param('cartCode') cartCode: string,
    @Body() dto: UpdateCartLinesDto,
  ) {
    return this.cartsService.updateLines(
      user.restaurantId,
      user,
      cartCode,
      dto,
    );
  }

  @Patch(':cartCode')
  updateMeta(
    @CurrentUser() user: RequestUser,
    @Param('cartCode') cartCode: string,
    @Body() dto: UpdateCartMetaDto,
  ) {
    return this.cartsService.updateMeta(user.restaurantId, cartCode, dto);
  }

  @Post(':cartCode/checkout')
  checkout(
    @CurrentUser() user: RequestUser,
    @Param('cartCode') cartCode: string,
    @Body() dto: CheckoutCartDto,
  ) {
    return this.ordersService.createFromCart(
      user.restaurantId,
      user,
      cartCode,
      dto,
    );
  }

  @Delete(':cartCode')
  abandon(
    @CurrentUser() user: RequestUser,
    @Param('cartCode') cartCode: string,
  ) {
    return this.cartsService.abandon(user.restaurantId, cartCode);
  }
}
