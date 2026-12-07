import zlib from 'node:zlib';
import { stripEmoji } from './grimorio-core';

export type AiImportTarget =
  | 'auto'
  | 'tablas'
  | 'biblioteca'
  | 'entrenamiento'
  | 'habitos';

export type MediaCategory = 'libros' | 'audiolibros' | 'series' | 'mangas' | 'anime';

export interface ParsedSheetSummary {
  name: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
  truncated: boolean;
}

export interface ParsedWorkbookData {
  fileName: string;
  sheets: ParsedSheetSummary[];
  totalRows: number;
}

export interface AiBibliotecaItem {
  category: MediaCategory;
  title: string;
  author: string;
  total: number;
  done: number;
  status: string;
  phase: string;
  notes: string;
}

export interface AiTableColumn {
  key: string;
  label: string;
  type: 't' | 'n' | 's' | 'p';
  options?: string[];
}

export interface AiTableImport {
  targetKey: string;
  name: string;
  group: string;
  columns: AiTableColumn[];
  rows: Array<Record<string, string | number>>;
}

export interface AiRoutineImport {
  name: string;
  time: string;
  days: number[];
  durationMin: number;
}

export interface AiTrainingGoalImport {
  cat: string;
  title: string;
  dir: 'up' | 'down';
  base: number;
  cur: number;
  target: number;
  unit: string;
  horizon: string;
  status: string;
  notes: string;
}

export interface AiTrainingProtocolImport {
  cat: string;
  title: string;
  meta: string;
  zones: string;
  items: Array<{ n: string; rx: string; rest: string; cue: string }>;
}

export interface AiTrainingDayImport {
  d: number;
  morning: string;
  night: string;
  sleep: string;
  nutType: 'doble' | 'unica' | 'descanso';
  rest: boolean;
}

export interface AiTrainingImport {
  cycleName?: string;
  subtitle?: string;
  goals: AiTrainingGoalImport[];
  weekPlan: AiTrainingDayImport[];
  protocols: AiTrainingProtocolImport[];
}

export interface NormalizedAiImportPlan {
  summary: string;
  detectedModules: string[];
  biblioteca: AiBibliotecaItem[];
  tables: AiTableImport[];
  habits: Array<{ name: string }>;
  counters: Array<{ name: string }>;
  routines: AiRoutineImport[];
  training: AiTrainingImport | null;
}

const MAX_SHEETS = 10;
const MAX_ROWS_PER_SHEET = 200;
const MAX_COLS_PER_SHEET = 30;
const MAX_CELL_LEN = 260;
const MAX_ZIP_ENTRIES = 250;
const MAX_UNCOMPRESSED_ENTRY_BYTES = 10 * 1024 * 1024; // 10 MB anti-zip-bomb limit

const VALID_MEDIA_CATS = new Set<MediaCategory>([
  'libros',
  'audiolibros',
  'series',
  'mangas',
  'anime',
]);

export function cleanCellText(val: unknown): string {
  if (val === null || val === undefined) return '';
  let s = stripEmoji(String(val)).replace(/\r?\n/g, ' ').trim();
  if (s.length > MAX_CELL_LEN) s = s.slice(0, MAX_CELL_LEN);
  return s;
}

export function slugifyKey(raw: string, fallback = 'campo'): string {
  const lowered = String(raw || '').trim().toLowerCase();
  if (lowered === '__proto__' || lowered === 'constructor' || lowered === 'prototype') {
    return fallback;
  }
  const s = stripEmoji(String(raw || ''))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36);
  if (!s || s === '__proto__' || s === 'constructor' || s === 'prototype') {
    return fallback;
  }
  return s;
}

/* ==================== ZERO-DEPENDENCY OOXML (.XLSX) & CSV/TSV PARSER ==================== */
function decodeXmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);/g, (_m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseXmlAttr(tag: string, name: string): string {
  const idx = tag.indexOf(`${name}=`);
  if (idx === -1) return '';
  const quote = tag[idx + name.length + 1];
  if (quote !== '"' && quote !== "'") return '';
  const end = tag.indexOf(quote, idx + name.length + 2);
  if (end === -1) return '';
  return decodeXmlEntities(tag.slice(idx + name.length + 2, end));
}

function colRefToIndex(ref: string): number {
  let idx = 0;
  for (let i = 0; i < ref.length; i++) {
    const ch = ref.charCodeAt(i);
    if (ch >= 65 && ch <= 90) {
      idx = idx * 26 + (ch - 64);
    } else if (ch >= 97 && ch <= 122) {
      idx = idx * 26 + (ch - 96);
    } else {
      break;
    }
  }
  return Math.max(0, idx - 1);
}

function readZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  if (buf.length < 22) {
    throw new Error('Archivo ZIP/XLSX incompleto.');
  }
  // Locate End of Central Directory signature (0x06054b50)
  const minPos = Math.max(0, buf.length - 65557);
  let eocdPos = -1;
  for (let i = buf.length - 22; i >= minPos; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdPos = i;
      break;
    }
  }
  if (eocdPos === -1) {
    throw new Error('Estructura ZIP de archivo .xlsx inválida.');
  }

  const totalEntries = Math.min(buf.readUInt16LE(eocdPos + 10), MAX_ZIP_ENTRIES);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);
  let pos = cdOffset;

  for (let n = 0; n < totalEntries && pos + 46 <= buf.length; n++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) break;
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const uncompSize = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOff = buf.readUInt32LE(pos + 42);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nameLen).replace(/^\/+/, '');
    pos += 46 + nameLen + extraLen + commentLen;

    if (uncompSize > MAX_UNCOMPRESSED_ENTRY_BYTES) {
      throw new Error('Una hoja dentro del archivo .xlsx excede el tamaño seguro permitido.');
    }
    if (localOff + 30 > buf.length || buf.readUInt32LE(localOff) !== 0x04034b50) {
      continue;
    }
    const localNameLen = buf.readUInt16LE(localOff + 26);
    const localExtraLen = buf.readUInt16LE(localOff + 28);
    const dataStart = localOff + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compSize;
    if (dataEnd > buf.length) continue;

    const rawSlice = buf.subarray(dataStart, dataEnd);
    if (method === 0) {
      entries.set(name, Buffer.from(rawSlice));
    } else if (method === 8) {
      const inflated = zlib.inflateRawSync(rawSlice, {
        maxOutputLength: MAX_UNCOMPRESSED_ENTRY_BYTES,
      });
      entries.set(name, inflated);
    }
  }
  return entries;
}

function extractTextNodes(xmlFragment: string): string {
  const parts: string[] = [];
  let cursor = 0;
  while (cursor < xmlFragment.length) {
    const start = xmlFragment.indexOf('<t', cursor);
    if (start === -1) break;
    const nextChar = xmlFragment[start + 2];
    if (nextChar !== '>' && nextChar !== ' ' && nextChar !== '\t' && nextChar !== '\n') {
      cursor = start + 2;
      continue;
    }
    const openEnd = xmlFragment.indexOf('>', start + 2);
    if (openEnd === -1) break;
    if (xmlFragment[openEnd - 1] === '/') {
      cursor = openEnd + 1;
      continue;
    }
    const close = xmlFragment.indexOf('</t>', openEnd + 1);
    if (close === -1) break;
    parts.push(decodeXmlEntities(xmlFragment.slice(openEnd + 1, close)));
    cursor = close + 4;
  }
  return parts.join('');
}

function parseSharedStrings(xml: string): string[] {
  const strings: string[] = [];
  let cursor = 0;
  while (cursor < xml.length) {
    const start = xml.indexOf('<si', cursor);
    if (start === -1) break;
    const openEnd = xml.indexOf('>', start + 3);
    if (openEnd === -1) break;
    const close = xml.indexOf('</si>', openEnd + 1);
    if (close === -1) break;
    strings.push(extractTextNodes(xml.slice(openEnd + 1, close)));
    cursor = close + 5;
  }
  return strings;
}

function parseWorkbookSheetsMeta(
  wbXml: string,
  relsXml: string
): Array<{ name: string; target: string }> {
  const relMap = new Map<string, string>();
  let rCursor = 0;
  while (rCursor < relsXml.length) {
    const start = relsXml.indexOf('<Relationship', rCursor);
    if (start === -1) break;
    const end = relsXml.indexOf('>', start);
    if (end === -1) break;
    const tag = relsXml.slice(start, end + 1);
    const id = parseXmlAttr(tag, 'Id');
    const target = parseXmlAttr(tag, 'Target');
    if (id && target) {
      const normalized = target.startsWith('/')
        ? target.slice(1)
        : target.startsWith('xl/')
          ? target
          : `xl/${target.replace(/^\.\//, '')}`;
      relMap.set(id, normalized);
    }
    rCursor = end + 1;
  }

  const out: Array<{ name: string; target: string }> = [];
  let sCursor = 0;
  while (sCursor < wbXml.length && out.length < MAX_SHEETS) {
    const start = wbXml.indexOf('<sheet', sCursor);
    if (start === -1) break;
    const nextChar = wbXml[start + 6];
    if (nextChar !== ' ' && nextChar !== '\t' && nextChar !== '\n') {
      sCursor = start + 6;
      continue;
    }
    const end = wbXml.indexOf('>', start);
    if (end === -1) break;
    const tag = wbXml.slice(start, end + 1);
    const name = parseXmlAttr(tag, 'name') || `Hoja_${out.length + 1}`;
    const rid = parseXmlAttr(tag, 'r:id');
    const target = relMap.get(rid) || `xl/worksheets/sheet${out.length + 1}.xml`;
    out.push({ name, target });
    sCursor = end + 1;
  }
  return out;
}

function parseWorksheetMatrix(sheetXml: string, sharedStrings: string[]): string[][] {
  const matrix: string[][] = [];
  let rCursor = 0;
  while (rCursor < sheetXml.length && matrix.length < MAX_ROWS_PER_SHEET + 10) {
    const rowStart = sheetXml.indexOf('<row', rCursor);
    if (rowStart === -1) break;
    const nextChar = sheetXml[rowStart + 4];
    if (nextChar !== '>' && nextChar !== ' ') {
      rCursor = rowStart + 4;
      continue;
    }
    const openEnd = sheetXml.indexOf('>', rowStart + 4);
    if (openEnd === -1) break;
    if (sheetXml[openEnd - 1] === '/') {
      rCursor = openEnd + 1;
      continue;
    }
    const rowEnd = sheetXml.indexOf('</row>', openEnd + 1);
    if (rowEnd === -1) break;

    const rowBody = sheetXml.slice(openEnd + 1, rowEnd);
    const rowCells: string[] = [];
    let cCursor = 0;
    let implicitCol = 0;

    while (cCursor < rowBody.length) {
      const cStart = rowBody.indexOf('<c', cCursor);
      if (cStart === -1) break;
      const cNext = rowBody[cStart + 2];
      if (cNext !== '>' && cNext !== ' ') {
        cCursor = cStart + 2;
        continue;
      }
      const cOpenEnd = rowBody.indexOf('>', cStart + 2);
      if (cOpenEnd === -1) break;
      const openTag = rowBody.slice(cStart, cOpenEnd + 1);
      const ref = parseXmlAttr(openTag, 'r');
      const colIdx = ref ? colRefToIndex(ref) : implicitCol;
      implicitCol = colIdx + 1;

      let cellBody = '';
      if (rowBody[cOpenEnd - 1] === '/') {
        cCursor = cOpenEnd + 1;
      } else {
        const cEnd = rowBody.indexOf('</c>', cOpenEnd + 1);
        if (cEnd === -1) break;
        cellBody = rowBody.slice(cOpenEnd + 1, cEnd);
        cCursor = cEnd + 4;
      }

      if (colIdx >= MAX_COLS_PER_SHEET) continue;

      const cellType = parseXmlAttr(openTag, 't');
      let value = '';
      if (cellType === 'inlineStr') {
        value = extractTextNodes(cellBody);
      } else {
        const vStart = cellBody.indexOf('<v>');
        const vEnd = vStart !== -1 ? cellBody.indexOf('</v>', vStart + 3) : -1;
        const rawV = vStart !== -1 && vEnd !== -1 ? decodeXmlEntities(cellBody.slice(vStart + 3, vEnd)) : '';
        if (cellType === 's') {
          const idx = parseInt(rawV, 10);
          value = Number.isFinite(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
        } else if (cellType === 'b') {
          value = rawV === '1' ? 'Sí' : 'No';
        } else {
          value = rawV;
        }
      }

      while (rowCells.length <= colIdx) rowCells.push('');
      rowCells[colIdx] = cleanCellText(value);
    }

    if (rowCells.some((cell) => cell !== '')) {
      matrix.push(rowCells);
    }
    rCursor = rowEnd + 6;
  }
  return matrix;
}

function buildSummaryFromMatrix(rawName: string, rawMatrix: string[][]): ParsedSheetSummary | null {
  if (!rawMatrix.length) return null;
  let headerIdx = 0;
  while (headerIdx < rawMatrix.length && rawMatrix[headerIdx].every((c) => !cleanCellText(c))) {
    headerIdx++;
  }
  if (headerIdx >= rawMatrix.length) return null;

  const rawHeaders = rawMatrix[headerIdx].slice(0, MAX_COLS_PER_SHEET);
  const colCount = Math.max(
    1,
    rawHeaders.reduce<number>((acc, cell, idx) => (cleanCellText(cell) !== '' ? idx + 1 : acc), 0),
    ...rawMatrix.slice(headerIdx + 1, headerIdx + 25).map((r) => Math.min(r.length, MAX_COLS_PER_SHEET))
  );

  const headers: string[] = [];
  for (let c = 0; c < colCount; c++) {
    headers.push(cleanCellText(rawHeaders[c]) || `Columna_${c + 1}`);
  }

  const nonEmptyRows: string[][] = [];
  for (const row of rawMatrix.slice(headerIdx + 1)) {
    const cells: string[] = [];
    let hasAny = false;
    for (let c = 0; c < colCount; c++) {
      const txt = cleanCellText(row[c]);
      if (txt) hasAny = true;
      cells.push(txt);
    }
    if (hasAny) nonEmptyRows.push(cells);
  }

  const truncated = nonEmptyRows.length > MAX_ROWS_PER_SHEET;
  return {
    name: cleanCellText(rawName) || 'Hoja',
    headers,
    rows: nonEmptyRows.slice(0, MAX_ROWS_PER_SHEET),
    totalRows: nonEmptyRows.length,
    truncated,
  };
}

function parseDelimitedLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      out.push(cleanCellText(cur));
      cur = '';
      if (out.length >= MAX_COLS_PER_SHEET) return out;
    } else {
      cur += ch;
    }
  }
  out.push(cleanCellText(cur));
  return out;
}

export function parseDelimitedTextToWorkbook(
  rawText: string,
  label = 'tabla_pegada.csv'
): ParsedWorkbookData {
  const cleaned = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return { fileName: label, sheets: [], totalRows: 0 };
  }
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) {
    return { fileName: label, sheets: [], totalRows: 0 };
  }

  const first = lines[0];
  const delim = first.includes('\t')
    ? '\t'
    : first.includes(';')
      ? ';'
      : first.includes('|')
        ? '|'
        : ',';

  const matrix = lines.map((line) => parseDelimitedLine(line, delim));
  const summary = buildSummaryFromMatrix('Tabla', matrix);
  return {
    fileName: cleanCellText(label) || 'tabla_pegada.csv',
    sheets: summary ? [summary] : [],
    totalRows: summary ? summary.totalRows : 0,
  };
}

export function extractWorkbookFromBuffer(
  buffer: Buffer | Uint8Array,
  fileName: string
): ParsedWorkbookData {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
  const safeName = cleanCellText(fileName) || 'archivo.xlsx';

  // Detect ZIP/OOXML magic header ("PK\x03\x04")
  const isZip = buf.length >= 4 && buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
  if (!isZip) {
    // Reject legacy binary OLE2 (.xls) cleanly with actionable guidance
    const isOle2 = buf.length >= 4 && buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
    if (isOle2) {
      throw new Error('Formato .xls antiguo no soportado directamente. Guárdalo como .xlsx o .csv en Excel.');
    }
    const text = buf.toString('utf8');
    return parseDelimitedTextToWorkbook(text, safeName);
  }

  const entries = readZipEntries(buf);
  const sharedStringsBuf = entries.get('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsBuf ? parseSharedStrings(sharedStringsBuf.toString('utf8')) : [];
  const wbBuf = entries.get('xl/workbook.xml');
  const relsBuf = entries.get('xl/_rels/workbook.xml.rels');

  const sheetMeta =
    wbBuf && relsBuf
      ? parseWorkbookSheetsMeta(wbBuf.toString('utf8'), relsBuf.toString('utf8'))
      : [...entries.keys()]
          .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
          .sort()
          .slice(0, MAX_SHEETS)
          .map((target, idx) => ({ name: `Hoja_${idx + 1}`, target }));

  const sheets: ParsedSheetSummary[] = [];
  let totalRows = 0;

  for (const meta of sheetMeta) {
    const wsBuf = entries.get(meta.target);
    if (!wsBuf) continue;
    const matrix = parseWorksheetMatrix(wsBuf.toString('utf8'), sharedStrings);
    const summary = buildSummaryFromMatrix(meta.name, matrix);
    if (summary) {
      sheets.push(summary);
      totalRows += summary.totalRows;
    }
  }

  return {
    fileName: safeName,
    sheets,
    totalRows,
  };
}

export function normalizeAiImportPlan(raw: unknown): NormalizedAiImportPlan {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const summary =
    cleanCellText(obj.summary) ||
    'Se analizaron los datos del archivo y se prepararon los campos listos para importar.';

  const bibliotecaRaw = Array.isArray(obj.biblioteca) ? obj.biblioteca : [];
  const biblioteca: AiBibliotecaItem[] = [];
  for (const item of bibliotecaRaw.slice(0, 120)) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const rawCat = String(m.category || 'libros').toLowerCase().trim() as MediaCategory;
    const category: MediaCategory = VALID_MEDIA_CATS.has(rawCat) ? rawCat : 'libros';
    const title = cleanCellText(m.title).slice(0, 140);
    if (!title) continue;
    const total = Math.max(0, Math.round(Number(m.total) || 0));
    const doneRaw = Math.max(0, Math.round(Number(m.done) || 0));
    const done = total > 0 ? Math.min(total, doneRaw) : doneRaw;
    biblioteca.push({
      category,
      title,
      author: cleanCellText(m.author).slice(0, 100),
      total,
      done,
      status:
        cleanCellText(m.status).slice(0, 40) ||
        (done > 0 && total > 0 && done >= total
          ? 'Completado'
          : done > 0
            ? 'Leyendo'
            : 'Por Empezar'),
      phase: cleanCellText(m.phase).slice(0, 80),
      notes: cleanCellText(m.notes).slice(0, 220),
    });
  }

  const tablesRaw = Array.isArray(obj.tables) ? obj.tables : [];
  const tables: AiTableImport[] = [];
  for (const tRaw of tablesRaw.slice(0, 8)) {
    if (!tRaw || typeof tRaw !== 'object') continue;
    const t = tRaw as Record<string, unknown>;
    const name = cleanCellText(t.name).slice(0, 80);
    if (!name) continue;
    const targetKey = slugifyKey(String(t.targetKey || name), 'tabla');
    const group = cleanCellText(t.group).slice(0, 40) || 'Importadas';
    const colsRaw = Array.isArray(t.columns) ? t.columns : [];
    const seenKeys = new Set<string>();
    const columns: AiTableColumn[] = [];
    for (const cRaw of colsRaw.slice(0, 16)) {
      if (!cRaw || typeof cRaw !== 'object') continue;
      const c = cRaw as Record<string, unknown>;
      const label = cleanCellText(c.label).slice(0, 60);
      const key = slugifyKey(String(c.key || label), `col_${columns.length + 1}`);
      if (!label || seenKeys.has(key)) continue;
      seenKeys.add(key);
      const rawType = String(c.type || 't').trim();
      const type: 't' | 'n' | 's' | 'p' =
        rawType === 'n' || rawType === 's' || rawType === 'p' ? rawType : 't';
      const options = Array.isArray(c.options)
        ? [...new Set(c.options.map((o) => cleanCellText(o)).filter(Boolean))].slice(0, 20)
        : undefined;
      columns.push(type === 's' && options?.length ? { key, label, type, options } : { key, label, type });
    }
    if (columns.length === 0) continue;

    const rowsRaw = Array.isArray(t.rows) ? t.rows : [];
    const rows: Array<Record<string, string | number>> = [];
    for (const rRaw of rowsRaw.slice(0, 200)) {
      if (!rRaw || typeof rRaw !== 'object') continue;
      const rec = rRaw as Record<string, unknown>;
      const outRow: Record<string, string | number> = {};
      if (Array.isArray(rec.cells)) {
        for (const cell of rec.cells) {
          if (!cell || typeof cell !== 'object') continue;
          const ce = cell as Record<string, unknown>;
          const ck = slugifyKey(String(ce.key || ''), '');
          if (!ck || !seenKeys.has(ck)) continue;
          const colDef = columns.find((col) => col.key === ck);
          if (colDef && (colDef.type === 'n' || colDef.type === 'p')) {
            const num = Number(String(ce.value ?? '').replace(/[^0-9.-]/g, ''));
            outRow[ck] = Number.isFinite(num) ? num : 0;
          } else {
            outRow[ck] = cleanCellText(ce.value);
          }
        }
      } else {
        for (const col of columns) {
          if (rec[col.key] !== undefined) {
            if (col.type === 'n' || col.type === 'p') {
              const num = Number(String(rec[col.key] ?? '').replace(/[^0-9.-]/g, ''));
              outRow[col.key] = Number.isFinite(num) ? num : 0;
            } else {
              outRow[col.key] = cleanCellText(rec[col.key]);
            }
          }
        }
      }
      if (Object.values(outRow).some((v) => String(v).trim() !== '')) {
        rows.push(outRow);
      }
    }
    if (rows.length > 0) {
      tables.push({ targetKey, name, group, columns, rows });
    }
  }

  const habitsRaw = Array.isArray(obj.habits) ? obj.habits : [];
  const seenHab = new Set<string>();
  const habits: Array<{ name: string }> = [];
  for (const h of habitsRaw) {
    const name = cleanCellText(typeof h === 'string' ? h : (h as Record<string, unknown>)?.name).slice(0, 80);
    if (!name || seenHab.has(name.toLowerCase())) continue;
    seenHab.add(name.toLowerCase());
    habits.push({ name });
    if (habits.length >= 30) break;
  }

  const countersRaw = Array.isArray(obj.counters) ? obj.counters : [];
  const seenCon = new Set<string>();
  const counters: Array<{ name: string }> = [];
  for (const c of countersRaw) {
    const name = cleanCellText(typeof c === 'string' ? c : (c as Record<string, unknown>)?.name).slice(0, 60);
    if (!name || seenCon.has(name.toLowerCase())) continue;
    seenCon.add(name.toLowerCase());
    counters.push({ name });
    if (counters.length >= 20) break;
  }

  const routinesRaw = Array.isArray(obj.routines) ? obj.routines : [];
  const routines: AiRoutineImport[] = [];
  for (const rRaw of routinesRaw.slice(0, 20)) {
    if (!rRaw || typeof rRaw !== 'object') continue;
    const r = rRaw as Record<string, unknown>;
    const name = cleanCellText(r.name).slice(0, 80);
    if (!name) continue;
    const timeRaw = cleanCellText(r.time);
    const time = /^\d{2}:\d{2}$/.test(timeRaw) ? timeRaw : '08:00';
    const days = Array.isArray(r.days)
      ? [...new Set(r.days.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))]
      : [1, 2, 3, 4, 5];
    const durationMin = Math.max(0, Math.min(480, Math.round(Number(r.durationMin) || 30)));
    routines.push({ name, time, days: days.length ? days : [1, 2, 3, 4, 5], durationMin });
  }

  let training: AiTrainingImport | null = null;
  if (obj.training && typeof obj.training === 'object') {
    const tr = obj.training as Record<string, unknown>;
    const goals: AiTrainingGoalImport[] = [];
    if (Array.isArray(tr.goals)) {
      for (const gRaw of tr.goals.slice(0, 25)) {
        if (!gRaw || typeof gRaw !== 'object') continue;
        const g = gRaw as Record<string, unknown>;
        const title = cleanCellText(g.title).slice(0, 120);
        if (!title) continue;
        goals.push({
          cat: cleanCellText(g.cat).slice(0, 40) || 'Personal',
          title,
          dir: g.dir === 'down' ? 'down' : 'up',
          base: Number.isFinite(Number(g.base)) ? Number(g.base) : 0,
          cur: Number.isFinite(Number(g.cur)) ? Number(g.cur) : 0,
          target: Number.isFinite(Number(g.target)) ? Number(g.target) : 10,
          unit: cleanCellText(g.unit).slice(0, 30),
          horizon: cleanCellText(g.horizon).slice(0, 50),
          status: cleanCellText(g.status).slice(0, 30) || 'En curso',
          notes: cleanCellText(g.notes).slice(0, 220),
        });
      }
    }

    const weekPlan: AiTrainingDayImport[] = [];
    if (Array.isArray(tr.weekPlan)) {
      for (const dRaw of tr.weekPlan.slice(0, 7)) {
        if (!dRaw || typeof dRaw !== 'object') continue;
        const dObj = dRaw as Record<string, unknown>;
        const dNum = Number(dObj.d);
        if (!Number.isInteger(dNum) || dNum < 0 || dNum > 6) continue;
        const nutRaw = String(dObj.nutType || 'unica');
        const nutType: 'doble' | 'unica' | 'descanso' =
          nutRaw === 'doble' || nutRaw === 'descanso' ? nutRaw : 'unica';
        weekPlan.push({
          d: dNum,
          morning: cleanCellText(dObj.morning).slice(0, 180),
          night: cleanCellText(dObj.night).slice(0, 180),
          sleep: cleanCellText(dObj.sleep).slice(0, 140),
          nutType,
          rest: Boolean(dObj.rest),
        });
      }
    }

    const protocols: AiTrainingProtocolImport[] = [];
    if (Array.isArray(tr.protocols)) {
      for (const pRaw of tr.protocols.slice(0, 15)) {
        if (!pRaw || typeof pRaw !== 'object') continue;
        const p = pRaw as Record<string, unknown>;
        const title = cleanCellText(p.title).slice(0, 120);
        if (!title) continue;
        const items = Array.isArray(p.items)
          ? p.items
              .filter((it) => it && typeof it === 'object')
              .map((it) => {
                const rec = it as Record<string, unknown>;
                return {
                  n: cleanCellText(rec.n).slice(0, 120),
                  rx: cleanCellText(rec.rx).slice(0, 60),
                  rest: cleanCellText(rec.rest).slice(0, 40) || '—',
                  cue: cleanCellText(rec.cue).slice(0, 220),
                };
              })
              .filter((it) => it.n)
              .slice(0, 30)
          : [];
        if (items.length > 0) {
          protocols.push({
            cat: cleanCellText(p.cat).slice(0, 40) || 'Entrenamiento',
            title,
            meta: cleanCellText(p.meta).slice(0, 100),
            zones: cleanCellText(p.zones).slice(0, 160),
            items,
          });
        }
      }
    }

    const cycleName = cleanCellText(tr.cycleName).slice(0, 120);
    const subtitle = cleanCellText(tr.subtitle).slice(0, 180);
    if (goals.length || weekPlan.length || protocols.length || cycleName) {
      training = {
        cycleName: cycleName || undefined,
        subtitle: subtitle || undefined,
        goals,
        weekPlan,
        protocols,
      };
    }
  }

  const detectedModules: string[] = [];
  if (tables.length) detectedModules.push('tablas');
  if (biblioteca.length) detectedModules.push('biblioteca');
  if (training) detectedModules.push('entrenamiento');
  if (habits.length || counters.length || routines.length) detectedModules.push('habitos');

  return {
    summary,
    detectedModules,
    biblioteca,
    tables,
    habits,
    counters,
    routines,
    training,
  };
}
