import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { SupplierService } from '../supplier/supplier.service.js';
import { ProductsService } from '../products/products.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { AuditService } from '../audit/audit.service.js';
import { parseCsv, pick, parseNumber, CSV_ALIASES, extractSupplierProductId, extractProductUrl, extractImageUrl, extractName, extractPrice } from './csv.js';
import { isXlsxFilename, xlsxToCsvChunks } from './xlsx.js';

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

  /**
   * Imports a CSV file exported manually by the store admin from Sawa9ly.
   * No network calls, no scraping, no simulated supplier API.
   */
  async importFromFile(
    input: {
      csv?: string;
      filename?: string;
      contentBase64?: string;
      files?: Array<{ filename?: string; csv?: string; contentBase64?: string }>;
      mode?: string;
      defaultMarginPercent?: number;
    },
    actorId?: string,
  ) {
    const rawChunks = Array.isArray(input?.files) && input.files.length > 0
      ? input.files
      : [{ filename: input?.filename, csv: input?.csv, contentBase64: input?.contentBase64 }];

    // Expand manually exported .xlsx workbooks into CSV chunks (one per worksheet).
    const chunks: Array<{ filename?: string; csv: string }> = [];
    for (const chunk of rawChunks) {
      if (!chunk) continue;
      if (typeof chunk.csv === 'string' && chunk.csv.trim()) {
        chunks.push({ filename: chunk.filename, csv: chunk.csv });
        continue;
      }
      if (typeof chunk.contentBase64 === 'string' && chunk.contentBase64.trim()) {
        const filename = chunk.filename || '';
        if (/\.xls$/i.test(filename)) {
          throw new BadRequestException('صيغة .xls القديمة غير مدعومة؛ احفظ الملف بصيغة .xlsx أو CSV.');
        }
        if (!isXlsxFilename(filename)) {
          throw new BadRequestException('الصيغة المدعومة للملفات الثنائية هي .xlsx فقط.');
        }
        const base64 = chunk.contentBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
        const bytes = Buffer.from(base64, 'base64');
        if (bytes.length > 8_000_000) {
          throw new BadRequestException(`الملف ${filename} يتجاوز 8 ميغابايت.`);
        }
        try {
          const sheets = xlsxToCsvChunks(bytes);
          for (const sheet of sheets) {
            chunks.push({
              filename: `${filename} :: ${sheet.name}`,
              csv: sheet.csv,
            });
          }
        } catch (err: any) {
          throw new BadRequestException(`تعذّر قراءة ${filename}: ${err?.message || 'ملف XLSX غير صالح'}`);
        }
      }
    }

    if (chunks.length === 0 || !chunks.some((c) => typeof c?.csv === 'string' && c.csv.trim())) {
      throw new BadRequestException('الملف فارغ أو غير صالح.');
    }
    const totalSize = chunks.reduce((sum, c) => sum + (typeof c?.csv === 'string' ? c.csv.length : 0), 0);
    if (totalSize > 6_000_000) {
      throw new BadRequestException('إجمالي حجم البيانات يتجاوز 6 ميغابايت.');
    }

    const mode = input.mode === 'prices_stock' ? 'prices_stock' : 'catalog';
    const marginPct = Math.min(200, Math.max(1, Number(input.defaultMarginPercent) || 20));

    // Merge all manually exported chunks (pages/copies) into one deduplicated list.
    const merged = new Map<string, Record<string, string>>();
    let headerFound = false;
    for (const chunk of chunks) {
      if (typeof chunk?.csv !== 'string' || !chunk.csv.trim()) continue;
      const parsed = parseCsv(chunk.csv);
      if (parsed.headers.length > 0) headerFound = true;
      for (const row of parsed.rows) {
        const sid = extractSupplierProductId(row);
        const key = sid || `__row_${merged.size}`;
        merged.set(key, row);
      }
    }
    const rows = Array.from(merged.values());
    if (!headerFound) {
      throw new BadRequestException('لم يتم العثور على صف العناوين في الملف.');
    }
    if (rows.length === 0) {
      throw new BadRequestException('الملفات لا تحتوي على صفوف بيانات.');
    }
    if (rows.length > 2500) {
      throw new BadRequestException('الحد الأقصى 2500 منتج في كل استيراد.');
    }

    const filenames = chunks.map((c) => c?.filename || 'import.csv');
    const log = await this.prisma.syncLog.create({
      data: {
        source: 'SAWA9LY_MANUAL_EXPORT',
        type: mode === 'prices_stock' ? 'MANUAL_FILE_PRICE_STOCK' : 'MANUAL_FILE_PRODUCT_IMPORT',
        status: 'RUNNING',
        triggeredBy: actorId || 'system',
        metadata: { filenames, mode, rows: rows.length },
      },
    });

    let created = 0;
    let updated = 0;
    let skipped = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let index = 0; index < rows.length; index++) {
      const row = rows[index];
      const line = index + 2;
      const sid = extractSupplierProductId(row);
      let status = 'SUCCESS';
      let message = '';
      let productId: string | null = null;

      try {
        if (!sid) throw new Error('عمود معرف المنتج (supplierProductId) مفقود');
        const existing = await this.prisma.product.findFirst({
          where: { supplierSource: 'SAWA9LY', supplierProductId: sid },
        });
        const cost = parseNumber(pick(row, CSV_ALIASES.costPrice));
        const sale = parseNumber(pick(row, CSV_ALIASES.salePrice));
        const stock = parseNumber(pick(row, CSV_ALIASES.stockQuantity));

        if (mode === 'prices_stock') {
          if (!existing) {
            skipped++;
            status = 'SKIPPED';
            message = 'المنتج غير موجود في قاعدة البيانات (وضع تحديث فقط)';
          } else {
            if (cost == null && sale == null && stock == null) {
              throw new Error('لا توجد أسعار أو مخزون في هذا الصف');
            }
            const finalCost = cost ?? Number(existing.costPrice);
            let finalSale: number | null = sale;
            if (finalSale != null && finalSale <= finalCost) {
              throw new Error('سعر البيع أقل من أو يساوي التكلفة');
            }
            if (finalSale == null && cost != null) {
              finalSale = this.products.computeSalePrice(
                finalCost,
                (existing.marginType as any) || 'PERCENT',
                Number(existing.marginValue) || marginPct,
              );
            }
            const saved = await this.prisma.product.update({
              where: { id: existing.id },
              data: {
                ...(cost != null ? { costPrice: new Prisma.Decimal(finalCost) } : {}),
                ...(finalSale != null ? { salePrice: new Prisma.Decimal(finalSale) } : {}),
                ...(stock != null ? { stockQuantity: Math.max(0, Math.round(stock)) } : {}),
                lastSyncedAt: new Date(),
                syncError: null,
              },
            });
            productId = saved.id;
            updated++;
            message = 'تم تحديث السعر/المخزون';
          }
        } else {
          const name = extractName(row) || existing?.name || '';
          if (!name) throw new Error('اسم المنتج مفقود');
          const fallbackPrice = extractPrice(row);
          // If the file provides only a generic displayed price (Sawa9ly table export),
          // treat it as the current selling price and keep cost=sale until admin sets real cost/margin.
          const genericOnly = cost == null && sale == null && fallbackPrice != null;
          const finalCost = cost ?? (existing ? Number(existing.costPrice) : (genericOnly ? fallbackPrice : (fallbackPrice ?? null)));
          if (!existing && finalCost == null && sale == null && fallbackPrice == null) {
            throw new Error('يلزم سعر التكلفة أو سعر البيع للمنتج الجديد');
          }
          const resolvedCost = finalCost ?? 0;
          let finalSale = sale ?? (genericOnly ? fallbackPrice : null);
          let note = '';
          if (finalSale == null) {
            finalSale = this.products.computeSalePrice(
              resolvedCost,
              'PERCENT',
              existing ? Number(existing.marginValue) || marginPct : marginPct,
            );
          } else if (finalSale < resolvedCost) {
            finalSale = this.products.computeSalePrice(resolvedCost, 'PERCENT', marginPct);
            note = 'تم تصحيح سعر البيع لأنه كان أقل من التكلفة؛ راجع هامش الربح.';
          } else if (genericOnly && !existing) {
            note = 'تم استيراد السعر الظاهر كتكلفة/بيع مبدئي؛ راجع هامش الربح قبل النشر.';
          }
          const finalStock = stock != null ? Math.max(0, Math.round(stock)) : (existing?.stockQuantity ?? 0);
          const baseData = {
            name,
            costPrice: new Prisma.Decimal(resolvedCost),
            salePrice: new Prisma.Decimal(finalSale),
            stockQuantity: finalStock,
            supplierSku: pick(row, CSV_ALIASES.supplierSku) || existing?.supplierSku || null,
            description: pick(row, CSV_ALIASES.description) || existing?.description || null,
            supplierUrl: extractProductUrl(row) || existing?.supplierUrl || null,
            lastSyncedAt: new Date(),
            syncError: null,
          };

          if (existing) {
            const saved = await this.prisma.product.update({ where: { id: existing.id }, data: baseData });
            productId = saved.id;
            updated++;
            message = note || 'تم تحديث المنتج';
          } else {
            const img = extractImageUrl(row);
            const saved = await this.prisma.product.create({
              data: {
                ...baseData,
                slug: `${this.products.slugify(name).slice(0, 60).replace(/-+$/, '')}-${sid}`.slice(0, 100),
                supplierSource: 'SAWA9LY',
                supplierProductId: sid,
                marginType: 'PERCENT',
                marginValue: new Prisma.Decimal(marginPct),
                isActive: true,
                isPublished: false,
                ...(img ? { images: { create: [{ url: img, sortOrder: 0 }] } } : {}),
              },
            });
            productId = saved.id;
            created++;
            message = note || 'تم إنشاء المنتج (مسودة بانتظار النشر)';
          }
        }
      } catch (e: any) {
        failed++;
        status = 'FAILED';
        message = e?.message || String(e);
        if (errors.length < 20) errors.push(`سطر ${line}: ${message}`);
      }

      await this.prisma.syncLogItem.create({
        data: {
          syncLogId: log.id,
          productId,
          supplierProductId: sid || null,
          status,
          message,
          payload: row as any,
        },
      });
    }

    const summary = `استيراد يدوي: إنشاء ${created}، تحديث ${updated}، تخطي ${skipped}، فشل ${failed} من أصل ${rows.length}`;
    await this.prisma.syncLog.update({
      where: { id: log.id },
      data: { status: failed ? 'FAILED' : 'SUCCESS', finishedAt: new Date(), summary },
    });
    await this.audit.log({
      actorId,
      action: 'MANUAL_FILE_IMPORTED',
      entityType: 'SyncLog',
      entityId: log.id,
      after: { summary, mode, filenames },
    });
    return { ok: failed === 0, summary, logId: log.id, created, updated, skipped, failed, errors };
  }

  async listLogs() {
    return this.prisma.syncLog.findMany({ orderBy: { startedAt: 'desc' }, take: 100, include: { _count: { select: { items: true } } } });
  }

  async getLog(id: string) {
    return this.prisma.syncLog.findUnique({ where: { id }, include: { items: { orderBy: { id: 'desc' }, take: 500 } } });
  }
}
