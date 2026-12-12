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
import { CreatePrinterDto, UpdatePrinterDto } from './dto/printer.dto';
import { PrintersService } from './printers.service';

@Controller('printers')
export class PrintersController {
  constructor(private readonly printersService: PrintersService) {}

  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.printersService.findAll(user.restaurantId);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreatePrinterDto) {
    return this.printersService.create(user.restaurantId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdatePrinterDto,
  ) {
    return this.printersService.update(user.restaurantId, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.printersService.remove(user.restaurantId, id);
  }
}
