import { Controller, Get, NotFoundException, Param, Query } from '@nestjs/common';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private products: ProductsService) {}

  @Get()
  list(@Query() query: any) {
    return this.products.listPublic(query);
  }

  @Get(':slug')
  async get(@Param('slug') slug: string) {
    const p = await this.products.getBySlug(slug);
    if (!p) throw new NotFoundException('المنتج غير موجود');
    return p;
  }
}
