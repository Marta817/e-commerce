import { Controller, Get, HttpCode, HttpStatus, Query } from '@nestjs/common';
import { OrdersService } from './orders.service.js';

// Controller terpisah khusus endpoint query lanjutan (Poin 6: statistik count & filter where)
// Dipisah supaya OrdersController CRUD dari Pekan 9 tetap utuh tanpa diubah
@Controller('orders')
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
