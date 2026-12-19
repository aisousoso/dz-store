import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { OrdersService } from './orders.service.js';
import { JwtAuthGuard, Roles, RolesGuard, CurrentUser } from '../common/index.js';

@Controller('orders')
export class OrdersController {
  constructor(private orders: OrdersService) {}

  // Public: create order (checkout)
  @Post()
  create(@Body() body: any, @Req() req: any) {
    return this.orders.createPublicOrder(body, {
      ip: req.ip,
      userAgent: req.headers?.['user-agent'],
    });
  }

  // Public: track order by number + phone
  @Get('track')
  track(@Query('orderNumber') orderNumber: string, @Query('phone') phone: string) {
    return this.orders.getPublicOrder(orderNumber, phone);
  }
}

@Controller('admin/orders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class AdminOrdersController {
  constructor(private orders: OrdersService) {}

  @Get()
  list(@Query() query: any) {
    return this.orders.listAdmin(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.getById(id);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() body: { status: string; note?: string },
    @CurrentUser() user: any,
  ) {
    return this.orders.updateStatus(id, body.status, user.id, body.note);
  }
}
