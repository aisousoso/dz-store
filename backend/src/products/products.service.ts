import { createHash } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { ARABIC_NAME_MAP } from './arabic-name-map.js';
import { buildCategoryRank } from './category-order.js';

export type ProductListQuery = {
  q?: string;
  category?: string;
  published?: string;
  active?: string;
  page?: string;
  limit?: string;
};

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  private toDecimal(n: number | string) {
    return new Prisma.Decimal(n);
  }

  slugify(input: string) {
    const normalized = (input || '')
      .toLowerCase()
      .trim()
      .replace(/['"]/g, '')
      .replace(/[^a-z0-9\u0600-\u06FF]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const max = 80;
    if (normalized.length <= max) return normalized || `p-${Date.now()}`;
    // Truncating a long name alone can collide for products sharing a prefix;
    // append a deterministic hash of the full input so the slug stays unique.
    const suffix = createHash('sha1').update(input || '').digest('hex').slice(0, 12);
    return `${normalized.slice(0, max - suffix.length - 1).replace(/-+$/, '')}-${suffix}`;
  }

  computeSalePrice(cost: number, marginType: 'FIXED' | 'PERCENT', marginValue: number) {
    if (marginType === 'PERCENT') return Math.round(cost * (1 + marginValue / 100));
    return Math.round(cost + marginValue);
  }

  async listPublic(query: ProductListQuery) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));
    const where: Prisma.ProductWhereInput = {
      isActive: true,
      isPublished: true,
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { description: { contains: query.q, mode: 'insensitive' } },
              { sku: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.category ? { category: { slug: query.category } } : {}),
    };
    // Sort the whole published catalog by the live category order (التخييم و التنزه last),
    // then paginate so "الكل" shows grouped categories instead of creation order.
    // Within each category, newest products come first (stable sort preserves createdAt desc).
    const [rank, matched] = await Promise.all([
      buildCategoryRank(this.prisma),
      this.prisma.product.findMany({
        where,
        include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const uncategorizedRank = rank.size;
    matched.sort(
      (a, b) =>
        (rank.get(a.categoryId || '') ?? uncategorizedRank) -
        (rank.get(b.categoryId || '') ?? uncategorizedRank),
    );
    const total = matched.length;
    const items = matched.slice((page - 1) * limit, page * limit);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async listAdmin(query: ProductListQuery) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit || 30)));
    const where: Prisma.ProductWhereInput = {
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { sku: { contains: query.q, mode: 'insensitive' } },
              { supplierProductId: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.published === 'true' ? { isPublished: true } : query.published === 'false' ? { isPublished: false } : {}),
      ...(query.active === 'true' ? { isActive: true } : query.active === 'false' ? { isActive: false } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page, limit, pages: Math.ceil(total / limit) };
  }

  async getBySlug(slug: string) {
    const candidates = [slug];
    let current = slug;
    for (let i = 0; i < 2; i++) {
      try {
        const decoded = decodeURIComponent(current);
        if (decoded === current) break;
        candidates.push(decoded);
        current = decoded;
      } catch {
        break; // ignore malformed percent sequences
      }
    }
    for (const candidate of candidates) {
      const product = await this.prisma.product.findFirst({
        where: { slug: candidate, isActive: true, isPublished: true },
        include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
      });
      if (product) return product;
    }
    return null;
  }

  async getById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
    });
  }

  async create(data: any) {
    const cost = Number(data.costPrice ?? 0);
    let marginType = (data.marginType || 'FIXED') as 'FIXED' | 'PERCENT';
    let marginValue = Number(data.marginValue ?? 0);
    if (data.salePrice == null && data.marginType == null && data.marginValue == null) {
      const setting = await this.prisma.setting.findUnique({ where: { key: 'pricing.defaultMargin' } });
      const def = setting?.value as { type?: string; value?: number } | null;
      if (def && typeof def === 'object') {
        marginType = def.type === 'PERCENT' ? 'PERCENT' : 'FIXED';
        marginValue = Number(def.value || 0);
      }
    }
    const sale = data.salePrice != null ? Number(data.salePrice) : this.computeSalePrice(cost, marginType, marginValue);
    const slug = data.slug ? this.slugify(data.slug) : this.slugify(data.name);
    return this.prisma.product.create({
      data: {
        name: data.name,
        slug,
        description: data.description || null,
        sku: data.sku || null,
        supplierSource: data.supplierSource || 'SAWA9LY',
        supplierProductId: data.supplierProductId || null,
        supplierSku: data.supplierSku || null,
        supplierUrl: data.supplierUrl || null,
        costPrice: this.toDecimal(cost),
        salePrice: this.toDecimal(sale),
        marginType,
        marginValue: this.toDecimal(marginValue),
        currency: data.currency || 'DZD',
        stockQuantity: Number(data.stockQuantity ?? 0),
        isActive: data.isActive ?? true,
        isPublished: data.isPublished ?? false,
        categoryId: data.categoryId || null,
        images: data.images?.length
          ? { create: data.images.map((url: string, i: number) => ({ url, sortOrder: i })) }
          : undefined,
      },
      include: { images: true, category: true },
    });
  }

  async update(id: string, data: any) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) return null;
    const cost = data.costPrice != null ? Number(data.costPrice) : Number(existing.costPrice);
    const marginType = (data.marginType || existing.marginType) as 'FIXED' | 'PERCENT';
    const marginValue = data.marginValue != null ? Number(data.marginValue) : Number(existing.marginValue);
    const sale =
      data.salePrice != null
        ? Number(data.salePrice)
        : data.costPrice != null || data.marginType != null || data.marginValue != null
          ? this.computeSalePrice(cost, marginType, marginValue)
          : Number(existing.salePrice);

    const patch: any = {
      ...(data.name != null ? { name: data.name } : {}),
      ...(data.slug != null ? { slug: this.slugify(data.slug) } : {}),
      ...(data.description !== undefined ? { description: data.description || null } : {}),
      ...(data.sku !== undefined ? { sku: data.sku || null } : {}),
      ...(data.supplierProductId !== undefined ? { supplierProductId: data.supplierProductId || null } : {}),
      ...(data.supplierSku !== undefined ? { supplierSku: data.supplierSku || null } : {}),
      ...(data.supplierUrl !== undefined ? { supplierUrl: data.supplierUrl || null } : {}),
      costPrice: this.toDecimal(cost),
      salePrice: this.toDecimal(sale),
      marginType,
      marginValue: this.toDecimal(marginValue),
      ...(data.stockQuantity != null ? { stockQuantity: Number(data.stockQuantity) } : {}),
      ...(data.isActive != null ? { isActive: !!data.isActive } : {}),
      ...(data.isPublished != null ? { isPublished: !!data.isPublished } : {}),
      ...(data.categoryId !== undefined ? { categoryId: data.categoryId || null } : {}),
    };

    const result = await this.prisma.$transaction(async (tx) => {
      if (Array.isArray(data.images)) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (data.images.length) {
          await tx.productImage.createMany({
            data: data.images.map((url: string, i: number) => ({ productId: id, url, sortOrder: i })),
          });
        }
      }
      return tx.product.update({
        where: { id },
        data: patch,
        include: { images: { orderBy: { sortOrder: 'asc' } }, category: true },
      });
    });
    return result;
  }

  async remove(id: string) {
    return this.prisma.product.delete({ where: { id } });
  }

  /** Explicit ADMIN-only destructive action with typed confirmation; preserves ordered products. */
  async deleteAllProducts(input: { confirm?: string; actorId?: string | null }) {
    if (input.confirm !== 'DELETE ALL') {
      throw new BadRequestException('تأكيد الحذف غير صحيح. اكتب DELETE ALL للمتابعة.');
    }
    const all = await this.prisma.product.findMany({ select: { id: true } });
    if (all.length === 0) return { deleted: 0, skipped: 0 };
    const ids = all.map((p) => p.id);
    const referenced = await this.prisma.orderItem.findMany({
      where: { productId: { in: ids } },
      distinct: ['productId'],
      select: { productId: true },
    });
    const referencedIds = referenced.map((r) => r.productId);
    await this.prisma.syncLogItem.updateMany({
      where: { productId: { in: ids } },
      data: { productId: null },
    });
    const result = await this.prisma.product.deleteMany({
      where: { id: { in: ids, notIn: referencedIds } },
    });
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId || null,
          action: 'PRODUCTS_DELETE_ALL',
          entityType: 'Product',
          after: { deleted: result.count, skipped: referencedIds.length },
        },
      });
    } catch { /* audit must never break the main flow */ }
    return { deleted: result.count, skipped: referencedIds.length };
  }

  /** Parse prices such as "1,200 دج", "1.200", "1200,50", or 1200 into a number. */
  parseSheetPrice(raw: string | number | null | undefined): number {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
    const text = String(raw ?? '')
      .replace(/[^\d.,]/g, '')
      .trim();
    if (!text) return NaN;
    const lastComma = text.lastIndexOf(',');
    const lastDot = text.lastIndexOf('.');
    if (lastComma >= 0 && lastDot >= 0) {
      const dec = lastComma > lastDot ? ',' : '.';
      const thou = dec === ',' ? '.' : ',';
      const [int, frac] = text.split(dec);
      return Number(int.split(thou).join('') + '.' + frac);
    }
    if (lastComma >= 0) {
      if (/^\d{1,3}(,\d{3})+$/.test(text)) return Number(text.replace(/,/g, ''));
      return Number(text.replace(',', '.'));
    }
    if (lastDot >= 0) {
      if (/^\d{1,3}(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ''));
      return Number(text);
    }
    return Number(text);
  }

  /** Return a bilingual "French – Arabic" title, preserving the supplier name when it already contains both. */
  toBilingualProductName(raw: string): { name: string; original: string } {
    const text = String(raw ?? '').trim().replace(/\s+/g, ' ');
    if (!text) return { name: '', original: '' };
    const hasAr = /[\u0600-\u06FF]/.test(text);
    const hasLat = /[A-Za-z]{2,}/.test(text);
    if (hasAr && hasLat) return { name: text, original: '' };

    const mapped = ARABIC_NAME_MAP[text];
    if (mapped) return { name: `${text} – ${mapped}`, original: text };

    if (hasAr && !hasLat) return { name: text, original: '' };
    return { name: text, original: '' };
  }

  /** Prefer the Arabic portion of a supplier "French – Arabic" name, or an exact FR->AR mapping. */
  toArabicProductName(raw: string): { name: string; original: string } {
    const text = String(raw ?? '').trim();
    const mapped = ARABIC_NAME_MAP[text] || ARABIC_NAME_MAP[text.replace(/\s+/g, ' ')];
    if (mapped) return { name: mapped, original: text };
    const arabicIndex = text.search(/[\u0600-\u06FF]/);
    if (arabicIndex > 0) {
      const prefix = text.slice(0, arabicIndex);
      const sep = prefix.search(/[–—-]\s*$/);
      const arabicPart = text.slice(arabicIndex).trim();
      const frenchPart = (sep >= 0 ? prefix.slice(0, sep) : prefix).trim();
      if (arabicPart.length >= 3 && frenchPart.length >= 3) {
        return { name: arabicPart, original: frenchPart };
      }
    }
    if (arabicIndex === 0) {
      const sep = text.search(/\s*[–—-]\s*[A-Za-z]/);
      if (sep > 3) {
        const arabicPart = text.slice(0, sep).trim();
        const frenchPart = text.slice(sep).replace(/^\s*[–—-]\s*/, '').trim();
        if (arabicPart.length >= 3 && frenchPart.length >= 3) {
          return { name: arabicPart, original: frenchPart };
        }
      }
    }
    return { name: text, original: '' };
  }

  /** Explicit ADMIN action: switch existing product names to Arabic without changing slugs or prices. */
  async applyArabicNames(input: { actorId?: string | null; ids?: string[] }) {
    const where = Array.isArray(input.ids) && input.ids.length > 0
      ? { id: { in: input.ids.filter(Boolean).slice(0, 3000) } }
      : {};
    const all = await this.prisma.product.findMany({ where, select: { id: true, name: true, description: true } });
    let updated = 0;
    let unchanged = 0;
    for (let i = 0; i < all.length; i += 50) {
      await Promise.all(all.slice(i, i + 50).map(async (p) => {
        const { name, original } = this.toArabicProductName(p.name);
        if (name === p.name) { unchanged++; return; }
        await this.prisma.product.update({
          where: { id: p.id },
          data: { name, description: p.description || original || null },
        });
        updated++;
      }));
    }
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId || null,
          action: 'PRODUCTS_ARABIC_NAMES',
          entityType: 'Product',
          after: { updated, unchanged },
        },
      });
    } catch { /* audit must never break the main flow */ }
    return { updated, unchanged, total: all.length };
  }

  /** Restore bilingual supplier titles: "French – Arabic" exactly as in source sheets. */
  async restoreBilingualNames(input: { actorId?: string | null; ids?: string[] }) {
    const where = Array.isArray(input.ids) && input.ids.length > 0
      ? { id: { in: input.ids.filter(Boolean).slice(0, 3000) } }
      : {};
    const all = await this.prisma.product.findMany({ where, select: { id: true, name: true, description: true } });
    let updated = 0;
    let unchanged = 0;
    for (let i = 0; i < all.length; i += 50) {
      await Promise.all(all.slice(i, i + 50).map(async (p) => {
        const name = String(p.name || '').trim();
        const desc = String(p.description || '').trim();
        const hasAr = /[\u0600-\u06FF]/.test(name);
        const hasLat = /[A-Za-z]{2,}/.test(name);
        let nextName = name;
        let nextDesc = desc;

        if (hasAr && hasLat) {
          // Already bilingual (as in supplier file).
          nextName = name;
        } else if (hasAr && !hasLat && desc && /[A-Za-z]{2,}/.test(desc) && !/[\u0600-\u06FF]/.test(desc) && desc.length <= 180 && !/[\n\r]/.test(desc)) {
          // We previously split bilingual into Arabic name + French description.
          nextName = `${desc} – ${name}`;
        } else if (!hasAr && hasLat) {
          // French-only name: map to bilingual if we know Arabic.
          const mappedArabic = ARABIC_NAME_MAP[name] || ARABIC_NAME_MAP[name.replace(/\s+/g, ' ')];
          if (mappedArabic) nextName = `${name} – ${mappedArabic}`;
        }

        if (nextName === name) { unchanged++; return; }
        await this.prisma.product.update({
          where: { id: p.id },
          data: { name: nextName, description: nextDesc || null },
        });
        updated++;
      }));
    }
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId || null,
          action: 'PRODUCTS_BILINGUAL_NAMES',
          entityType: 'Product',
          after: { updated, unchanged },
        },
      });
    } catch { /* audit must never break the main flow */ }
    return { updated, unchanged, total: all.length };
  }

  /** Explicit admin upload of a local XLSX/CSV sheet; no supplier API or scraping. */
  async importFromSheet(input: {
    rows?: Array<{ name?: string; price?: string | number; imageUrl?: string; description?: string; images?: string[] | string }>;
    priceMode?: 'COST' | 'SALE';
    publish?: boolean;
    stock?: number;
    categoryId?: string | null;
    actorId?: string | null;
    updateExisting?: boolean;
  }) {
    const rows = Array.isArray(input.rows) ? input.rows.slice(0, 3000) : [];
    if (rows.length === 0) throw new BadRequestException('الملف لا يحتوي على صفوف للاستيراد.');
    const priceMode = input.priceMode === 'SALE' ? 'SALE' : 'COST';
    const publish = input.publish !== false;
    const stock = Math.max(0, Math.round(Number(input.stock ?? 0) || 0));
    const categoryId = input.categoryId ? String(input.categoryId) : null;
    const updateExisting = input.updateExisting !== false;
    if (categoryId) {
      const cat = await this.prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
      if (!cat) throw new BadRequestException('الفئة المحددة غير موجودة.');
    }
    const defaultMargin = { type: 'FIXED' as 'FIXED' | 'PERCENT', value: 0 };
    if (priceMode === 'COST') {
      const setting = await this.prisma.setting.findUnique({ where: { key: 'pricing.defaultMargin' } });
      const def = setting?.value as { type?: string; value?: number } | null;
      if (def && typeof def === 'object') {
        defaultMargin.type = def.type === 'PERCENT' ? 'PERCENT' : 'FIXED';
        defaultMargin.value = Math.max(0, Number(def.value || 0));
      }
    }

    const existing = await this.prisma.product.findMany({
      select: { id: true, slug: true, description: true, images: { select: { url: true } } },
    });
    const bySlug = new Map(existing.map((p) => [p.slug, p]));
    const seen = new Set(existing.map((p) => p.slug));
    const errors: Array<{ row: number; reason: string }> = [];
    const createPayloads: any[] = [];
    const updatePayloads: Array<{ id: string; description?: string; images?: string[] }> = [];
    let updated = 0;
    let unchanged = 0;

    const parseImages = (row: any): string[] => {
      const out: string[] = [];
      const push = (v: unknown) => {
        const s = String(v ?? '').trim();
        if (!s) return;
        const parts = s.split(/[|\n,;]+/).map((x) => x.trim()).filter(Boolean);
        for (const p of parts) if (/^https?:\/\/\S+$/i.test(p) && !out.includes(p)) out.push(p);
      };
      if (Array.isArray(row.images)) row.images.forEach(push); else push(row.images);
      push(row.imageUrl);
      return out.slice(0, 12);
    };

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i] || {};
      const rawName = String(row.name ?? '').trim();
      if (!rawName) { errors.push({ row: i + 1, reason: 'الاسم مفقود' }); continue; }
      const name = rawName.replace(/\s+/g, ' ');
      const slug = this.slugify(name);
      const description = String(row.description ?? '').trim().slice(0, 8000) || undefined;
      const images = parseImages(row);
      const price = this.parseSheetPrice(row.price as any);

      if (seen.has(slug)) {
        const ex = bySlug.get(slug);
        if (!updateExisting || !ex) { errors.push({ row: i + 1, reason: 'مكرر (موجود مسبقاً أو في نفس الملف)' }); continue; }
        const data: { id: string; description?: string; images?: string[] } = { id: ex.id };
        if (description && !String(ex.description || '').trim()) data.description = description;
        const existingUrls = new Set((ex.images || []).map((im: any) => String(im.url || '').trim()).filter(Boolean));
        const merged = [...existingUrls];
        for (const u of images) if (!existingUrls.has(u)) merged.push(u);
        if (merged.length > existingUrls.size) data.images = merged.slice(0, 12);
        if (data.description || data.images) updatePayloads.push(data); else unchanged++;
        continue;
      }
      seen.add(slug);
      if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
        errors.push({ row: i + 1, reason: 'السعر غير صالح' });
        continue;
      }
      const marginType = priceMode === 'COST' ? defaultMargin.type : 'FIXED';
      const marginValue = priceMode === 'COST' ? defaultMargin.value : 0;
      createPayloads.push({
        name,
        slug,
        description: description || null,
        costPrice: price,
        salePrice: priceMode === 'COST' ? this.computeSalePrice(price, marginType, marginValue) : price,
        marginType,
        marginValue,
        stockQuantity: stock,
        isPublished: publish,
        categoryId,
        supplierSource: 'XLSX',
        images: images.length > 0 ? images : [],
      });
    }

    let created = 0;
    for (let i = 0; i < createPayloads.length; i += 25) {
      const batch = createPayloads.slice(i, i + 25);
      const done = await Promise.all(batch.map((p) => this.create(p)));
      created += done.length;
    }
    for (let i = 0; i < updatePayloads.length; i += 25) {
      const batch = updatePayloads.slice(i, i + 25);
      await Promise.all(batch.map((p) => this.update(p.id, { description: p.description, images: p.images })));
      updated += batch.length;
    }

    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId || null,
          action: 'PRODUCTS_IMPORT_XLSX',
          entityType: 'Product',
          after: { created, updated, unchanged, skipped: errors.length, priceMode, publish },
        },
      });
    } catch { /* audit must never break the main flow */ }
    return { created, updated, unchanged, skipped: errors.length, total: rows.length, priceMode, errors: errors.slice(0, 100) };
  }

  /** Explicit admin-controlled bulk category assignment. */
  async bulkAssignCategory(input: { ids?: string[]; categoryId?: string | null; onlyUncategorized?: boolean; q?: string }) {
    const ids = Array.isArray(input.ids) ? input.ids.filter(Boolean).slice(0, 3000) : [];
    const categoryId = input.categoryId ? String(input.categoryId) : null;
    if (categoryId) {
      const cat = await this.prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
      if (!cat) throw new BadRequestException('الفئة المحددة غير موجودة.');
    }
    const where: Prisma.ProductWhereInput = ids.length > 0
      ? { id: { in: ids } }
      : {
          ...(input.onlyUncategorized ? { categoryId: null } : {}),
          ...(input.q
            ? {
                OR: [
                  { name: { contains: input.q, mode: 'insensitive' } },
                  { description: { contains: input.q, mode: 'insensitive' } },
                  { sku: { contains: input.q, mode: 'insensitive' } },
                ],
              }
            : {}),
        };
    return this.prisma.product.updateMany({ where, data: { categoryId } });
  }

  /** Explicit admin-controlled bulk publish (never triggered automatically). */
  async bulkPublish(input: {
    ids?: string[];
    onlyDrafts?: boolean;
    publish?: boolean;
    marginPercent?: number | string | null;
    stockQuantity?: number | string | null;
  }) {
    const publish = input.publish !== false;
    const ids = Array.isArray(input.ids) ? input.ids.filter(Boolean).slice(0, 3000) : [];
    const where: Prisma.ProductWhereInput = ids.length > 0
      ? { id: { in: ids } }
      : input.onlyDrafts === false ? {} : { isPublished: !publish };

    const margin = input.marginPercent == null || input.marginPercent === ''
      ? null
      : Math.min(200, Math.max(1, Number(input.marginPercent) || 0));
    const stock = input.stockQuantity == null || input.stockQuantity === ''
      ? null
      : Math.max(0, Math.round(Number(input.stockQuantity) || 0));

    if (margin == null && stock == null) {
      const result = await this.prisma.product.updateMany({
        where,
        data: { isPublished: publish, isActive: true },
      });
      return { count: result.count, marginApplied: null, stockApplied: null };
    }

    const selected = await this.prisma.product.findMany({ where, select: { id: true, costPrice: true } });
    if (selected.length > 3000) throw new Error('الحد الأقصى 3000 منتج في العملية الجماعية.');
    for (let i = 0; i < selected.length; i += 50) {
      const batch = selected.slice(i, i + 50);
      await Promise.all(batch.map((p) => this.prisma.product.update({
        where: { id: p.id },
        data: {
          isPublished: publish,
          isActive: true,
          ...(margin != null ? { salePrice: this.toDecimal(this.computeSalePrice(Number(p.costPrice), 'PERCENT', margin)) } : {}),
          ...(stock != null ? { stockQuantity: stock } : {}),
        },
      })));
    }
    return { count: selected.length, marginApplied: margin, stockApplied: stock };
  }

  /** Explicit admin action: apply one fixed margin (amount or percent) to every product. */
  async applyGlobalMargin(input: {
    marginType?: 'FIXED' | 'PERCENT';
    marginValue?: number | string;
    ids?: string[];
  }) {
    const marginType = input.marginType === 'PERCENT' ? 'PERCENT' : 'FIXED';
    const value = Number(input.marginValue);
    if (!Number.isFinite(value) || value < 0) {
      throw new BadRequestException('قيمة الهامش غير صالحة.');
    }
    if (marginType === 'PERCENT' && value > 200) {
      throw new BadRequestException('النسبة المئوية يجب أن تكون بين 0 و 200.');
    }
    if (marginType === 'FIXED' && value > 1_000_000) {
      throw new BadRequestException('المبلغ الثابت كبير جداً.');
    }
    const ids = Array.isArray(input.ids) ? input.ids.filter(Boolean).slice(0, 3000) : [];
    const where: Prisma.ProductWhereInput = ids.length > 0 ? { id: { in: ids } } : {};
    const selected = await this.prisma.product.findMany({ where, select: { id: true, costPrice: true } });
    if (selected.length > 3000) throw new BadRequestException('الحد الأقصى 3000 منتج في العملية الجماعية.');

    for (let i = 0; i < selected.length; i += 50) {
      const batch = selected.slice(i, i + 50);
      await Promise.all(batch.map((p) => this.prisma.product.update({
        where: { id: p.id },
        data: {
          marginType,
          marginValue: this.toDecimal(value),
          salePrice: this.toDecimal(this.computeSalePrice(Number(p.costPrice), marginType, value)),
        },
      })));
    }

    await this.prisma.setting.upsert({
      where: { key: 'pricing.defaultMargin' },
      update: { value: { type: marginType, value } },
      create: { key: 'pricing.defaultMargin', value: { type: marginType, value } },
    });
    return { count: selected.length, marginType, marginValue: value };
  }

  async upsertFromSupplier(
    payload: {
      supplierProductId: string;
      name: string;
      description?: string;
      costPrice: number;
      stockQuantity: number;
      images?: string[];
      supplierUrl?: string;
      supplierSku?: string;
      categoryName?: string;
    },
    defaultMargin: { type: 'FIXED' | 'PERCENT'; value: number },
  ) {
    const existing = await this.prisma.product.findFirst({
      where: { supplierSource: 'SAWA9LY', supplierProductId: payload.supplierProductId },
    });
    if (existing) {
      const sale = this.computeSalePrice(
        payload.costPrice,
        (existing.marginType as any) || defaultMargin.type,
        Number(existing.marginValue) || defaultMargin.value,
      );
      return this.prisma.product.update({
        where: { id: existing.id },
        data: {
          name: payload.name,
          description: payload.description ?? existing.description,
          costPrice: this.toDecimal(payload.costPrice),
          salePrice: this.toDecimal(sale),
          stockQuantity: payload.stockQuantity,
          supplierUrl: payload.supplierUrl ?? existing.supplierUrl,
          supplierSku: payload.supplierSku ?? existing.supplierSku,
          lastSyncedAt: new Date(),
          syncError: null,
        },
      });
    }
    const sale = this.computeSalePrice(payload.costPrice, defaultMargin.type, defaultMargin.value);
    return this.prisma.product.create({
      data: {
        name: payload.name,
        slug: this.slugify(`${payload.name}-${payload.supplierProductId}`),
        description: payload.description || null,
        supplierSource: 'SAWA9LY',
        supplierProductId: payload.supplierProductId,
        supplierSku: payload.supplierSku || null,
        supplierUrl: payload.supplierUrl || null,
        costPrice: this.toDecimal(payload.costPrice),
        salePrice: this.toDecimal(sale),
        marginType: defaultMargin.type,
        marginValue: this.toDecimal(defaultMargin.value),
        stockQuantity: payload.stockQuantity,
        isActive: true,
        isPublished: false, // admin must review/publish and set margin
        lastSyncedAt: new Date(),
        images: payload.images?.length
          ? { create: payload.images.map((url, i) => ({ url, sortOrder: i })) }
          : undefined,
      },
    });
  }
}
