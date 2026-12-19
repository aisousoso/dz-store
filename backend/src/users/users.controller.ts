import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Patch(':id/role')
  setRole(@Param('id') id: string, @Body() body: { role: 'ADMIN' | 'STAFF' | 'CUSTOMER' }) {
    return this.users.setRole(id, body.role);
  }
}
