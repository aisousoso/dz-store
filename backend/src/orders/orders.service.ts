import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuditService } from '../audit/audit.service.js';
import { getShippingFeeByWilaya } from './shipping.js';

function withItemImages<T extends { items: any[] } | null>(order: T): T {
  if (!order) return order;
  order.items = (order.items || []).map((item: any) => ({
    ...item,
    imageUrl: item.product?.images?.[0]?.url ?? null,
  }));
  return order;
}

function makeOrderNumber() {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `ORD-${ymd}-${rand}`;
}

function isValidAlgerianPhone(phone: string) {
  // Accept common formats: 0XXXXXXXXX, +213XXXXXXXXX, 213XXXXXXXXX (mobile/landline)
  const normalized = phone.replace(/[\s-]/g, '');
  return /^(?:\+?213|0)(5|6|7|2|3|4)\d{8}$/.test(normalized);
}

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService, private audit: AuditService) {}

  private normalizePhone(phone: string) {
    return phone.replace(/[\s-]/g, '');
  }

  async createPublicOrder(dto: any, meta?: { ip?: string; userAgent?: string }) {
    if (!dto.items?.length) throw new BadRequestException('السلة فارغة');
    if (!isValidAlgerianPhone(dto.customerPhone)) {
      throw new BadRequestException('رقم الهاتف غير صالح. استخدم رقم جزائري صحيح.');
    }
    if (dto.customerPhone2 && !isValidAlgerianPhone(dto.customerPhone2)) {
      throw new BadRequestException('رقم الهاتف الإضافي غير صالح.');
    }
    if (!dto.customerName?.trim() || !dto.wilaya?.trim() || !dto.commune?.trim() || !dto.address?.trim()) {
      throw new BadRequestException('يرجى إكمال بيانات الزبون والعنوان.');
    }

    // Idempotency: prevent duplicate submissions (double-click / retry)
    if (dto.idempotencyKey) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
        include: { items: true },
      });
      if (existing) return { order: existing, deduped: true };
    }

    const productIds = dto.items.map((i: any) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, isPublished: true },
    });
    if (products.length !== productIds.length) {
      throw new BadRequestException('بعض المنتجات غير متاحة.');
    }
    const byId = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const itemsData = dto.items.map((i: any) => {
      const p = byId.get(i.productId)!;
      const qty = Math.max(1, Number(i.quantity || 1));
      if (p.stockQuantity < qty) {
        throw new BadRequestException(`الكمية غير متوفرة للمنتج: ${p.name}`);
      }
      const unitSalePrice = Number(p.salePrice);
      const unitCostPrice = Number(p.costPrice);
      const lineTotal = unitSalePrice * qty;
      subtotal += lineTotal;
      return {
        productId: p.id,
        productName: p.name,
        supplierProductId: p.supplierProductId,
        quantity: qty,
        unitCostPrice: new Prisma.Decimal(unitCostPrice),
        unitSalePrice: new Prisma.Decimal(unitSalePrice),
        lineTotal: new Prisma.Decimal(lineTotal),
      };
    });

    // Shipping fee is determined server-side from the wilaya + delivery type (client value ignored).
    const deliveryType: 'HOME' | 'OFFICE' = dto.deliveryType === 'OFFICE' ? 'OFFICE' : 'HOME';
    const shippingFee = getShippingFeeByWilaya(dto.wilaya, deliveryType);
    const total = subtotal + shippingFee;

    const order = await this.prisma.$transaction(async (tx) => {
      // Reserve stock at order creation (simple model). Admin can cancel to restore.
      for (const item of itemsData) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQuantity: { decrement: item.quantity } },
        });
      }

      const created = await tx.order.create({
        data: {
          orderNumber: makeOrderNumber(),
          customerName: dto.customerName.trim(),
          customerPhone: this.normalizePhone(dto.customerPhone),
          customerPhone2: dto.customerPhone2 ? this.normalizePhone(dto.customerPhone2) : null,
          wilaya: dto.wilaya.trim(),
          commune: dto.commune.trim(),
          address: dto.address.trim(),
          deliveryType,
          notes: dto.notes?.trim() || null,
          status: 'PENDING_REVIEW',
          paymentMethod: 'COD',
          paymentStatus: 'PENDING',
          subtotal: new Prisma.Decimal(subtotal),
          shippingFee: new Prisma.Decimal(shippingFee),
          total: new Prisma.Decimal(total),
          currency: 'DZD',
          idempotencyKey: dto.idempotencyKey || null,
          supplierDispatchStatus: 'NOT_SENT',
          items: { create: itemsData },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: 'PENDING_REVIEW',
              note: 'تم إنشاء الطلب من المتجر (بانتظار مراجعة الإدارة)',
            },
          },
        },
        include: { items: true },
      });
      return created;
    });

    await this.audit.log({
      action: 'ORDER_CREATED',
      entityType: 'Order',
      entityId: order.id,
      after: { orderNumber: order.orderNumber, total: order.total, status: order.status },
      ip: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return { order, deduped: false };
  }

  async listAdmin(query: any) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 30)));
    const where: Prisma.OrderWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { orderNumber: { contains: query.q, mode: 'insensitive' } },
              { customerName: { contains: query.q, mode: 'insensitive' } },
              { customerPhone: { contains: query.q } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        include: { items: true, approvedBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.order.count({ where }),
    ]);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async getById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true, name: true, sku: true, slug: true, supplierProductId: true,
                images: { orderBy: { sortOrder: 'asc' }, take: 1 },
              },
            },
          },
        },
        statusHistory: { orderBy: { createdAt: 'desc' } },
        approvedBy: { select: { id: true, name: true, email: true } },
        messages: { orderBy: { createdAt: 'desc' } },
      },
    });
    return withItemImages(order);
  }

  async getPublicOrder(orderNumber: string, phone: string) {
    if (!orderNumber?.trim() || !phone?.trim()) {
      throw new BadRequestException('رقم الطلب ورقم الهاتف مطلوبان.');
    }
    const normalized = this.normalizePhone(phone);
    const order = await this.prisma.order.findFirst({
      where: { orderNumber: orderNumber.trim(), customerPhone: normalized },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true, name: true, slug: true,
                images: { orderBy: { sortOrder: 'asc' }, take: 1 },
              },
            },
          },
        },
        statusHistory: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!order) throw new NotFoundException('الطلب غير موجود. تأكد من رقم الطلب ورقم الهاتف.');
    return withItemImages(order);
  }

  async updateStatus(id: string, status: any, actorId: string, note?: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('الطلب غير موجود');

    // Restore stock when cancelling a not-yet-dispatched order
    const shouldRestoreStock =
      status === 'CANCELLED' &&
      !['SENT_TO_SUPPLIER', 'SUPPLIER_CONFIRMED', 'SHIPPED', 'DELIVERED'].includes(order.status);

    const updated = await this.prisma.$transaction(async (tx) => {
      if (shouldRestoreStock) {
        const items = await tx.orderItem.findMany({ where: { orderId: id } });
        for (const item of items) {
          await tx.product.update({ where: { id: item.productId }, data: { stockQuantity: { increment: item.quantity } } });
        }
      }
      const u = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(status === 'APPROVED'
            ? { approvedById: actorId, approvedAt: new Date(), supplierDispatchStatus: 'PENDING_APPROVAL' }
            : {}),
          ...(status === 'REJECTED' ? { supplierDispatchStatus: 'NOT_SENT' } : {}),
        },
        include: { items: true },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: id, fromStatus: order.status, toStatus: status, note: note || null, actorId },
      });
      return u;
    });

    await this.audit.log({
      actorId,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: id,
      before: { status: order.status },
      after: { status },
    });
    return updated;
  }

  /**
   * Agent-initiated approval. It intentionally does NOT set approvedById/approvedAt
   * to a human user: the deterministic agent is not a human approver. It only moves
   * the order to APPROVED and queues supplier dispatch for a later authorized actor.
   */
  async autoApproveFromAgent(id: string, note: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    if (order.status !== 'PENDING_REVIEW') {
      return { skipped: true, reason: `الحالة الحالية ${order.status} ليست قيد المراجعة`, order };
    }
    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.order.update({
        where: { id },
        data: { status: 'APPROVED', supplierDispatchStatus: 'PENDING_APPROVAL' },
        include: { items: true },
      });
      await tx.orderStatusHistory.create({
        data: { orderId: id, fromStatus: order.status, toStatus: 'APPROVED', note, actorId: null },
      });
      return u;
    });
    await this.audit.log({
      actorId: null,
      action: 'ORDER_AUTO_APPROVED_BY_AGENT',
      entityType: 'Order',
      entityId: id,
      before: { status: order.status, supplierDispatchStatus: order.supplierDispatchStatus },
      after: { status: updated.status, supplierDispatchStatus: updated.supplierDispatchStatus },
    });
    return { skipped: false, order: updated };
  }

  async markDispatchResult(id: string, result: { ok: boolean; supplierOrderId?: string; error?: string; actorId?: string }) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    const nextStatus = result.ok ? 'SENT_TO_SUPPLIER' : 'FAILED';
    const updated = await this.prisma.$transaction(async (tx) => {
      const u = await tx.order.update({
        where: { id },
        data: {
          dispatchAttempts: { increment: 1 },
          supplierDispatchStatus: result.ok ? 'SENT' : 'FAILED',
          supplierOrderId: result.supplierOrderId || order.supplierOrderId,
          supplierSentAt: result.ok ? new Date() : order.supplierSentAt,
          lastDispatchError: result.ok ? null : (result.error || 'Unknown error'),
          status: nextStatus,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: id,
          fromStatus: order.status,
          toStatus: nextStatus as any,
          note: result.ok
            ? `تم إرسال الطلب للمورد${result.supplierOrderId ? ' (معرف المورد: ' + result.supplierOrderId + ')' : ''}`
            : `فشل إرسال الطلب للمورد: ${result.error || 'خطأ غير معروف'}`,
          actorId: result.actorId || null,
        },
      });
      return u;
    });
    await this.audit.log({
      actorId: result.actorId || null,
      action: result.ok ? 'ORDER_DISPATCHED_TO_SUPPLIER' : 'ORDER_DISPATCH_FAILED',
      entityType: 'Order',
      entityId: id,
      before: { status: order.status, supplierDispatchStatus: order.supplierDispatchStatus },
      after: { status: updated.status, supplierDispatchStatus: updated.supplierDispatchStatus, supplierOrderId: updated.supplierOrderId },
    });
    return updated;
  }
}
