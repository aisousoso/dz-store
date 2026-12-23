import { describe, expect, it } from 'vitest';
import { parseCsv, pick, parseNumber, CSV_ALIASES, extractSupplierProductId, extractName, extractPrice, extractImageUrl, extractProductUrl } from './csv.js';

describe('manual CSV import helpers', () => {
  it('parses Arabic and English headers with quoted values', () => {
    const csv = '\uFEFFمعرف_المنتج,اسم المنتج,سعر التكلفة,سعر البيع,المخزون\r\n' +
      'SW-101,"هاتف، لون أسود",1 200 دج,1 500 دج,7\r\n';
    const parsed = parseCsv(csv);
    expect(parsed.rows).toHaveLength(1);
    expect(pick(parsed.rows[0], CSV_ALIASES.supplierProductId)).toBe('SW-101');
    expect(pick(parsed.rows[0], CSV_ALIASES.name)).toBe('هاتف، لون أسود');
    expect(parseNumber(pick(parsed.rows[0], CSV_ALIASES.costPrice))).toBe(1200);
    expect(parseNumber(pick(parsed.rows[0], CSV_ALIASES.salePrice))).toBe(1500);
    expect(parseNumber(pick(parsed.rows[0], CSV_ALIASES.stockQuantity))).toBe(7);
  });

  it('supports semicolon delimiters and decimal commas', () => {
    const parsed = parseCsv('supplierProductId;name;costPrice;salePrice;stockQuantity\nS2;Article;12,5;18,50;3');
    expect(pick(parsed.rows[0], CSV_ALIASES.costPrice)).toBe('12,5');
    expect(parseNumber(pick(parsed.rows[0], CSV_ALIASES.costPrice))).toBe(12.5);
    expect(parseNumber(pick(parsed.rows[0], CSV_ALIASES.salePrice))).toBe(18.5);
  });
});


