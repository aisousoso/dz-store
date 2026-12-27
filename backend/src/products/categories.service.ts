import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service.js';

// Intentionally displayed as the last category in admin and storefront lists.
const LAST_CATEGORY_NAME = 'التخييم و التنزه';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  private slugify(value: string) {
    const base = (value || '')
      .toString()
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase();
    if (!base) return `category-${Date.now().toString(36)}`;
    if (base.length <= 80) return base;
    const hash = createHash('sha1').update(base).digest('hex').slice(0, 8);
    return `${base.slice(0, 71).replace(/-+$/g, '')}-${hash}`;
  }

  private withLastCategory<T extends { name: string }>(items: T[]): T[] {
    const isLast = (c: T) => c.name.replace(/\s+/g, ' ').trim() === LAST_CATEGORY_NAME;
    return [...items.filter((c) => !isLast(c)), ...items.filter(isLast)];
  }

  async listAdmin() {
    const [items, counts] = await Promise.all([
      this.prisma.category.findMany({ orderBy: [{ isActive: 'desc' }, { name: 'asc' }] }),
      this.prisma.product.groupBy({ by: ['categoryId'], _count: { _all: true } }),
    ]);
    const countMap = new Map(counts.map((c) => [c.categoryId, c._count._all]));
    return this.withLastCategory(items).map((c) => ({ ...c, productCount: countMap.get(c.id) || 0 }));
  }

  async listPublic() {
    const items = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true },
    });
    return this.withLastCategory(items);
  }

  async create(data: { name?: string; slug?: string; isActive?: boolean }) {
    const name = String(data.name || '').trim();
    if (!name) throw new BadRequestException('اسم الفئة مطلوب.');
    const slug = this.slugify(String(data.slug || name));
    try {
      return await this.prisma.category.create({ data: { name, slug, isActive: data.isActive !== false } });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new BadRequestException('اسم/رابط الفئة مستخدم بالفعل.');
      throw e;
    }
  }

  async update(id: string, data: { name?: string; slug?: string; isActive?: boolean }) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('الفئة غير موجودة.');
    const name = data.name !== undefined ? String(data.name || '').trim() : existing.name;
    if (!name) throw new BadRequestException('اسم الفئة مطلوب.');
    const slug = data.slug !== undefined ? this.slugify(String(data.slug || name)) : existing.slug;
    try {
      return await this.prisma.category.update({
        where: { id },
        data: { name, slug, ...(data.isActive !== undefined ? { isActive: !!data.isActive } : {}) },
      });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new BadRequestException('اسم/رابط الفئة مستخدم بالفعل.');
      throw e;
    }
  }

  async remove(id: string) {
    const existing = await this.prisma.category.findUnique({ where: { id }, include: { _count: { select: { products: true } } } });
    if (!existing) throw new NotFoundException('الفئة غير موجودة.');
    if (existing._count.products > 0) {
      // Detach products then delete to keep admin flow simple.
      await this.prisma.$transaction([
        this.prisma.product.updateMany({ where: { categoryId: id }, data: { categoryId: null } }),
        this.prisma.category.delete({ where: { id } }),
      ]);
      return { ok: true, detachedProducts: existing._count.products };
    }
    await this.prisma.category.delete({ where: { id } });
    return { ok: true, detachedProducts: 0 };
  }
}
