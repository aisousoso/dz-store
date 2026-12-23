import { inflateRawSync } from 'node:zlib';

export type XlsxSheetCsv = { name: string; csv: string };

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function readZipEntries(buffer: Buffer): Map<string, Buffer> {
  let eocd = -1;
  const minPos = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minPos; i--) {
    if (buffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('ملف XLSX غير صالح (لم يتم العثور على جدول الملفات).');

  const entryCount = buffer.readUInt16LE(eocd + 10);
  const cdSize = buffer.readUInt32LE(eocd + 12);
  let pos = buffer.readUInt32LE(eocd + 16);
  const cdEnd = Math.min(buffer.length, pos + cdSize);
  const entries = new Map<string, Buffer>();

  for (let i = 0; i < entryCount && pos + 46 <= cdEnd; i++) {
    if (buffer.readUInt32LE(pos) !== CENTRAL_SIGNATURE) break;
    const method = buffer.readUInt16LE(pos + 10);
    const compressedSize = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localOffset = buffer.readUInt32LE(pos + 42);
    const name = buffer.toString('utf8', pos + 46, pos + 46 + nameLen).replace(/\\/g, '/');
    pos += 46 + nameLen + extraLen + commentLen;

    if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) continue;
    const localNameLen = buffer.readUInt16LE(localOffset + 26);
    const localExtraLen = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) entries.set(name, compressed);
    else if (method === 8) entries.set(name, inflateRawSync(compressed));
    else throw new Error(`صيغة ضغط غير مدعومة في ملف XLSX (${method}).`);
  }
  return entries;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function extractTagTexts(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'g');
  let result = '';
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) result += match[1];
  return decodeXmlEntities(result);
}

function readSharedStrings(xml: string | undefined): string[] {
  if (!xml) return [];
  const strings: string[] = [];
  const re = /<si\b[^>]*>([\s\S]*?)<\/si>|<si\b[^>]*\/>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(xml)) !== null) {
    strings.push(extractTagTexts(match[1] || '', 't'));
  }
  return strings;
}

function columnIndex(cellRef: string): number {
  const letters = (cellRef.match(/^[A-Z]+/i) || ['A'])[0].toUpperCase();
  let index = 0;
  for (let i = 0; i < letters.length; i++) index = index * 26 + letters.charCodeAt(i) - 64;
  return Math.max(0, index - 1);
}

function rowNumber(attrs: string, fallback: number): number {
  const match = attrs.match(/\br="(\d+)"/);
  return match ? Number(match[1]) : fallback;
}

function parseSheet(xml: string, shared: string[]): string[][] {
  const table: string[][] = [];
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
  let rowMatch: RegExpExecArray | null;
  let fallbackRow = 1;

  while ((rowMatch = rowRe.exec(xml)) !== null) {
    const rowIdx = rowNumber(rowMatch[1], fallbackRow) - 1;
    fallbackRow = rowIdx + 2;
    const cells: string[] = [];
    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch: RegExpExecArray | null;

    while ((cellMatch = cellRe.exec(rowMatch[2])) !== null) {
      const attrs = cellMatch[1];
      const inner = cellMatch[2] || '';
      const ref = (attrs.match(/\br="([A-Z]+\d+)"/i) || [])[1] || '';
      const col = columnIndex(ref || `A${rowIdx + 1}`);
      const type = (attrs.match(/\bt="([^"]+)"/) || [])[1] || 'n';
      let value = '';

      if (type === 'inlineStr') {
        value = extractTagTexts(inner, 't');
      } else {
        const vMatch = inner.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        const raw = vMatch ? decodeXmlEntities(vMatch[1]) : '';
        if (type === 's') value = shared[Number(raw)] ?? '';
        else if (type === 'b') value = raw === '1' ? 'TRUE' : raw === '0' ? 'FALSE' : raw;
        else value = raw;
      }
      cells[col] = value;
    }

    if (!table[rowIdx]) table[rowIdx] = [];
    for (let c = 0; c < cells.length; c++) table[rowIdx][c] = cells[c] ?? '';
  }
  return table;
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function toCsv(table: string[][]): string {
  return table
    .filter((row) => Array.isArray(row) && row.some((cell) => cell !== ''))
    .map((row) => row.map((cell) => escapeCsvCell(cell ?? '')).join(','))
    .join('\r\n');
}

export function isXlsxFilename(filename?: string): boolean {
  return /\.xlsx$/i.test(filename || '');
}

/** Converts every worksheet of an .xlsx workbook into CSV text chunks compatible with parseCsv(). */
export function xlsxToCsvChunks(buffer: Buffer): XlsxSheetCsv[] {
  if (buffer.length < 4 || buffer.readUInt32LE(0) !== LOCAL_SIGNATURE) {
    throw new Error('ملف XLSX غير صالح.');
  }
  const entries = readZipEntries(buffer);
  const workbook = entries.get('xl/workbook.xml');
  if (!workbook) throw new Error('ملف XLSX لا يحتوي على ورقة عمل.');

  const rels = entries.get('xl/_rels/workbook.xml.rels') || Buffer.alloc(0);
  const relMap = new Map<string, string>();
  const relRe = /<Relationship\b([^>]*)\/?>/g;
  let relMatch: RegExpExecArray | null;
  while ((relMatch = relRe.exec(rels.toString('utf8'))) !== null) {
    const id = (relMatch[1].match(/\bId="([^"]+)"/) || [])[1];
    const target = (relMatch[1].match(/\bTarget="([^"]+)"/) || [])[1];
    if (id && target) relMap.set(id, target.replace(/\\/g, '/'));
  }

  const shared = readSharedStrings(entries.get('xl/sharedStrings.xml')?.toString('utf8'));
  const sheets: XlsxSheetCsv[] = [];
  const sheetRe = /<sheet\b([^>]*)\/?>/g;
  let sheetMatch: RegExpExecArray | null;

  while ((sheetMatch = sheetRe.exec(workbook.toString('utf8'))) !== null) {
    const attrs = sheetMatch[1];
    const name = decodeXmlEntities((attrs.match(/\bname="([^"]+)"/) || [])[1] || `ورقة ${sheets.length + 1}`);
    const rid = (attrs.match(/\br:id="([^"]+)"/) || [])[1];
    const target = rid ? relMap.get(rid) : undefined;
    if (!target) continue;
    const path = target.startsWith('/') ? target.replace(/^\/+/, '') : `xl/${target.replace(/^\.\.\//, '')}`;
    const sheetXml = entries.get(path)?.toString('utf8');
    if (!sheetXml) continue;
    const csv = toCsv(parseSheet(sheetXml, shared));
    if (csv) sheets.push({ name, csv });
  }

  if (sheets.length === 0) throw new Error('لم يتم العثور على بيانات في ملف XLSX.');
  return sheets;
}
