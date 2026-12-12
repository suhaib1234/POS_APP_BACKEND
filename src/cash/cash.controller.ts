import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import {
  AddCashTransactionDto,
  CloseCashSessionDto,
  OpenCashSessionDto,
} from './dto/cash.dto';
import { CashService } from './cash.service';

@Controller('cash')
export class CashController {
  constructor(private readonly cashService: CashService) {}

  @Get('session/current')
  getCurrent(@CurrentUser() user: RequestUser) {
    return this.cashService.getCurrentSession(user.restaurantId);
  }

  @Post('session/open')
  open(@CurrentUser() user: RequestUser, @Body() dto: OpenCashSessionDto) {
    return this.cashService.openSession(user.restaurantId, dto);
  }

  @Post('session/close')
  close(@CurrentUser() user: RequestUser, @Body() dto: CloseCashSessionDto) {
    return this.cashService.closeSession(user.restaurantId, dto);
  }

  @Post('transactions')
  addTransaction(
    @CurrentUser() user: RequestUser,
    @Body() dto: AddCashTransactionDto,
  ) {
    return this.cashService.addTransaction(user.restaurantId, dto);
  }
}
