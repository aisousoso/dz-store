import { Module } from '@nestjs/common';
import { SyncService } from './sync.service.js';
import { SyncController } from './sync.controller.js';
import { SupplierModule } from '../supplier/supplier.module.js';
import { ProductsModule } from '../products/products.module.js';
import { OrdersModule } from '../orders/orders.module.js';

@Module({
  imports: [SupplierModule, ProductsModule, OrdersModule],
  providers: [SyncService],
  controllers: [SyncController],
})
export class SyncModule {}
