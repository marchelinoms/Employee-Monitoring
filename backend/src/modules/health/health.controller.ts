import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return {
      status: 'ok',
      service: 'employee-monitoring-backend',
      timestamp: new Date().toISOString(),
    };
  }
}