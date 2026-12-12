import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import {
  CreatePromotionDto,
  UpdatePromotionDto,
  ValidatePromotionDto,
} from './dto/promotion.dto';
import { PromotionsService } from './promotions.service';

@Controller('promotions')
export class PromotionsController {
  constructor(private readonly promotionsService: PromotionsService) {}

  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.promotionsService.findAll(user.restaurantId);
  }

  @Post('validate')
  validate(@CurrentUser() user: RequestUser, @Body() dto: ValidatePromotionDto) {
    return this.promotionsService.validate(user.restaurantId, dto);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreatePromotionDto) {
    return this.promotionsService.create(user.restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdatePromotionDto,
  ) {
    return this.promotionsService.update(user.restaurantId, id, dto);
  }
}
