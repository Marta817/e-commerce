import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  // Endpoint health check ringan untuk memastikan server production aktif
  @Get('health')
  getHealth() {
    return {
      status: 'ok',
      service: 'storeku-backend',
      timestamp: new Date().toISOString(),
    };
  }
}
