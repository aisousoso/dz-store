export type ParsedCsv = {
  headers: string[];
  rows: Record<string, string>[];
};

function normalizeHeader(value: string) {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\s_\-./]+/g, '');
}

function detectDelimiter(headerLine: string) {
  const candidates = [',', ';', '\t'];
  let best = ',';
  let bestCount = -1;
  for (const candidate of candidates) {
    let count = 0;
    let inQuotes = false;
    for (let i = 0; i < headerLine.length; i++) {
      const ch = headerLine[i];
      if (ch === '"') inQuotes = !inQuotes;
      else if (!inQuotes && ch === candidate) count++;
    }
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return best;
}

function splitCsv(text: string, delimiter: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      record.push(field.trim());
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      record.push(field.trim());
      if (record.some((cell) => cell !== '')) records.push(record);
      record = [];
      field = '';
    } else {
      field += ch;
    }
  }
  record.push(field.trim());
  if (record.some((cell) => cell !== '')) records.push(record);
  return records;
}

export function parseCsv(text: string): ParsedCsv {
  const cleaned = (text || '').replace(/^\uFEFF/, '');
  const firstLine = cleaned.split(/\r?\n/)[0] || '';
  const delimiter = detectDelimiter(firstLine);
  const records = splitCsv(cleaned, delimiter);
  if (records.length === 0) return { headers: [], rows: [] };

  const headers = records[0].map((h) => normalizeHeader(h));
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < records.length; i++) {
    const row: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (key && row[key] === undefined) row[key] = records[i][c] || '';
    }
    rows.push(row);
  }
  return { headers, rows };
}

export function pick(row: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    const value = row[normalizeHeader(alias)];
    if (value !== undefined && value !== '') return value.trim();
  }
  return '';
}

export function parseNumber(raw: string): number | null {
  if (!raw) return null;
  let value = raw.trim().replace(/\s/g, '');
  value = value.replace(/د\.?ج|dzd|da/gi, '');
  value = value.replace(/[٬٫]/g, (m) => (m === '٬' ? ',' : '.'));
  value = value.replace(/[^\d.,-]/g, '');
  if (!value || value === '-' || value === '.' || value === ',') return null;
  const lastComma = value.lastIndexOf(',');
  const lastDot = value.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    value = lastComma > lastDot ? value.replace(/\./g, '').replace(/,/g, '.') : value.replace(/,/g, '');
  } else if (lastComma >= 0) {
    const parts = value.split(',');
    value = parts.length === 2 ? parts.join('.') : value.replace(/,/g, '');
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export const CSV_ALIASES = {
  supplierProductId: ['supplierProductId', 'supplier_id', 'product_id', 'productid', 'id', 'معرف_المنتج', 'رمز_المنتج', 'رقم_المنتج', 'المعرف'],
  name: ['name', 'title', 'productName', 'product', 'الاسم', 'اسم_المنتج', 'المنتج'],
  costPrice: ['costPrice', 'cost', 'wholesalePrice', 'supplierPrice', 'buyPrice', 'سعر_التكلفة', 'التكلفة', 'سعر_الشراء', 'سعر_المورد'],
  salePrice: ['salePrice', 'sellingPrice', 'retailPrice', 'price', 'سعر_البيع', 'السعر'],
  stockQuantity: ['stockQuantity', 'stock', 'quantity', 'qty', 'available', 'المخزون', 'الكمية', 'الرصيد'],
  supplierSku: ['supplierSku', 'sku', 'reference', 'الرمز', 'رمز_المورد'],
  description: ['description', 'details', 'الوصف', 'التفاصيل'],
  imageUrl: ['imageUrl', 'image', 'images', 'photo', 'رابط_الصورة', 'الصورة'],
  categoryName: ['categoryName', 'category', 'الفئة', 'التصنيف'],
  supplierUrl: ['supplierUrl', 'url', 'link', 'رابط_المنتج', 'الرابط'],
};
