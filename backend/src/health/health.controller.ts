import { Controller, Get } from '@nestjs/common';
import { lookup } from 'node:dns';
import { createConnection } from 'node:net';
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

  // Temporary network diagnostic: exposes only host/port/IPs, never credentials.
  @Get('network')
  async network() {
    const raw = process.env.DATABASE_URL || '';
    const { createHash } = await import('node:crypto');
    const fingerprint = createHash('sha256').update(raw).digest('hex').slice(0, 16);
    try {
      const url = new URL(raw);
      const host = url.hostname;
      const port = Number(url.port || 5432);
      const addresses = await new Promise<string[]>((resolve, reject) => {
        lookup(host, { all: true }, (err, result) => {
          if (err) reject(err);
          else resolve(result.map((a) => `${a.family}:${a.address}`));
        });
      });
      const tcp = await new Promise<{ ok: boolean; local?: string; error?: string }>((resolve) => {
        const socket = createConnection({ host, port });
        const timer = setTimeout(() => {
          socket.destroy();
          resolve({ ok: false, error: 'timeout' });
        }, 4000);
        socket.once('connect', () => {
          clearTimeout(timer);
          const local = `${socket.localAddress}:${socket.localPort}`;
          socket.destroy();
          resolve({ ok: true, local });
        });
        socket.once('error', (error) => {
          clearTimeout(timer);
          resolve({ ok: false, error: error.message });
        });
      });
      return { host, port, addresses, tcp, len: raw.length, fingerprint, time: new Date().toISOString() };
    } catch (error) {
      return { error: (error as Error).message, len: raw.length, fingerprint, time: new Date().toISOString() };
    }
  }
}
