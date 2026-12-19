import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { SupplierService } from '../supplier/supplier.service.js';
import { ProductsService } from '../products/products.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AuditService } from '../audit/audit.service.js';

@Injectable()
export class SyncService {
  constructor(
    private prisma: PrismaService,
    private supplier: SupplierService,
    private products: ProductsService,
    private orders: OrdersService,
    private audit: AuditService,
  ) {}

  async importProducts(actorId?: string) {
    const log = await this.prisma.syncLog.create({
      data: { source: 'SAWA9LY', type: 'PRODUCT_IMPORT', status: 'RUNNING', triggeredBy: actorId || 'system' },
    });
    try {
      const items = await this.supplier.fetchProducts();
      let created = 0;
      let updated = 0;
      let failed = 0;
      for (const p of items) {
        try {
          const before = await this.prisma.product.findFirst({
            where: { supplierSource: 'SAWA9LY', supplierProductId: p.supplierProductId },
            select: { id: true },
          });
          const saved = await this.products.upsertFromSupplier(p, { type: 'PERCENT', value: 20 });
          if (before) updated++; else created++;
          await this.prisma.syncLogItem.create({
            data: {
              syncLogId: log.id,
              productId: saved.id,
              supplierProductId: p.supplierProductId,
              status: 'SUCCESS',
              message: before ? 'Updated from supplier' : 'Imported from supplier',
              payload: (p.raw as any) ?? undefined,
            },
          });
        } catch (e: any) {
          failed++;
          await this.prisma.syncLogItem.create({
            data: {
              syncLogId: log.id,
              supplierProductId: p.supplierProductId,
              status: 'FAILED',
              message: e?.message || String(e),
              payload: (p.raw as any) ?? undefined,
            },
          });
        }
      }
      const summary = `Imported ${created}, updated ${updated}, failed ${failed}, total ${items.length}`;
      await this.prisma.syncLog.update({
        where: { id: log.id },
        data: { status: failed ? 'FAILED' : 'SUCCESS', finishedAt: new Date(), summary },
      });
      await this.audit.log({ actorId, action: 'SUPPLIER_PRODUCTS_IMPORTED', entityType: 'SyncLog', entityId: log.id, after: { summary } });
      return { ok: true, summary, logId: log.id, created, updated, failed, total: items.length };
    } catch (e: any) {
      await this.prisma.syncLog.update({
        where: { id: log.id },
        data: { status: 'FAILED', finishedAt: new Date(), error: e?.message || String(e) },
      });
      throw e;
    }
  }

  async syncPricesAndStock(actorId?: string) {
    const log = await this.prisma.syncLog.create({
      data: { source: 'SAWA9LY', type: 'PRICE_STOCK_SYNC', status: 'RUNNING', triggeredBy: actorId || 'system' },
    });
    try {
      // Prefer bulk fetch; fallback per product if API only supports detail.
      let supplierItems: any[] = [];
      try {
        supplierItems = await this.supplier.fetchProducts();
      } catch {
        supplierItems = [];
      }
      const bySupplierId = new Map(supplierItems.map((p: any) => [String(p.supplierProductId), p]));
      const products = await this.prisma.product.findMany({
        where: { supplierSource: 'SAWA9LY', supplierProductId: { not: null } },
      });
      let updated = 0;
      let failed = 0;
      let skipped = 0;
      for (const product of products) {
        try {
          const sp = bySupplierId.get(product.supplierProductId!) || (await this.supplier.fetchProductById(product.supplierProductId!));
          if (!sp) {
            skipped++;
            continue;
          }
          const cost = Number(sp.costPrice);
          const sale = this.products.computeSalePrice(cost, (product.marginType as any) || 'FIXED', Number(product.marginValue) || 0);
          await this.prisma.product.update({
            where: { id: product.id },
            data: {
              costPrice: new Prisma.Decimal(cost),
              salePrice: new Prisma.Decimal(sale),
              stockQuantity: Number(sp.stockQuantity),
              lastSyncedAt: new Date(),
              syncError: null,
            },
          });
          await this.prisma.syncLogItem.create({
            data: {
              syncLogId: log.id,
              productId: product.id,
              supplierProductId: product.supplierProductId,
              status: 'SUCCESS',
              message: `cost=${cost} stock=${sp.stockQuantity} sale=${sale}`,
            },
          });
          updated++;
        } catch (e: any) {
          failed++;
          await this.prisma.product.update({ where: { id: product.id }, data: { syncError: e?.message || String(e) } }).catch(() => null);
          await this.prisma.syncLogItem.create({
            data: { syncLogId: log.id, productId: product.id, supplierProductId: product.supplierProductId, status: 'FAILED', message: e?.message || String(e) },
          });
        }
      }
      const summary = `Synced ${updated}, failed ${failed}, skipped ${skipped}, total ${products.length}`;
      await this.prisma.syncLog.update({ where: { id: log.id }, data: { status: failed ? 'FAILED' : 'SUCCESS', finishedAt: new Date(), summary } });
      await this.audit.log({ actorId, action: 'SUPPLIER_PRICE_STOCK_SYNC', entityType: 'SyncLog', entityId: log.id, after: { summary } });
      return { ok: true, summary, logId: log.id, updated, failed, skipped, total: products.length };
    } catch (e: any) {
      await this.prisma.syncLog.update({ where: { id: log.id }, data: { status: 'FAILED', finishedAt: new Date(), error: e?.message || String(e) } });
      throw e;
    }
  }

  async dispatchApprovedOrder(orderId: string, actorId: string) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.status !== 'APPROVED') {
      throw new BadRequestException('لا يمكن إرسال الطلب للمورد قبل موافقة الإدارة (حالة الطلب يجب أن تكون APPROVED).');
    }
    // Double-send protection
    if (order.supplierDispatchStatus === 'SENT' || order.supplierDispatchStatus === 'SENDING') {
      throw new BadRequestException('هذا الطلب تم إرساله للمورد مسبقاً أو قيد الإرسال.');
    }
    if (order.supplierOrderId) {
      throw new BadRequestException('هذا الطلب مرتبط بالفعل بمعرف طلب لدى المورد.');
    }

    await this.prisma.order.update({
      where: { id: orderId },
      data: { supplierDispatchStatus: 'SENDING', lastDispatchError: null },
    });
    await this.audit.log({ actorId, action: 'ORDER_DISPATCH_REQUESTED', entityType: 'Order', entityId: orderId, after: { status: order.status } });

    try {
      const result = await this.supplier.createSupplierOrder(order);
      return await this.orders.markDispatchResult(orderId, {
        ok: true,
        supplierOrderId: result.supplierOrderId || undefined,
        actorId,
      });
    } catch (e: any) {
      await this.orders.markDispatchResult(orderId, {
        ok: false,
        error: e?.message || String(e),
        actorId,
      });
      throw new BadRequestException(e?.message || 'فشل إرسال الطلب للمورد');
    }
  }

  async syncOrderStatuses(actorId?: string) {
    const log = await this.prisma.syncLog.create({
      data: { source: 'SAWA9LY', type: 'ORDER_STATUS_SYNC', status: 'RUNNING', triggeredBy: actorId || 'system' },
    });
    try {
      const orders = await this.prisma.order.findMany({
        where: { supplierOrderId: { not: null }, status: { in: ['SENT_TO_SUPPLIER', 'SUPPLIER_CONFIRMED', 'SHIPPED'] } },
      });
      let updated = 0;
      let failed = 0;
      for (const order of orders) {
        try {
          const remote = await this.supplier.getSupplierOrderStatus(order.supplierOrderId!);
          const map: Record<string, any> = {
            confirmed: 'SUPPLIER_CONFIRMED',
            shipped: 'SHIPPED',
            delivered: 'DELIVERED',
            cancelled: 'CANCELLED',
          };
          const next = map[(remote.status || '').toLowerCase()];
          await this.prisma.order.update({
            where: { id: order.id },
            data: {
              supplierLastStatus: remote.status,
              supplierLastCheckedAt: new Date(),
              ...(next ? { status: next } : {}),
            },
          });
          if (next && next !== order.status) {
            await this.prisma.orderStatusHistory.create({
              data: { orderId: order.id, fromStatus: order.status, toStatus: next, note: `تحديث حالة من المورد: ${remote.status}` },
            });
          }
          await this.prisma.syncLogItem.create({
            data: { syncLogId: log.id, status: 'SUCCESS', message: `Order ${order.orderNumber} supplierStatus=${remote.status} mapped=${next || '-'}` },
          });
          updated++;
        } catch (e: any) {
          failed++;
          await this.prisma.syncLogItem.create({ data: { syncLogId: log.id, status: 'FAILED', message: e?.message || String(e) } });
        }
      }
      const summary = `Checked ${orders.length}, updated ${updated}, failed ${failed}`;
      await this.prisma.syncLog.update({ where: { id: log.id }, data: { status: failed ? 'FAILED' : 'SUCCESS', finishedAt: new Date(), summary } });
      return { ok: true, summary, logId: log.id, updated, failed, total: orders.length };
    } catch (e: any) {
      await this.prisma.syncLog.update({ where: { id: log.id }, data: { status: 'FAILED', finishedAt: new Date(), error: e?.message || String(e) } });
      throw e;
    }
  }

  async listLogs() {
    return this.prisma.syncLog.findMany({ orderBy: { startedAt: 'desc' }, take: 100, include: { _count: { select: { items: true } } } });
  }

  async getLog(id: string) {
    return this.prisma.syncLog.findUnique({ where: { id }, include: { items: { orderBy: { id: 'desc' }, take: 500 } } });
  }
}
