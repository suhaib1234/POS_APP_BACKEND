import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/models/request-user.model';
import { CreatePaymentDto } from './dto/payment.dto';
import { PaymentsService } from './payments.service';

@Controller('orders/:orderCode/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  findByOrder(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
  ) {
    return this.paymentsService.findByOrder(user.restaurantId, orderCode);
  }

  @Post()
  create(
    @CurrentUser() user: RequestUser,
    @Param('orderCode') orderCode: string,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.paymentsService.recordPayment(
      user.restaurantId,
      user,
      orderCode,
      dto,
    );
  }
}
