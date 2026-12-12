import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { Public } from '../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { PinLoginDto } from './dto/pin-login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('pin')
  @HttpCode(HttpStatus.OK)
  verifyPin(@Body() dto: PinLoginDto, @CurrentUser() user: RequestUser) {
    return this.authService.verifyPin(dto, user.restaurantId);
  }

  @Post('clock-out')
  @HttpCode(HttpStatus.OK)
  clockOutStaff(@CurrentUser() user: RequestUser) {
    return this.authService.clockOutStaff(user);
  }

  @Get('staff')
  listStaff(@CurrentUser() user: RequestUser) {
    return this.authService.listStaffForPinScreen(user.restaurantId);
  }

  @Public()
  @Get('staff/public')
  listStaffPublic(@Headers('x-restaurant-slug') slug?: string) {
    return this.authService.listStaffForPinScreenBySlug(
      slug ?? 'spice-route',
    );
  }
}
