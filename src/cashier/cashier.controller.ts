import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/models/request-user.model';
import { CashierService } from './cashier.service';
import { CashInDto, CashOutDto, CloseShiftDto } from './dto/cashier.dto';

@Controller('cashier')
export class CashierController {
  constructor(private readonly cashierService: CashierService) {}

  @Get('shift/current')
  getCurrentShift(@CurrentUser() user: RequestUser) {
    this.cashierService.requireStaffToken(user);
    return this.cashierService.getCurrentShift(
      user.restaurantId,
      user.staffNumber!,
    );
  }

  @Post('shift/close')
  closeShift(@CurrentUser() user: RequestUser, @Body() dto: CloseShiftDto) {
    return this.cashierService.closeShiftFromToken(
      user.restaurantId,
      user,
      dto.closingAmount,
    );
  }

  @Post('cash-out')
  cashOut(@CurrentUser() user: RequestUser, @Body() dto: CashOutDto) {
    return this.cashierService.cashOut(
      user.restaurantId,
      user,
      dto.amount,
      dto.note,
    );
  }

  @Post('cash-in')
  cashIn(@CurrentUser() user: RequestUser, @Body() dto: CashInDto) {
    return this.cashierService.cashIn(
      user.restaurantId,
      user,
      dto.amount,
      dto.note,
    );
  }

  @Get('shifts')
  listShifts(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
  ) {
    return this.cashierService.listShiftReports(user.restaurantId, date);
  }

  @Get('shifts/:id')
  getShift(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
  ) {
    return this.cashierService.getShiftReport(user.restaurantId, id);
  }
}
