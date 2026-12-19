import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    super({ adapter });
  }

  async onModuleInit() {
    // Allow app to boot even if DB is not ready yet (dev setup). Queries will fail until DB is up.
    try {
      await this.$connect();
    } catch (e) {
      console.error('[Prisma] Initial connection failed. DB must be configured.', (e as Error).message);
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
