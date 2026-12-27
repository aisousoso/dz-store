import { describe, expect, it, vi } from 'vitest';
import { CategoriesService } from './categories.service.js';

const rows = [
  { id: '1', name: 'التخييم و التنزه', slug: 'camping', isActive: true },
  { id: '2', name: 'العناية و الجمال', slug: 'beauty', isActive: true },
  { id: '3', name: 'مطبخ', slug: 'kitchen', isActive: true },
];

describe('CategoriesService ordering', () => {
  it('places التخييم و التنزه last in the admin list', async () => {
    const service = new CategoriesService({
      category: { findMany: vi.fn(async () => rows) },
      product: { groupBy: vi.fn(async () => []) },
    } as any);
    const list = await service.listAdmin();
    expect(list.map((c: any) => c.name)).toEqual(['العناية و الجمال', 'مطبخ', 'التخييم و التنزه']);
  });

  it('places التخييم و التنزه last in the public list', async () => {
    const service = new CategoriesService({
      category: { findMany: vi.fn(async () => rows) },
    } as any);
    const list = await service.listPublic();
    expect(list.map((c) => c.name)).toEqual(['العناية و الجمال', 'مطبخ', 'التخييم و التنزه']);
  });
});
