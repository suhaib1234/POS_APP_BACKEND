import { Controller, Post, Query } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator';
import { SeedService } from './seed.service';

@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Public()
  @Post()
  run(@Query('force') force?: string) {
    return this.seedService.seed(force === 'true');
  }
}
