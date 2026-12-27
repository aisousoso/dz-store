import type { PrismaService } from '../prisma/prisma.service.js';

// Keep التخييم و التنزه at the end of every category list and product grouping.
export const LAST_CATEGORY_NAME = 'التخييم و التنزه';

export function orderCategoriesLast<T extends { name: string }>(items: T[]): T[] {
  const isLast = (c: T) => c.name.replace(/\s+/g, ' ').trim() === LAST_CATEGORY_NAME;
  return [...items.filter((c) => !isLast(c)), ...items.filter(isLast)];
}

export async function buildCategoryRank(prisma: PrismaService): Promise<Map<string, number>> {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: { id: true, name: true },
  });
  return new Map(orderCategoriesLast(categories).map((c, index) => [c.id, index]));
}
