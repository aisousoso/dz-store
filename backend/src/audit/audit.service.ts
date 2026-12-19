import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  async log(params: {
    actorId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    before?: any;
    after?: any;
    ip?: string | null;
    userAgent?: string | null;
  }) {
    try {
      return await this.prisma.auditLog.create({
        data: {
          actorId: params.actorId || null,
          action: params.action,
          entityType: params.entityType,
          entityId: params.entityId || null,
          before: params.before ?? undefined,
          after: params.after ?? undefined,
          ip: params.ip || null,
          userAgent: params.userAgent || null,
        },
      });
    } catch (e) {
      // Audit must never break main flow, but should be visible in logs.
      console.error('[Audit] failed', e);
      return null;
    }
  }
}
