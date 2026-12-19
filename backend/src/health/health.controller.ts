import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async check() {
    let db = 'down';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      db = 'up';
    } catch {
      db = 'down';
    }
    const hasSupplierConfig = !!(process.env.SAWA9LY_API_BASE_URL && process.env.SAWA9LY_API_KEY);
    return {
      status: 'ok',
      db,
      supplier: {
        configured: hasSupplierConfig,
        enabled: process.env.SAWA9LY_ENABLED === 'true',
        mode: 'OFFICIAL_API_ONLY',
        note: 'No scraping/unauthorized automation. Configure official Sawa9ly API credentials to enable.',
      },
      time: new Date().toISOString(),
    };
  }
}
