import { Module } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { CategoriesService } from './categories.service.js';
import { ProductsController } from './products.controller.js';
import { AdminProductsController } from './admin-products.controller.js';
import { AdminCategoriesController, CategoriesController } from './categories.controller.js';

@Module({
  providers: [ProductsService, CategoriesService],
  controllers: [ProductsController, AdminProductsController, CategoriesController, AdminCategoriesController],
  exports: [ProductsService, CategoriesService],
})
export class ProductsModule {}
