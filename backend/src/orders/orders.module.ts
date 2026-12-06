import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { OrdersQueryController } from './orders-query.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  controllers: [OrdersQueryController, OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}

