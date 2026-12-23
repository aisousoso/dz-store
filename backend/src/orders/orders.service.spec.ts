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
});
