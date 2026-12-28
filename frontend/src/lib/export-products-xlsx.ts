import { api } from './api';

export type ExportProduct = {
  id: string;
  name: string;
  slug?: string | null;
  description?: string | null;
  costPrice?: number | string;
  salePrice: number | string;
  categoryId?: string | null;
  category?: { id?: string; name?: string; slug?: string } | null;
  images?: { url: string }[];
};

export type ExportCategory = { id: string; name: string };

export const EXPORT_HEADERS = ['اسم المنتج', 'الوصف', 'السعر', 'روابط صور المنتج', 'رابط المنتج', 'التصنيف'] as const;
const COLUMN_WIDTHS = [{ wch: 50 }, { wch: 70 }, { wch: 12 }, { wch: 90 }, { wch: 55 }, { wch: 22 }];

function safeSheetName(raw: string, used: Set<string>): string {
  const base = (raw || 'فئة').replace(/[\[\]:*?/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'فئة';
  let name = base;
  let suffix = 2;
  while (used.has(name)) {
    const tail = ` (${suffix++})`;
    name = `${base.slice(0, 31 - tail.length)}${tail}`;
  }
  used.add(name);
  return name;
}

function toRow(p: ExportProduct, categoryName: string, storeOrigin: string) {
  const price = Number(p.salePrice);
  const images = (p.images || []).map((img) => String(img?.url || '').trim()).filter(Boolean);
  const link = p.slug ? `${storeOrigin}/products/${encodeURIComponent(p.slug)}` : '';
  return {
    'اسم المنتج': String(p.name || '').trim(),
    'الوصف': String(p.description || '').trim(),
    'السعر': Number.isFinite(price) ? price : '',
    'روابط صور المنتج': images.join(' | '),
    'رابط المنتج': link,
    'التصنيف': categoryName,
  };
}

export async function buildProductsWorkbook(products: ExportProduct[], categories: ExportCategory[]) {
  const XLSX = await import('xlsx');
  const storeOrigin = typeof window !== 'undefined'
    ? window.location.origin
    : 'https://sahlhadz.vercel.app';
  const book = XLSX.utils.book_new();
  const used = new Set<string>();

  // Keep the live category order (التخييم و التنزه last), then uncategorized products.
  const categoryNames = categories.map((c) => String(c.name || '').trim()).filter(Boolean);
  const nameById = new Map(categories.map((c) => [c.id, String(c.name || '').trim()]));
  const orderedNames = [...categoryNames, 'بدون تصنيف'];
  const grouped = new Map<string, ExportProduct[]>();

  for (const p of products) {
    const name = p.category?.name?.trim() || nameById.get(p.categoryId || '') || 'بدون تصنيف';
    const list = grouped.get(name) || [];
    list.push(p);
    grouped.set(name, list);
  }

  const flatRows: ReturnType<typeof toRow>[] = [];
  const categorySheets: { name: string; sheet: ReturnType<typeof XLSX.utils.json_to_sheet> }[] = [];
  const makeSheet = (rows: ReturnType<typeof toRow>[], name: string) => {
    const sheet = XLSX.utils.json_to_sheet(rows, { header: [...EXPORT_HEADERS] });
    sheet['!cols'] = COLUMN_WIDTHS;
    categorySheets.push({ name: safeSheetName(name, used), sheet });
  };

  for (const name of orderedNames) {
    const group = grouped.get(name);
    if (!group || group.length === 0) continue;
    const rows = group.map((p) => toRow(p, name, storeOrigin));
    flatRows.push(...rows);
    makeSheet(rows, name);
  }

  // Any category missing from /admin/categories (e.g. inactive) is still included at the end.
  for (const [name, group] of grouped.entries()) {
    if (orderedNames.includes(name)) continue;
    const rows = group.map((p) => toRow(p, name, storeOrigin));
    flatRows.push(...rows);
    makeSheet(rows, name);
  }

  // First sheet contains the full catalog in category order, so it can be re-imported in one go.
  const allSheet = XLSX.utils.json_to_sheet(flatRows, { header: [...EXPORT_HEADERS] });
  allSheet['!cols'] = COLUMN_WIDTHS;
  XLSX.utils.book_append_sheet(book, allSheet, safeSheetName('كل المنتجات', used));
  for (const entry of categorySheets) XLSX.utils.book_append_sheet(book, entry.sheet, entry.name);
  return book;
}

export async function downloadProductsXlsx(products: ExportProduct[], categories: ExportCategory[]) {
  const XLSX = await import('xlsx');
  const book = await buildProductsWorkbook(products, categories);
  const day = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(book, `sahlhadz-products-${day}.xlsx`);
  return { count: products.length, sheets: book.SheetNames.length };
}

export async function downloadAllProductsXlsx() {
  const categories = await api<ExportCategory[]>('/admin/categories');
  const products: ExportProduct[] = [];
  let page = 1;
  let pages = 1;
  while (page <= pages) {
    const response = await api<{ items: ExportProduct[]; pages?: number }>(`/admin/products?limit=100&page=${page}`);
    const items = Array.isArray(response.items) ? response.items : [];
    products.push(...items);
    pages = Number(response.pages || 1);
    page += 1;
    if (items.length === 0) break;
  }
  return downloadProductsXlsx(products, Array.isArray(categories) ? categories : []);
}
