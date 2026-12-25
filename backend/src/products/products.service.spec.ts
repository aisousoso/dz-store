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
});
