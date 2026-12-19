import { Body, Controller, Get, Param, Put, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { JwtAuthGuard, Roles, RolesGuard } from '../common/index.js';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class SettingsController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list() {
    const rows = await this.prisma.setting.findMany({ orderBy: { key: 'asc' } });
    return rows;
  }

  @Put(':key')
  async upsert(@Param('key') key: string, @Body() body: { value: any }) {
    return this.prisma.setting.upsert({
      where: { key },
      update: { value: body.value },
      create: { key, value: body.value },
    });
  }
}
