import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  private rangeQuery(date?: string, from?: string, to?: string) {
    return { date, from, to };
  }

  @Get('summary')
  summary(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getSummary(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }

  @Get('orders')
  orders(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getOrdersReport(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }

  @Get('items')
  items(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getItemsReport(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }

  @Get('promotions')
  promotions(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getPromotionsReport(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }

  @Get('cash')
  cash(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getCashReport(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }

  @Get('eod')
  eod(
    @CurrentUser() user: RequestUser,
    @Query('date') date?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.reportsService.getEodReport(
      user.restaurantId,
      this.rangeQuery(date, from, to),
    );
  }
}
