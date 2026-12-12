import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateSettingsDto } from './dto/update-settings.dto';
import { RestaurantsService } from './restaurants.service';

@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateRestaurantDto) {
    return this.restaurantsService.create(dto);
  }

  @Public()
  @Get('public')
  getPublic(@Query('slug') slug = 'spice-route') {
    return this.restaurantsService.getBySlug(slug);
  }

  @Get('me')
  getMine(@CurrentUser() user: RequestUser) {
    return this.restaurantsService.getById(user.restaurantId);
  }

  @Patch('me/settings')
  updateSettings(
    @CurrentUser() user: RequestUser,
    @Body() dto: UpdateSettingsDto,
  ) {
    return this.restaurantsService.updateSettings(user.restaurantId, dto);
  }
}
