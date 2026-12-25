import { Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('admin/products')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class AdminProductsController {
  constructor(private products: ProductsService) {}

  @Get()
  list(@Query() query: any) {
    return this.products.listAdmin(query);
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const p = await this.products.getById(id);
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  @Post()
  create(@Body() body: any) {
    return this.products.create(body);
  }

  @Post('bulk-publish')
  bulkPublish(@Body() body: any) {
    return this.products.bulkPublish(body || {});
  }

  @Post('bulk-category')
  bulkCategory(@Body() body: any) {
    return this.products.bulkAssignCategory(body || {});
  }

  @Post('apply-margin')
  applyMargin(@Body() body: any) {
    return this.products.applyGlobalMargin(body || {});
  }

  @Post('delete-all')
  @Roles('ADMIN')
  deleteAll(@Body() body: any, @CurrentUser() user: any) {
    return this.products.deleteAllProducts({ confirm: body?.confirm, actorId: user?.id });
  }

  @Post('import-xlsx')
  @Roles('ADMIN')
  importXlsx(@Body() body: any, @CurrentUser() user: any) {
    return this.products.importFromSheet({ ...body, actorId: user?.id });
  }

  @Post('arabic-names')
  @Roles('ADMIN')
  arabicNames(@Body() body: any, @CurrentUser() user: any) {
    return this.products.applyArabicNames({ actorId: user?.id, ids: body?.ids });
  }

  @Post('restore-bilingual-names')
  @Roles('ADMIN')
  restoreBilingualNames(@Body() body: any, @CurrentUser() user: any) {
    return this.products.restoreBilingualNames({ actorId: user?.id, ids: body?.ids });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    const p = await this.products.update(id, body);
    if (!p) throw new NotFoundException('Product not found');
    return p;
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.products.remove(id);
  }
}
