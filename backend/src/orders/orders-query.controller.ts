import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OrdersService } from './orders.service.js';

// Controller terpisah khusus endpoint query lanjutan (statistik count & filter where)
// Dilindungi JwtAuthGuard karena mengakses data pesanan privat
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersQueryController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get('stats')
  @HttpCode(HttpStatus.OK)
  getStats() {
    return this.ordersService.getStats();
  }

  @Get('filter')
  @HttpCode(HttpStatus.OK)
  filterOrders(
    @Query('status') status?: string,
    @Query('keyword') keyword?: string,
  ) {
    return this.ordersService.filterOrders(status, keyword);
  }
}
