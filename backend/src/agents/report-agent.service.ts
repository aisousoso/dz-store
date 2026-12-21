import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { AgentRules } from './agents.rules.js';

/** Daily-style operational report built strictly from real database rows. */
@Injectable()
export class ReportAgentService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  async run(rules: AgentRules) {
    if (!rules.reports.enabled) {
      return { skipped: true, reason: 'وكيل التقارير معطّل في القواعد' };
    }

    const stalePendingSince = new Date(Date.now() - 60 * 60_000);
    const [
      ordersCount,
      pendingCount,
      approvedCount,
      pendingApprovalCount,
      dispatchedCount,
      deliveredCount,
      cancelledCount,
      revenueAgg,
      productsCount,
      publishedCount,
      lowStock,
      stalePending,
      dispatchFailures,
      pendingReplies,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: 'PENDING_REVIEW' } }),
      this.prisma.order.count({ where: { status: 'APPROVED' } }),
      this.prisma.order.count({ where: { supplierDispatchStatus: 'PENDING_APPROVAL' } }),
      this.prisma.order.count({ where: { supplierDispatchStatus: 'SENT' } }),
      this.prisma.order.count({ where: { status: 'DELIVERED' } }),
      this.prisma.order.count({ where: { status: { in: ['CANCELLED', 'REJECTED', 'FAILED'] } } }),
      this.prisma.order.aggregate({
        where: { status: { notIn: ['CANCELLED', 'REJECTED', 'FAILED'] } },
        _sum: { total: true },
      }),
      this.prisma.product.count(),
      this.prisma.product.count({ where: { isActive: true, isPublished: true } }),
      this.prisma.product.count({
        where: { isActive: true, isPublished: true, stockQuantity: { lte: rules.reports.lowStockThreshold } },
      }),
      this.prisma.order.count({ where: { status: 'PENDING_REVIEW', createdAt: { lte: stalePendingSince } } }),
      this.prisma.order.count({ where: { supplierDispatchStatus: 'FAILED' } }),
      this.prisma.message.count({ where: { direction: 'OUTBOUND', status: 'PENDING' } }),
    ]);

    const report = {
      generatedAt: new Date().toISOString(),
      orders: {
        total: ordersCount,
        pendingReview: pendingCount,
        approved: approvedCount,
        awaitingSupplierDispatch: pendingApprovalCount,
        dispatched: dispatchedCount,
        delivered: deliveredCount,
        cancelledOrRejected: cancelledCount,
        revenueDzd: Number(revenueAgg._sum.total ?? 0),
      },
      products: {
        total: productsCount,
        published: publishedCount,
        lowStock,
      },
      alerts: {
        stalePendingOrders: stalePending,
        failedSupplierDispatches: dispatchFailures,
        pendingOutboundReplies: pendingReplies,
      },
      note: 'التقرير مبني على بيانات قاعدة البيانات الفعلية فقط، ولا يتضمن أي بيانات تجريبية أو تقديرات غير موثقة.',
    };

    await this.prisma.setting.upsert({
      where: { key: 'agents.lastReport' },
      create: { key: 'agents.lastReport', value: report as any },
      update: { value: report as any },
    });

    await this.prisma.message.create({
      data: {
        direction: 'INTERNAL',
        channel: 'SYSTEM',
        subject: 'تقرير وكلاء المتجر',
        body:
          `إجمالي الطلبات: ${report.orders.total} | قيد المراجعة: ${report.orders.pendingReview} | ` +
          `بانتظار إرسال المورد (يتطلب موافقة): ${report.orders.awaitingSupplierDispatch} | ` +
          `المخزون المنخفض: ${report.products.lowStock} | ` +
          `طلبات قديمة لم تُفرز: ${report.alerts.stalePendingOrders} | ` +
          `ردود تنتظر الإرسال: ${report.alerts.pendingOutboundReplies}`,
        status: 'SENT',
        meta: { agent: 'report' } as any,
      },
    });

    await this.audit.log({
      actorId: null,
      action: 'AGENT_REPORT_GENERATED',
      entityType: 'Agent',
      after: report,
    });

    return { ok: true, report };
  }
}
