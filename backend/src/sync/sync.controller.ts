import { Controller, Get, Param, Post, UseGuards, Body } from '@nestjs/common';
import { SyncService } from './sync.service.js';
import { JwtAuthGuard, Roles, RolesGuard, CurrentUser } from '../common/index.js';

@Controller('admin/sync')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class SyncController {
  constructor(private sync: SyncService) {}

  @Post('import-products')
  importProducts(@CurrentUser() user: any) {
    return this.sync.importProducts(user.id);
  }

  @Post('import-file')
  importFile(
    @Body() body: {
      csv?: string;
      filename?: string;
      contentBase64?: string;
      files?: Array<{ filename?: string; csv?: string; contentBase64?: string }>;
      mode?: string;
      defaultMarginPercent?: number;
    },
    @CurrentUser() user: any,
  ) {
    return this.sync.importFromFile(body, user.id);
  }

  @Post('prices-stock')
  syncPricesStock(@CurrentUser() user: any) {
    return this.sync.syncPricesAndStock(user.id);
  }

  @Post('order-statuses')
  syncOrderStatuses(@CurrentUser() user: any) {
    return this.sync.syncOrderStatuses(user.id);
  }

  @Post('dispatch-order')
  dispatchOrder(@Body() body: { orderId: string }, @CurrentUser() user: any) {
    return this.sync.dispatchApprovedOrder(body.orderId, user.id);
  }

  @Get('logs')
  logs() {
    return this.sync.listLogs();
  }

  @Get('logs/:id')
  log(@Param('id') id: string) {
    return this.sync.getLog(id);
  }
}
