import { Controller, Get, UseGuards } from '@nestjs/common';
import { SupplierService } from './supplier.service.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('admin/supplier')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class SupplierController {
  constructor(private supplier: SupplierService) {}

  @Get('status')
  status() {
    return this.supplier.getIntegrationStatus();
  }
}
