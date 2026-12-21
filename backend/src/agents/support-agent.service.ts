import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AgentRules } from './agents.rules.js';

const STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'قيد المراجعة',
  APPROVED: 'موافق عليه',
  REJECTED: 'مرفوض',
  SENT_TO_SUPPLIER: 'أُرسل للمورد',
  SUPPLIER_CONFIRMED: 'أكّد المورد الطلب',
  SHIPPED: 'تم الشحن',
  DELIVERED: 'تم التسليم',
  CANCELLED: 'ملغي',
  FAILED: 'فشل الإرسال',
};

function normalizePhone(value: string) {
  const cleaned = value.replace(/[\s()-]/g, '');
  const local = cleaned.replace(/^\+?213/, '0');
  return local;
}

/**
 * Deterministic support agent: answers only from real database records.
 * It prepares OUTBOUND messages with status PENDING; it does not simulate
 * sending via WhatsApp/email because no official channel API is configured.
 */
@Injectable()
export class SupportAgentService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async run(rules: AgentRules) {
    if (!rules.support.enabled) {
      return { skipped: true, reason: 'وكيل الدعم معطّل في القواعد' };
    }

    const inbox = await this.prisma.message.findMany({
      where: { direction: 'INBOUND', status: { in: ['PENDING', 'READ'] } },
      orderBy: { createdAt: 'asc' },
      take: rules.support.maxRepliesPerRun,
    });

    let replied = 0;
    let failed = 0;

    for (const message of inbox) {
      try {
        const body = message.body || '';
        const orderMatch = body.match(/ORD-\d{8}-[A-Z0-9]{5}/i);
        const phoneMatch = body.match(/(?:\+?213|0)[567]\d{8}/);
        let reply = '';

        if (orderMatch && phoneMatch) {
          const rawPhone = phoneMatch[0];
          const localPhone = normalizePhone(rawPhone);
          const order = await this.prisma.order.findFirst({
            where: {
              orderNumber: orderMatch[0].toUpperCase(),
              customerPhone: { in: [rawPhone, localPhone] },
            },
            include: { items: true },
          });
          if (order) {
            const status = STATUS_LABELS[order.status] || order.status;
            reply =
              `طلبك ${order.orderNumber} بحالة: ${status}. ` +
              `المجموع ${Number(order.total)} دج، وعدد المنتجات ${order.items.length}. ` +
              'للتتبع الرسمي استخدم صفحة تتبع الطلب برقم الطلب ورقم الهاتف المسجل.';
          }
        }

        if (!reply) {
          const lower = body.toLowerCase();
          if (/تتبع|طلب|شحن|توصيل|track/.test(lower)) {
            reply =
              'يمكنك متابعة طلبك من صفحة تتبع الطلب باستخدام رقم الطلب ورقم الهاتف المسجل. ' +
              'الدفع عند الاستلام، والتوصيل حسب الولاية والبلدية المعتمدة في المتجر.';
          } else if (/إرجاع|رجوع|استبدال|return/.test(lower)) {
            reply =
              'تخضع عملية الإرجاع أو الاستبدال لحالة الطلب وسياسة المتجر المعتمدة. ' +
              'يرجى إرسال رقم الطلب ورقم الهاتف للتحقق من الحالة.';
          } else {
            reply =
              'شكراً لتواصلك. يمكنك الاستعلام عن طلبك عبر صفحة تتبع الطلب، ' +
              'أو إرسال رقم الطلب ورقم الهاتف لنتمكن من التحقق من بياناته.';
          }
        }

        await this.prisma.message.create({
          data: {
            orderId: message.orderId,
            direction: 'OUTBOUND',
            channel: message.channel === 'WHATSAPP' ? 'WHATSAPP' : 'SYSTEM',
            to: message.from || null,
            subject: 'رد آلي من وكيل الدعم',
            body: reply,
            status: 'PENDING',
            meta: { agent: 'support', inReplyTo: message.id, generatedFrom: 'DATABASE_ONLY' } as any,
          },
        });
        await this.prisma.message.update({ where: { id: message.id }, data: { status: 'READ' } });
        await this.audit.log({
          actorId: null,
          action: 'AGENT_SUPPORT_REPLY_PREPARED',
          entityType: 'Message',
          entityId: message.id,
          after: { channel: message.channel, hasOrderData: !!orderMatch && !!phoneMatch },
        });
        replied++;
      } catch (e: any) {
        failed++;
        await this.audit.log({
          actorId: null,
          action: 'AGENT_SUPPORT_ERROR',
          entityType: 'Message',
          entityId: message.id,
          after: { error: e?.message || String(e) },
        });
      }
    }

    return { checked: inbox.length, replied, failed };
  }
}
