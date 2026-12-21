import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AgentRules } from './agents.rules.js';

/**
 * Pricing/catalog agent: keeps a minimum margin on real supplier-backed products.
 * It never creates products and never reads from an unauthorized source.
 */
@Injectable()
export class CatalogAgentService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async run(rules: AgentRules) {
    if (!rules.pricing.autoApply) {
      return { skipped: true, reason: 'التسعير التلقائي معطّل في القواعد' };
    }

    const products = await this.prisma.product.findMany({
      where: { isActive: true, supplierProductId: { not: null } },
      take: 200,
      orderBy: { name: 'asc' },
    });

    let adjusted = 0;
    let failed = 0;

    for (const product of products) {
      try {
        const cost = Number(product.costPrice);
        const margin = Number(product.marginValue);
        const expected =
          product.marginType === 'PERCENT' ? Math.round(cost * (1 + margin / 100)) : Math.round(cost + margin);
        const floor = cost + rules.pricing.minProfitDzd;
        const target = Math.max(expected, floor);
        const ceiling = target * (1 + rules.pricing.maxChangePercent / 100);
        const current = Number(product.salePrice);

        // Leave normal prices alone: only repair margin violations or extreme drift.
        if (current >= floor && current <= ceiling) continue;

        await this.prisma.product.update({
          where: { id: product.id },
          data: { salePrice: new Prisma.Decimal(target) },
        });
        await this.audit.log({
          actorId: null,
          action: 'AGENT_PRICE_ADJUSTED',
          entityType: 'Product',
          entityId: product.id,
          before: { salePrice: current, costPrice: cost },
          after: { salePrice: target, marginType: product.marginType, marginValue: margin },
        });
        adjusted++;
      } catch (e: any) {
        failed++;
        await this.audit.log({
          actorId: null,
          action: 'AGENT_PRICE_ERROR',
          entityType: 'Product',
          entityId: product.id,
          after: { error: e?.message || String(e) },
        });
      }
    }

    return { checked: products.length, adjusted, failed };
  }
}
