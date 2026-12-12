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
import { CreateStaffDto } from './dto/create-staff.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { StaffService } from './staff.service';

@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.staffService.findAll(user.restaurantId);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateStaffDto) {
    return this.staffService.create(user.restaurantId, dto);
  }

  @Patch(':staffNumber')
  update(
    @CurrentUser() user: RequestUser,
    @Param('staffNumber') staffNumber: string,
    @Body() dto: UpdateStaffDto,
  ) {
    return this.staffService.update(
      user.restaurantId,
      Number(staffNumber),
      dto,
    );
  }

  @Delete(':staffNumber')
  remove(
    @CurrentUser() user: RequestUser,
    @Param('staffNumber') staffNumber: string,
  ) {
    return this.staffService.remove(user.restaurantId, Number(staffNumber));
  }

  @Get('attendance')
  attendance(@CurrentUser() user: RequestUser) {
    return this.staffService.getTodayAttendance(user.restaurantId);
  }
}
