import { describe, expect, it } from 'vitest';
import { ProductsService } from './products.service.js';

describe('ProductsService.slugify', () => {
  const service = new ProductsService({} as any);

  it('keeps slugs unique for long names sharing the same prefix', () => {
    const prefix = 'Sac a dos d ecole style decontracte milkshake bleu avec compartiment ordinateur et poche avant '.repeat(2);
    const a = service.slugify(`${prefix}-6795`);
    const b = service.slugify(`${prefix}-6708`);
    expect(a).not.toBe(b);
    expect(a.length).toBeLessThanOrEqual(80);
    expect(b.length).toBeLessThanOrEqual(80);
  });

  it('resolves double-encoded slugs from older links', async () => {
    const slug = 'sacs-dos-d-cole-حقيبة-ظهر-6795';
    const expected = { id: 'p1', slug };
    const findFirst = async ({ where }: any) => (where.slug === slug ? expected : null);
    const svc = new ProductsService({ product: { findFirst } } as any);
    expect(await svc.getBySlug(encodeURIComponent(encodeURIComponent(slug)))).toEqual(expected);
    expect(await svc.getBySlug(slug)).toEqual(expected);
  });
});
