import { Controller, Get } from '@nestjs/common';
import { APP_NAME, APP_VERSION } from '../common/constants';

@Controller('health')
export class HealthController {
  @Get()
  check(): { status: string; service: string; version: string } {
    return { status: 'ok', service: APP_NAME, version: APP_VERSION };
  }
}
