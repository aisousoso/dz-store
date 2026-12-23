import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { isXlsxFilename, xlsxToCsvChunks } from './xlsx.js';
import { parseCsv, extractSupplierProductId, extractName, extractPrice, extractImageUrl, extractProductUrl } from './csv.js';

function buildXlsx(entries: Array<{ name: string; content: string; deflate?: boolean }>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = Buffer.from(entry.content, 'utf8');
    const data = entry.deflate ? deflateRawSync(raw) : raw;
    const method = entry.deflate ? 8 : 0;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);

    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, eocd]);
}

describe('manual XLSX import', () => {
  it('extracts Sawa9ly worksheets with shared strings and DZD prices', () => {
    const buffer = buildXlsx([
      {
        name: 'xl/workbook.xml',
        content: '<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
          '<sheets><sheet name="Catalogue" sheetId="1" r:id="rId1"/></sheets></workbook>',
      },
      {
        name: 'xl/_rels/workbook.xml.rels',
        content: '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>',
      },
      {
        name: 'xl/sharedStrings.xml',
        deflate: true,
        content: '<sst><si><t>text-center href</t></si><si><t>w-52 src</t></si><si><t>mt-2</t></si>' +
          '<si><t>text-center</t></si><si><t>Sacs à dos d&amp;école - حقيبة ظهر</t></si></sst>',
      },
      {
        name: 'xl/worksheets/sheet1.xml',
        content: '<worksheet><sheetData>' +
          '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c>' +
          '<c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>' +
          '<row r="2"><c r="A2" t="str"><v>https://sawa9ly.app/product/6795</v></c>' +
          '<c r="B2" t="str"><v>https://sawa9ly.app/storage/81565/bag.jpeg</v></c>' +
          '<c r="C2" t="s"><v>4</v></c><c r="D2" t="str"><v>1,850 دج</v></c></row>' +
          '</sheetData></worksheet>',
      },
    ]);

    expect(isXlsxFilename('sawa9ly.xlsx')).toBe(true);
    const sheets = xlsxToCsvChunks(buffer);
    expect(sheets).toHaveLength(1);
    expect(sheets[0].name).toBe('Catalogue');

    const parsed = parseCsv(sheets[0].csv);
    expect(parsed.rows).toHaveLength(1);
    const row = parsed.rows[0];
    expect(extractSupplierProductId(row)).toBe('6795');
    expect(extractName(row)).toBe('Sacs à dos d&école - حقيبة ظهر');
    expect(extractPrice(row)).toBe(1850);
    expect(extractImageUrl(row)).toContain('/storage/81565/bag.jpeg');
    expect(extractProductUrl(row)).toBe('https://sawa9ly.app/product/6795');
  });

  it('rejects non-xlsx buffers', () => {
    expect(() => xlsxToCsvChunks(Buffer.from('not a zip'))).toThrow();
  });
});
