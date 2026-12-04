export interface SleepEntry {
  bed?: string;
  wake?: string;
}

export interface TableColumn {
  k: string;
  l: string;
  t: string;
  o?: string[];
  f?: [string, string, string, number?];
  fx?: string;
  suf?: string;
}

export interface TableDef {
  n: string;
  h: string;
  s?: string;
  g?: string;
  cols: TableColumn[];
  rows: Record<string, unknown>[];
}

export type StatusTone = 'done' | 'active' | 'warn' | 'danger' | 'idle';

const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;

const SIGNAL_REPLACEMENTS: Array<[RegExp, string]> = [
  [/▂▄▆█\s*\(4\s*-\s*Crítico\)/gi, 'N4 · Crítico'],
  [/▂▄▆\s*\(3\s*-\s*Alto\)/gi, 'N3 · Alto'],
  [/▂▄\s*\(2\s*-\s*Medio\)/gi, 'N2 · Medio'],
  [/▂\s*\(1\s*-\s*Bajo\)/gi, 'N1 · Bajo'],
  [/★★★★\s*\(A\s*-\s*Primaria\/Verificada\)/gi, 'Nivel A · Primaria/Verificada'],
  [/★★★☆\s*\(B\s*-\s*Medio Riguroso\)/gi, 'Nivel B · Medio Riguroso'],
  [/★★☆☆\s*\(C\s*-\s*Contrastar sesgo\)/gi, 'Nivel C · Contrastar sesgo'],
  [/★☆☆☆\s*\(D\s*-\s*Opinión\/Ruido\)/gi, 'Nivel D · Opinión/Ruido'],
  [/▪▪▪▪\s*\(4\s*-\s*Ley propia\)/gi, '4/4 · Ley propia'],
  [/▪▪▪▫\s*\(3\s*-\s*Sólida\)/gi, '3/4 · Sólida'],
  [/▪▪▫▫\s*\(2\s*-\s*En prueba\)/gi, '2/4 · En prueba'],
  [/▪▫▫▫\s*\(1\s*-\s*Hipótesis\)/gi, '1/4 · Hipótesis'],
];

export function stripEmoji(input: string): string {
  if (!input) return '';
  let out = String(input);
  for (const [pattern, replacement] of SIGNAL_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  out = out
    .replace(EMOJI_RE, '')
    .replace(/[▂▄▆█★☆▪▫]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out;
}

export function hasEmoji(input: string): boolean {
  if (!input) return false;
  return EMOJI_RE.test(input) || /[▂▄▆█★☆▪▫]/.test(input);
}

export function sanitizeDeep<T>(value: T): T {
  if (typeof value === 'string') {
    return stripEmoji(value) as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = sanitizeDeep(val);
    }
    return result as T;
  }
  return value;
}

export function statusTone(raw: string): StatusTone {
  const s = stripEmoji(raw).toLowerCase();
  if (!s) return 'idle';
  if (
    /completad|dominad|consolidad|cumplid|validad|inmunizad|aplicad|escuchad|vist|exacto|cubierto|lista|listo|ok\b/.test(
      s
    )
  ) {
    return 'done';
  }
  if (
    /leyendo|activ|entrenamiento|digest|prueba|calibrando|subi|programad|nuevo|implementando|escuchando/.test(
      s
    )
  ) {
    return 'active';
  }
  if (/ajustar|justo|reprogramad|pendiente|espera|control/.test(s)) {
    return 'warn';
  }
  if (/pausad|descartad|abandonad|sobrecargad|no cumplido|refutad|virus/.test(s)) {
    return 'danger';
  }
  return 'idle';
}

export function mins(time: string): number {
  const parts = time.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

export function hrsOf(entry: SleepEntry): number {
  if (!entry.bed || !entry.wake) return 0;
  return ((mins(entry.wake) - mins(entry.bed) + 1440) % 1440) / 60;
}

const SV = 'aeiouáéíóúü';
const ST = 'aeoáéíóú';

export function syl(word: string): number {
  let count = 0;
  let prev = 0;
  for (const ch of word.toLowerCase()) {
    if (!SV.includes(ch)) {
      prev = 0;
      continue;
    }
    const strength = ST.includes(ch) ? 2 : 1;
    if (!prev || (prev === 2 && strength === 2)) count++;
    prev = strength;
  }
  return count;
}

export function rima(word: string): string {
  const vowels =
    word
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .match(/[aeiou]/g) || [];
  return vowels.slice(-2).join('');
}

export function isFormulaCol(col: TableColumn): boolean {
  return Boolean(col.f || (col.fx && col.fx.trim()));
}

export function formulaToExpr(col: TableColumn): string {
  if (col.fx && col.fx.trim()) return col.fx.trim();
  if (!col.f) return '';
  const [op, aKey, bKey, mult] = col.f;
  if (op === 'sub') return `[${aKey}] - [${bKey}]`;
  if (op === 'div') return mult && mult !== 1 ? `([${aKey}] / [${bKey}]) * ${mult}` : `[${aKey}] / [${bKey}]`;
  return `[${aKey}] / [${bKey}]`;
}

type FxToken =
  | { type: 'num'; v: number }
  | { type: 'ref'; v: string }
  | { type: 'id'; v: string }
  | { type: 'op'; v: string };

function tokenizeFormula(expr: string): FxToken[] | null {
  const tokens: FxToken[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '[') {
      const end = expr.indexOf(']', i + 1);
      if (end < 0) return null;
      const key = expr.slice(i + 1, end).trim();
      if (!key) return null;
      tokens.push({ type: 'ref', v: key });
      i = end + 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
      const num = parseFloat(expr.slice(i, j));
      if (!Number.isFinite(num)) return null;
      tokens.push({ type: 'num', v: num });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[A-Za-z0-9_]/.test(expr[j])) j++;
      tokens.push({ type: 'id', v: expr.slice(i, j).toUpperCase() });
      i = j;
      continue;
    }
    const two = expr.slice(i, i + 2);
    if (two === '>=' || two === '<=' || two === '==' || two === '!=') {
      tokens.push({ type: 'op', v: two });
      i += 2;
      continue;
    }
    if ('+-*/(),><'.includes(ch)) {
      tokens.push({ type: 'op', v: ch });
      i++;
      continue;
    }
    return null;
  }
  return tokens;
}

export function evalCustomFormula(
  expr: string,
  resolveCol: (key: string) => number
): number | '' {
  const tokens = tokenizeFormula(expr);
  if (!tokens || !tokens.length) return '';
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseCmp(): number {
    let left = parseAdd();
    while (
      peek()?.type === 'op' &&
      ['==', '!=', '>=', '<=', '>', '<'].includes(String(peek()!.v))
    ) {
      const op = String(consume().v);
      const right = parseAdd();
      if (op === '==') left = left === right ? 1 : 0;
      else if (op === '!=') left = left !== right ? 1 : 0;
      else if (op === '>=') left = left >= right ? 1 : 0;
      else if (op === '<=') left = left <= right ? 1 : 0;
      else if (op === '>') left = left > right ? 1 : 0;
      else left = left < right ? 1 : 0;
    }
    return left;
  }

  function parseAdd(): number {
    let left = parseMul();
    while (peek()?.type === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = consume().v;
      const right = parseMul();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseMul(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek()!.v === '*' || peek()!.v === '/')) {
      const op = consume().v;
      const right = parseUnary();
      if (op === '/') {
        if (right === 0) return Number.NaN;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = consume().v;
      const val = parseUnary();
      return op === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const t = peek();
    if (!t) return Number.NaN;
    if (t.type === 'num') {
      consume();
      return t.v;
    }
    if (t.type === 'ref') {
      consume();
      return resolveCol(t.v);
    }
    if (t.type === 'id') {
      const fn = String(consume().v);
      if (peek()?.type !== 'op' || peek()!.v !== '(') return Number.NaN;
      consume(); // '('
      const args: number[] = [];
      if (!(peek()?.type === 'op' && peek()!.v === ')')) {
        args.push(parseCmp());
        while (peek()?.type === 'op' && peek()!.v === ',') {
          consume();
          args.push(parseCmp());
        }
      }
      if (peek()?.type !== 'op' || peek()!.v !== ')') return Number.NaN;
      consume(); // ')'
      if (fn === 'SUM') return args.reduce((a, b) => a + b, 0);
      if (fn === 'AVG') return args.length ? args.reduce((a, b) => a + b, 0) / args.length : Number.NaN;
      if (fn === 'MIN') return args.length ? Math.min(...args) : Number.NaN;
      if (fn === 'MAX') return args.length ? Math.max(...args) : Number.NaN;
      if (fn === 'ABS') return args.length ? Math.abs(args[0]) : Number.NaN;
      if (fn === 'ROUND') {
        const d = args.length > 1 ? Math.max(0, Math.min(6, Math.round(args[1]))) : 0;
        const m = 10 ** d;
        return Math.round(args[0] * m) / m;
      }
      if (fn === 'CLAMP') {
        if (args.length < 3) return Number.NaN;
        return Math.min(args[2], Math.max(args[1], args[0]));
      }
      if (fn === 'IF') {
        if (args.length < 3) return Number.NaN;
        return args[0] ? args[1] : args[2];
      }
      return Number.NaN;
    }
    if (t.type === 'op' && t.v === '(') {
      consume();
      const val = parseCmp();
      if (peek()?.type !== 'op' || peek()!.v !== ')') return Number.NaN;
      consume();
      return val;
    }
    return Number.NaN;
  }

  const out = parseCmp();
  if (pos !== tokens.length || !Number.isFinite(out)) return '';
  return Math.round(out * 100) / 100;
}

export function cget(
  row: Record<string, unknown>,
  col: TableColumn,
  table: TableDef,
  visited = new Set<string>()
): unknown {
  if (!isFormulaCol(col)) return row[col.k];
  if (visited.has(col.k)) return '';
  const nextVisited = new Set(visited);
  nextVisited.add(col.k);
  const getVal = (key: string): number => {
    const target = table.cols.find((x) => x.k === key);
    if (!target) return 0;
    const raw = isFormulaCol(target) ? cget(row, target, table, nextVisited) : row[key];
    return parseFloat(String(raw ?? '').replace(',', '.')) || 0;
  };
  if (col.fx && col.fx.trim()) {
    return evalCustomFormula(col.fx, getVal);
  }
  const [op, aKey, bKey, mult] = col.f!;
  const b = getVal(bKey);
  if (op === 'sub') return Math.round((getVal(aKey) - b) * 100) / 100;
  if (op === 'div') return b > 0 ? Math.round((getVal(aKey) / b) * (mult || 1) * 10) / 10 : '';
  return b > 0 ? Math.round((getVal(aKey) / b) * 10) / 10 : '';
}

export function calcDailyProgress(
  habits: Array<{ id: string }>,
  routines: Array<{ id: string; d: number[] }>,
  dayState: { h: Record<string, boolean>; r: Record<string, boolean> },
  weekday: number
): { done: number; total: number; pct: number } {
  const due = routines.filter((r) => r.d.includes(weekday));
  const total = habits.length + due.length;
  const done =
    habits.filter((h) => dayState.h[h.id]).length +
    due.filter((r) => dayState.r[r.id]).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}

export interface ReportItem {
  n: string;
  p: number | null;
}

export interface MilestoneNode {
  idx: number;
  name: string;
  shortName: string;
  targetDay: number;
  actualDay: number | null;
  plotDay: number;
  done: boolean;
  progressPct: number | null;
  dateStr: string;
}

export interface MilestoneStepPoint {
  day: number;
  completed: number;
  pct: number;
}

export interface MilestoneTimeline {
  mk: string;
  daysInMonth: number;
  todayDay: number | null;
  completedCount: number;
  totalCount: number;
  completionPct: number;
  nodes: MilestoneNode[];
  steps: MilestoneStepPoint[];
}

export function daysInMonth(mk: string): number {
  const [yStr, mStr] = mk.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  return new Date(y, m, 0).getDate();
}

export function buildMilestoneTimeline(
  mk: string,
  reports: ReportItem[],
  infMap: Record<number | string, boolean>,
  infAtMap: Record<number | string, string>,
  todayStr: string
): MilestoneTimeline {
  const dim = daysInMonth(mk);
  const totalCount = reports.length;
  const todayDay =
    todayStr && todayStr.slice(0, 7) === mk ? Math.min(dim, Math.max(1, Number(todayStr.slice(8, 10)) || 1)) : null;

  const nodes: MilestoneNode[] = reports.map((r, i) => {
    const cleanName = stripEmoji(r.n);
    const shortName = cleanName.replace(/^Informe\s+de\s+/i, '').trim() || cleanName;
    const targetDay = Math.max(1, Math.min(dim, Math.round(((i + 1) / (totalCount + 1)) * dim)));
    const done = Boolean(infMap[i]);
    const rawDate = typeof infAtMap[i] === 'string' ? infAtMap[i] : '';
    const actualDay =
      done && rawDate && rawDate.slice(0, 7) === mk
        ? Math.min(dim, Math.max(1, Number(rawDate.slice(8, 10)) || targetDay))
        : done
          ? todayDay ?? targetDay
          : null;
    const plotDay = actualDay ?? targetDay;
    return {
      idx: i,
      name: cleanName,
      shortName: shortName.charAt(0).toUpperCase() + shortName.slice(1),
      targetDay,
      actualDay,
      plotDay,
      done,
      progressPct: r.p,
      dateStr: rawDate,
    };
  });

  const completedNodes = nodes
    .filter((n) => n.done)
    .sort((a, b) => (a.actualDay ?? a.targetDay) - (b.actualDay ?? b.targetDay));

  const completedCount = completedNodes.length;
  const completionPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const byDay = new Map<number, number>();
  for (const n of completedNodes) {
    const d = n.actualDay ?? n.targetDay;
    byDay.set(d, (byDay.get(d) || 0) + 1);
  }

  const steps: MilestoneStepPoint[] = [{ day: 1, completed: 0, pct: 0 }];
  let accCount = 0;
  const sortedDays = [...byDay.keys()].sort((a, b) => a - b);
  for (const d of sortedDays) {
    accCount += byDay.get(d) || 0;
    const pct = totalCount ? Math.round((accCount / totalCount) * 100) : 0;
    if (d === 1) {
      steps[0] = { day: 1, completed: accCount, pct };
    } else {
      steps.push({ day: d, completed: accCount, pct });
    }
  }
  const endDay = todayDay ? Math.max(todayDay, sortedDays[sortedDays.length - 1] || 1) : dim;
  const lastStep = steps[steps.length - 1];
  if (lastStep.day < endDay) {
    steps.push({ day: endDay, completed: lastStep.completed, pct: lastStep.pct });
  }

  return {
    mk,
    daysInMonth: dim,
    todayDay,
    completedCount,
    totalCount,
    completionPct,
    nodes,
    steps,
  };
}

export interface DailyLogEntry {
  t: number;
  s: string;
}

export interface DailyRecord {
  lg?: DailyLogEntry[];
  edits?: number;
  updatedAt?: number;
}

export function recordDailyChange(
  dayRecord: DailyRecord,
  text: string,
  timestamp: number,
  once = false
): DailyRecord {
  const list = dayRecord.lg || (dayRecord.lg = []);
  const cleanText = stripEmoji(text);
  if (cleanText && !(once && list.some((x) => x.s === cleanText))) {
    list.push({ t: timestamp, s: cleanText });
    if (list.length > 300) list.shift();
  }
  dayRecord.edits = (dayRecord.edits || 0) + 1;
  dayRecord.updatedAt = timestamp;
  return dayRecord;
}

export interface XlsxSheetInput {
  name: string;
  headers: string[];
  rows: Array<Array<string | number | boolean | null | undefined>>;
}

export function sanitizeSheetName(raw: string, usedLower: Set<string>): string {
  const cleaned = stripEmoji(raw || 'Hoja')
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/^'+|'+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim() || 'Hoja';
  let base = cleaned.slice(0, 31).trim() || 'Hoja';
  let candidate = base;
  let suffix = 2;
  while (usedLower.has(candidate.toLowerCase())) {
    const tag = `_${suffix++}`;
    candidate = `${base.slice(0, Math.max(1, 31 - tag.length)).trim()}${tag}`;
  }
  usedLower.add(candidate.toLowerCase());
  return candidate;
}

export function xmlEscape(value: unknown): string {
  return String(value ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function colLetter(zeroBasedIndex: number): string {
  let n = zeroBasedIndex + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildWorksheetXml(sheet: XlsxSheetInput): string {
  const allRows: Array<Array<string | number | boolean | null | undefined>> = [
    sheet.headers,
    ...sheet.rows,
  ];
  const colWidths = sheet.headers.map((h) => Math.min(48, Math.max(12, String(h).length + 4)));
  for (const row of sheet.rows.slice(0, 200)) {
    for (let c = 0; c < sheet.headers.length; c++) {
      const len = String(row[c] ?? '').length + 3;
      if (len > colWidths[c]) colWidths[c] = Math.min(48, len);
    }
  }
  const colsXml = `<cols>${colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('')}</cols>`;

  const rowsXml = allRows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const isHeader = rIdx === 0;
      const cells = row
        .map((val, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          const styleAttr = isHeader ? ' s="1"' : '';
          if (typeof val === 'number' && Number.isFinite(val)) {
            return `<c r="${ref}"${styleAttr}><v>${val}</v></c>`;
          }
          if (typeof val === 'boolean') {
            return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${val ? 'Sí' : 'No'}</t></is></c>`;
          }
          const str = xmlEscape(val ?? '');
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${str}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}"${isHeader ? ' ht="22" customHeight="1"' : ''}>${cells}</row>`;
    })
    .join('');

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${colsXml}<sheetData>${rowsXml}</sheetData></worksheet>`;
}

export function buildXlsxBytes(sheetsInput: XlsxSheetInput[]): Uint8Array {
  const enc = new TextEncoder();
  const usedNames = new Set<string>();
  const sheets = (sheetsInput.length ? sheetsInput : [{ name: 'Datos', headers: ['Sin datos'], rows: [] }]).map(
    (s) => ({ ...s, safeName: sanitizeSheetName(s.name, usedNames) })
  );

  const files: Array<{ name: string; data: Uint8Array }> = [];
  const pushText = (name: string, text: string) => files.push({ name, data: enc.encode(text) });

  const sheetOverrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  pushText(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheetOverrides}</Types>`
  );

  pushText(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`
  );

  const wbSheetsXml = sheets
    .map((s, i) => `<sheet name="${xmlEscape(s.safeName)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('');

  pushText(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${wbSheetsXml}</sheets></workbook>`
  );

  const wbRelsXml = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('');

  pushText(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${wbRelsXml}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`
  );

  pushText(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B234A"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>`
  );

  sheets.forEach((s, i) => {
    pushText(`xl/worksheets/sheet${i + 1}.xml`, buildWorksheetXml(s));
  });

  /* Pack ZIP archive (Store method, IEEE CRC32) */
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = enc.encode(file.name);
    const crc = crc32(file.data);
    const size = file.data.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, file.data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + size;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}


