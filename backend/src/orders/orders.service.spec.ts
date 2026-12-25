import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { OrdersService } from './orders.service.js';

const fakeOrder = {
  id: 'o1',
  orderNumber: 'ORD-1',
  items: [
    {
      id: 'i1',
      productName: 'Test',
      quantity: 1,
      product: { id: 'p1', slug: 'test', images: [{ url: 'https://example.com/a.jpg' }] },
    },
    { id: 'i2', productName: 'No image', quantity: 2, product: null },
  ],
};

function makeService() {
  return new OrdersService(
    {
      order: {
        findUnique: async () => fakeOrder,
        findFirst: async () => fakeOrder,
      },
    } as any,
    {} as any,
    {} as any,
  );
}

describe('OrdersService order item images', () => {
  it('exposes the first product image on each item for admin order detail', async () => {
    const result = await makeService().getById('o1');
    expect(result.items[0].imageUrl).toBe('https://example.com/a.jpg');
    expect(result.items[1].imageUrl).toBeNull();
  });

  it('exposes the first product image on each item for public order tracking', async () => {
    const result = await makeService().getPublicOrder('ORD-1', '0550000000');
    expect(result.items[0].imageUrl).toBe('https://example.com/a.jpg');
    expect(result.items[0].product.slug).toBe('test');
  });

  it('rejects missing tracking parameters with 400 instead of crashing', async () => {
    await expect(makeService().getPublicOrder('ORD-1', '')).rejects.toThrow(BadRequestException);
    await expect(makeService().getPublicOrder('', '0550000000')).rejects.toThrow(BadRequestException);
  });

  it('returns 404 for an unknown order instead of null', async () => {
    const svc = new OrdersService(
      { order: { findFirst: async () => null } } as any,
      {} as any,
      {} as any,
    );
    await expect(svc.getPublicOrder('ORD-UNKNOWN', '0550000000')).rejects.toThrow(NotFoundException);
  });
});
