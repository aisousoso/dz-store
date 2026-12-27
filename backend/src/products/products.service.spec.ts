import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ProductsService } from './products.service.js';

const products = [
  { id: 'p1', costPrice: 1000 },
  { id: 'p2', costPrice: 2450 },
];

function makeService() {
  const update = vi.fn(async ({ where }: any) => ({ id: where.id }));
  const upsert = vi.fn(async () => ({}));
  const prisma = {
    product: {
      findMany: vi.fn(async () => products),
      update,
    },
    setting: { upsert },
  };
  return { service: new ProductsService(prisma as any), update, upsert };
}

describe('ProductsService.applyGlobalMargin', () => {
  it('computes salePrice from cost + fixed amount for all products', async () => {
    const { service, update, upsert } = makeService();
    const res = await service.applyGlobalMargin({ marginType: 'FIXED', marginValue: 500 });
    expect(res).toEqual({ count: 2, marginType: 'FIXED', marginValue: 500 });
    expect(update).toHaveBeenCalledTimes(2);
    expect(update.mock.calls[0][0].data).toMatchObject({ marginType: 'FIXED', salePrice: expect.anything() });
    expect(Number(update.mock.calls[0][0].data.salePrice)).toBe(1500);
    expect(Number(update.mock.calls[1][0].data.salePrice)).toBe(2950);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { key: 'pricing.defaultMargin' },
      create: { key: 'pricing.defaultMargin', value: { type: 'FIXED', value: 500 } },
    }));
  });

  it('computes salePrice from cost * (1 + percent/100)', async () => {
    const { service, update } = makeService();
    await service.applyGlobalMargin({ marginType: 'PERCENT', marginValue: 30 });
    expect(Number(update.mock.calls[0][0].data.salePrice)).toBe(1300);
    expect(Number(update.mock.calls[1][0].data.salePrice)).toBe(3185);
  });

  it('rejects invalid margin values', async () => {
    const { service, update } = makeService();
    await expect(service.applyGlobalMargin({ marginType: 'FIXED', marginValue: -10 })).rejects.toThrow(BadRequestException);
    await expect(service.applyGlobalMargin({ marginType: 'PERCENT', marginValue: 250 })).rejects.toThrow(BadRequestException);
    expect(update).not.toHaveBeenCalled();
  });

  it('uses the saved default margin when creating a product without an explicit margin', async () => {
    const create = vi.fn(async ({ data }: any) => data);
    const service = new ProductsService({
      setting: { findUnique: vi.fn(async () => ({ value: { type: 'PERCENT', value: 30 } })) },
      product: { create },
    } as any);
    await service.create({ name: 'Test', costPrice: 1000 });
    expect(Number(create.mock.calls[0][0].data.salePrice)).toBe(1300);
    expect(create.mock.calls[0][0].data.marginType).toBe('PERCENT');
    expect(Number(create.mock.calls[0][0].data.marginValue)).toBe(30);
  });

  it('requires typed confirmation before deleting all products', async () => {
    const del = vi.fn();
    const service = new ProductsService({ product: { deleteMany: del } } as any);
    await expect(service.deleteAllProducts({ confirm: '' })).rejects.toThrow(BadRequestException);
    expect(del).not.toHaveBeenCalled();
  });

  it('deletes unreferenced products and keeps products linked to order items', async () => {
    const del = vi.fn(async () => ({ count: 2 }));
    const unlink = vi.fn(async () => ({ count: 1 }));
    const audit = vi.fn(async () => ({}));
    const service = new ProductsService({
      product: {
        findMany: vi.fn(async () => [{ id: 'p1' }, { id: 'p2' }, { id: 'p3' }]),
        deleteMany: del,
      },
      orderItem: { findMany: vi.fn(async () => [{ productId: 'p3' }]) },
      syncLogItem: { updateMany: unlink },
      auditLog: { create: audit },
    } as any);
    const res = await service.deleteAllProducts({ confirm: 'DELETE ALL', actorId: 'admin1' });
    expect(res).toEqual({ deleted: 2, skipped: 1 });
    expect(unlink).toHaveBeenCalledWith({ where: { productId: { in: ['p1', 'p2', 'p3'] } }, data: { productId: null } });
    expect(del).toHaveBeenCalledWith({ where: { id: { in: ['p1', 'p2', 'p3'], notIn: ['p3'] } } });
    expect(audit).toHaveBeenCalled();
  });

  it('parses Algerian sheet price formats', () => {
    const s = new ProductsService({} as any);
    expect(s.parseSheetPrice('1,200 دج')).toBe(1200);
    expect(s.parseSheetPrice('1.200 دج')).toBe(1200);
    expect(s.parseSheetPrice('1200,50')).toBe(1200.5);
    expect(s.parseSheetPrice('1,234.50')).toBe(1234.5);
    expect(s.parseSheetPrice(700)).toBe(700);
    expect(Number.isNaN(s.parseSheetPrice('غير متاح'))).toBe(true);
  });

  it('imports sheet rows with saved margin, images, and duplicate skipping', async () => {
    const create = vi.fn(async ({ data }: any) => data);
    const service = new ProductsService({
      setting: { findUnique: vi.fn(async () => ({ value: { type: 'PERCENT', value: 30 } })) },
      product: { findMany: vi.fn(async () => [{ id: 'ex1', slug: 'existing-item', description: null, images: [] }]), create },
      auditLog: { create: vi.fn(async () => ({})) },
    } as any);
    const res = await service.importFromSheet({
      rows: [
        { name: 'منتج جديد', price: '1,200 دج', imageUrl: 'https://example.com/a.jpg' },
        { name: 'Existing Item', price: '500 دج' },
        { name: 'منتج جديد', price: '1,200 دج' },
        { name: 'بلا سعر', price: '—' },
      ],
      priceMode: 'COST',
      stock: 5,
      publish: true,
      updateExisting: false,
    });
    expect(res.created).toBe(1);
    expect(res.skipped).toBe(3);
    expect(create).toHaveBeenCalledTimes(1);
    const data = create.mock.calls[0][0].data;
    expect(Number(data.costPrice)).toBe(1200);
    expect(Number(data.salePrice)).toBe(1560);
    expect(data.marginType).toBe('PERCENT');
    expect(data.images.create).toEqual([{ url: 'https://example.com/a.jpg', sortOrder: 0 }]);
    expect(data.isPublished).toBe(true);
    expect(data.stockQuantity).toBe(5);
  });

  it('updates existing products with description and multiple images from scraper sheet', async () => {
    const create = vi.fn(async ({ data }: any) => data);
    const update = vi.fn(async ({ where, data }: any) => ({ id: where.id, ...data }));
    const createMany = vi.fn(async () => ({}));
    const tx = {
      productImage: { deleteMany: vi.fn(async () => ({})), createMany },
      product: { update },
    };
    const service = new ProductsService({
      $transaction: vi.fn(async (fn: any) => fn(tx)),
      product: {
        findMany: vi.fn(async () => [{ id: 'p1', slug: 'attelle-de-maintien', description: '', images: [{ url: 'https://img/1.jpg' }] }]),
        create,
        findUnique: vi.fn(async () => ({ id: 'p1' })),
        update,
      },
      auditLog: { create: vi.fn(async () => ({})) },
    } as any);
    const res = await service.importFromSheet({
      rows: [
        { name: 'Attelle de maintien', price: '1200', description: 'وصف مفصل', images: 'https://img/1.jpg | https://img/2.jpg | https://img/3.jpg' },
      ],
      priceMode: 'SALE',
      updateExisting: true,
    });
    expect(res.created).toBe(0);
    expect(res.updated).toBe(1);
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0].data.description).toBe('وصف مفصل');
    expect(createMany).toHaveBeenCalledTimes(1);
    expect(createMany.mock.calls[0][0].data).toEqual([
      { productId: 'p1', url: 'https://img/1.jpg', sortOrder: 0 },
      { productId: 'p1', url: 'https://img/2.jpg', sortOrder: 1 },
      { productId: 'p1', url: 'https://img/3.jpg', sortOrder: 2 },
    ]);
  });

  it('uses sheet price as final sale price when priceMode is SALE', async () => {
    const create = vi.fn(async ({ data }: any) => data);
    const service = new ProductsService({
      product: { findMany: vi.fn(async () => []), create },
      auditLog: { create: vi.fn(async () => ({})) },
    } as any);
    await service.importFromSheet({ rows: [{ name: 'Test', price: '950 دج' }], priceMode: 'SALE' });
    expect(Number(create.mock.calls[0][0].data.salePrice)).toBe(950);
    expect(create.mock.calls[0][0].data.marginType).toBe('FIXED');
  });

  it('extracts Arabic names from bilingual supplier rows and exact French mappings', () => {
    const s = new ProductsService({} as any);
    expect(s.toArabicProductName('Attelle de Maintien du Pouce – دعامة قابلة للتعديل لتثبيت الإبهام')).toEqual({
      name: 'دعامة قابلة للتعديل لتثبيت الإبهام',
      original: 'Attelle de Maintien du Pouce',
    });
    expect(s.toArabicProductName('Lot de 2 séparateurs- طقم مكون من قطعتين').name).toBe('طقم مكون من قطعتين');
    expect(s.toArabicProductName('Chapeau de soulagement des maux de tête en Gel extensible').name)
      .toBe('قبعة جل مرنة لتخفيف الصداع');
    expect(s.toArabicProductName('Rasoir Électrique 2-en-1 pour Femme ماكينة حلاقة نسائية 2 في 1')).toEqual({
      name: 'ماكينة حلاقة نسائية 2 في 1',
      original: 'Rasoir Électrique 2-en-1 pour Femme',
    });
    expect(s.toArabicProductName('ألة الحجامة الكهربائية للجسم - Ventouse Hijama électrique')).toEqual({
      name: 'ألة الحجامة الكهربائية للجسم',
      original: 'Ventouse Hijama électrique',
    });
  });

  it('updates existing product names to Arabic without changing slugs', async () => {
    const update = vi.fn(async () => ({}));
    const service = new ProductsService({
      product: {
        findMany: vi.fn(async () => [
          { id: 'p1', name: 'Attelle de Maintien du Pouce – دعامة قابلة للتعديل', description: null },
          { id: 'p2', name: 'منتج عربي', description: 'وصف' },
        ]),
        update,
      },
      auditLog: { create: vi.fn(async () => ({})) },
    } as any);
    const res = await service.applyArabicNames({ actorId: 'admin1' });
    expect(res).toEqual({ updated: 1, unchanged: 1, total: 2 });
    expect(update).toHaveBeenCalledTimes(1);
    expect(update.mock.calls[0][0].data).toEqual({ name: 'دعامة قابلة للتعديل', description: 'Attelle de Maintien du Pouce' });
  });
});

describe('ProductsService.listPublic ordering', () => {
  it('groups published products by live category order with التخييم و التنزه last', async () => {
    const service = new ProductsService({
      category: {
        findMany: vi.fn(async () => [
          { id: 'c-camp', name: 'التخييم و التنزه' },
          { id: 'c-beauty', name: 'العناية و الجمال' },
          { id: 'c-kitchen', name: 'مطبخ' },
        ]),
      },
      product: {
        findMany: vi.fn(async () => [
          { id: 'p-camp', categoryId: 'c-camp' },
          { id: 'p-kitchen', categoryId: 'c-kitchen' },
          { id: 'p-none', categoryId: null },
          { id: 'p-beauty', categoryId: 'c-beauty' },
        ]),
      },
    } as any);
    const res = await service.listPublic({ page: '1', limit: '10' });
    expect(res.items.map((p: any) => p.id)).toEqual(['p-beauty', 'p-kitchen', 'p-camp', 'p-none']);
    expect(res.total).toBe(4);
    expect(res.pages).toBe(1);
  });

  it('paginates the category-ordered catalog consistently', async () => {
    const service = new ProductsService({
      category: {
        findMany: vi.fn(async () => [
          { id: 'c-beauty', name: 'العناية و الجمال' },
          { id: 'c-camp', name: 'التخييم و التنزه' },
        ]),
      },
      product: {
        findMany: vi.fn(async () => [
          { id: 'p-camp', categoryId: 'c-camp' },
          { id: 'p-beauty-1', categoryId: 'c-beauty' },
          { id: 'p-beauty-2', categoryId: 'c-beauty' },
        ]),
      },
    } as any);
    const first = await service.listPublic({ page: '1', limit: '2' });
    const second = await service.listPublic({ page: '2', limit: '2' });
    expect(first.items.map((p: any) => p.id)).toEqual(['p-beauty-1', 'p-beauty-2']);
    expect(second.items.map((p: any) => p.id)).toEqual(['p-camp']);
    expect(first.total).toBe(3);
    expect(first.pages).toBe(2);
  });
});
