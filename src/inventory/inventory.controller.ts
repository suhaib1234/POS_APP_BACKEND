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
import { RequestUser } from '../common/decorators/current-user.decorator';
import { CreateInventoryDto, UpdateInventoryDto } from './dto/inventory.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.inventoryService.findAll(user.restaurantId);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateInventoryDto) {
    return this.inventoryService.create(user.restaurantId, dto);
  }

  @Patch(':itemNumber')
  update(
    @CurrentUser() user: RequestUser,
    @Param('itemNumber') itemNumber: string,
    @Body() dto: UpdateInventoryDto,
  ) {
    return this.inventoryService.update(
      user.restaurantId,
      Number(itemNumber),
      dto,
    );
  }

  @Delete(':itemNumber')
  remove(
    @CurrentUser() user: RequestUser,
    @Param('itemNumber') itemNumber: string,
  ) {
    return this.inventoryService.remove(
      user.restaurantId,
      Number(itemNumber),
    );
  }
}
