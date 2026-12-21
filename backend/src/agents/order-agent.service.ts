import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AgentRules } from './agents.rules.js';

/**
 * Order-triage agent: validates pending orders against deterministic rules.
 * It can only move an order to APPROVED. It never calls the supplier and never
 * performs dispatch — that remains a separate, admin-authorized action.
 */
@Injectable()
export class OrderAgentService {
  constructor(
    private prisma: PrismaService,
    private orders: OrdersService,
    private audit: AuditService,
  ) {}

  async run(rules: AgentRules) {
    if (!rules.orders.autoApprove) {
      return { skipped: true, reason: 'الموافقة الآلية على الطلبات معطّلة في القواعد' };
    }

    const cutoff = new Date(Date.now() - rules.orders.minReviewMinutes * 60_000);
    const candidates = await this.prisma.order.findMany({
      where: { status: 'PENDING_REVIEW', createdAt: { lte: cutoff } },
      include: { items: true },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });

    let approved = 0;
    let flagged = 0;
    let failed = 0;

    for (const order of candidates) {
      const reasons: string[] = [];

      if (order.address.trim().length < rules.orders.minAddressLength) {
        reasons.push('العنوان قصير جداً');
      }
      if (!order.wilaya.trim() || !order.commune.trim()) {
        reasons.push('الولاية أو البلدية غير محددة');
      }
      if (order.items.length < 1 || order.items.length > rules.orders.maxItems) {
        reasons.push('عدد المنتجات خارج الحد المسموح');
      }
      if (Number(order.total) > rules.orders.maxTotalDzd) {
        reasons.push('مبلغ الطلب يتجاوز الحد المسموح');
      }

      const dayAgo = new Date(Date.now() - 24 * 60 * 60_000);
      const recentCount = await this.prisma.order.count({
        where: { customerPhone: order.customerPhone, createdAt: { gte: dayAgo }, id: { not: order.id } },
      });
      if (recentCount > rules.orders.maxOrdersPerPhone24h) {
        reasons.push(`طلبات متكررة من نفس الرقم خلال 24 ساعة (${recentCount})`);
      }

      const duplicate = await this.prisma.order.findFirst({
        where: {
          customerPhone: order.customerPhone,
          address: order.address,
          total: order.total,
          createdAt: { gte: new Date(Date.now() - 30 * 60_000) },
          id: { not: order.id },
        },
        select: { id: true },
      });
      if (duplicate) {
        reasons.push(' طلب مكرر محتمل خلال 30 دقيقة');
      }

      if (reasons.length > 0) {
        await this.prisma.message.create({
          data: {
            orderId: order.id,
            direction: 'INTERNAL',
            channel: 'SYSTEM',
            subject: 'عَلَم وكيل فرز الطلبات',
            body: reasons.join('؛ ').trim(),
            status: 'SENT',
            meta: { agent: 'order', reasons } as any,
          },
        });
        await this.audit.log({
          actorId: null,
          action: 'AGENT_ORDER_FLAGGED',
          entityType: 'Order',
          entityId: order.id,
          after: { reasons },
        });
        flagged++;
        continue;
      }

      try {
        await this.orders.autoApproveFromAgent(
          order.id,
          'موافقة آلية بقواعد الوكيل: تحققات العنوان، الهاتف، المبلغ، والتكرار ناجحة. الإرسال للمورد يتطلب إجراءً إدارياً منفصلاً.',
        );
        approved++;
      } catch (e: any) {
        failed++;
        await this.audit.log({
          actorId: null,
          action: 'AGENT_ORDER_ERROR',
          entityType: 'Order',
          entityId: order.id,
          after: { error: e?.message || String(e) },
        });
      }
    }

    return { checked: candidates.length, approved, flagged, failed };
  }
}
