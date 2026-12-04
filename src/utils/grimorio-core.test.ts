import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  stripEmoji,
  hasEmoji,
  sanitizeDeep,
  statusTone,
  hrsOf,
  syl,
  rima,
  cget,
  isFormulaCol,
  formulaToExpr,
  evalCustomFormula,
  calcDailyProgress,
  daysInMonth,
  buildMilestoneTimeline,
  recordDailyChange,
  sanitizeSheetName,
  xmlEscape,
  colLetter,
  buildXlsxBytes,
  type DailyRecord,
  type TableDef,
} from './grimorio-core';

test('stripEmoji removes all pictographs and normalizes signal markers cleanly', () => {
  assert.equal(stripEmoji('🟡 Leyendo'), 'Leyendo');
  assert.equal(stripEmoji('🧠 Psicología'), 'Psicología');
  assert.equal(stripEmoji('🦠 Virus sin curar (Pendiente)'), 'Virus sin curar (Pendiente)');
  assert.equal(stripEmoji('▂▄▆█ (4 - Crítico)'), 'N4 · Crítico');
  assert.equal(stripEmoji('★★★★ (A - Primaria/Verificada)'), 'Nivel A · Primaria/Verificada');
  assert.equal(stripEmoji('▪▪▪▫ (3 - Sólida)'), '3/4 · Sólida');
  assert.equal(hasEmoji(stripEmoji('🔥 Forja personal 🌙 📊')), false);
});

test('statusTone classifies sanitized Spanish statuses accurately', () => {
  assert.equal(statusTone('🟢 Completado'), 'done');
  assert.equal(statusTone('Leyendo'), 'active');
  assert.equal(statusTone('🟡 Activa (Panel)'), 'active');
  assert.equal(statusTone('🛠️ Ajustar'), 'warn');
  assert.equal(statusTone('🔴 Pausado'), 'danger');
  assert.equal(statusTone('Por Empezar'), 'idle');
});

test('hrsOf calculates sleep duration across midnight correctly', () => {
  assert.equal(hrsOf({ bed: '23:00', wake: '06:30' }), 7.5);
  assert.equal(hrsOf({ bed: '00:30', wake: '07:00' }), 6.5);
  assert.equal(hrsOf({ bed: '', wake: '07:00' }), 0);
});

test('syl and rima analyze Spanish verses deterministically', () => {
  assert.equal(syl('grimorio'), 3);
  assert.equal(syl('poesía'), 4);
  assert.equal(rima('corazón'), 'ao');
  assert.equal(rima('camino'), 'io');
});

test('cget evaluates legacy formula columns and custom live formula expressions safely', () => {
  const table: TableDef = {
    n: 'Cursos',
    h: 'curso',
    cols: [
      { k: 'duracion_h', l: 'Duración', t: 'n' },
      { k: 'hechas_h', l: 'Hechas', t: 'n' },
      { k: 'restantes_h', l: 'Restantes', t: 'n', f: ['sub', 'duracion_h', 'hechas_h'] },
      { k: 'avance', l: 'Avance', t: 'n', f: ['div', 'hechas_h', 'duracion_h', 100] },
      { k: 'ritmo', l: 'Ritmo x2', t: 'n', fx: 'ROUND(([hechas_h] / [duracion_h]) * 100, 1)' },
      { k: 'alerta', l: 'Meta', t: 'n', fx: 'IF([restantes_h] > 10, [restantes_h] * 2, [restantes_h])' },
      { k: 'ciclo_a', l: 'A', t: 'n', fx: '[ciclo_b] + 1' },
      { k: 'ciclo_b', l: 'B', t: 'n', fx: '[ciclo_a] + 1' },
    ],
    rows: [],
  };
  const row = { duracion_h: 20, hechas_h: 5 };
  assert.equal(isFormulaCol(table.cols[0]), false);
  assert.equal(isFormulaCol(table.cols[2]), true);
  assert.equal(isFormulaCol(table.cols[4]), true);
  assert.equal(formulaToExpr(table.cols[2]), '[duracion_h] - [hechas_h]');
  assert.equal(formulaToExpr(table.cols[3]), '([hechas_h] / [duracion_h]) * 100');
  assert.equal(cget(row, table.cols[2], table), 15);
  assert.equal(cget(row, table.cols[3], table), 25);
  assert.equal(cget(row, table.cols[4], table), 25);
  assert.equal(cget(row, table.cols[5], table), 30);
  // Cycle protection terminates cleanly instead of overflowing stack
  assert.equal(typeof cget(row, table.cols[6], table), 'number');
  // Division by zero and invalid syntax return empty string gracefully
  assert.equal(evalCustomFormula('[hechas_h] / 0', () => 5), '');
  assert.equal(evalCustomFormula('AVG([a], [b], [c])', (k) => ({ a: 10, b: 20, c: 30 }[k] || 0)), 20);
  assert.equal(evalCustomFormula('SUM([a], [b]) + MIN(5, 2) + MAX(3, 9)', (k) => ({ a: 4, b: 6 }[k] || 0)), 21);
  assert.equal(evalCustomFormula('CLAMP(150, 0, 100)', () => 0), 100);
  assert.equal(evalCustomFormula('invalid ??? syntax', () => 0), '');
});

test('calcDailyProgress computes completion percentage for active weekday routines and habits', () => {
  const habits = [{ id: 'h1' }, { id: 'h2' }];
  const routines = [
    { id: 'r1', d: [1, 2, 3] },
    { id: 'r2', d: [5] },
  ];
  const res = calcDailyProgress(
    habits,
    routines,
    { h: { h1: true, h2: false }, r: { r1: true } },
    1
  );
  assert.deepEqual(res, { done: 2, total: 3, pct: 67 });
});

test('sanitizeDeep removes all emojis from original SEED payloads while preserving record counts', () => {
  const rawHtml = fs.readFileSync(
    'public/assets/aistudio/Grimorio_m_stico_Recolector_de_datos_v1_Beta__1__db2de340.html',
    'utf8'
  );
  const seedMatch = rawHtml.match(/const SEED=(\{.*?\});\r?\n/);
  assert.ok(seedMatch, 'SEED payload must exist in source HTML');
  const seed = JSON.parse(seedMatch[1]);
  const clean = sanitizeDeep(seed);
  assert.equal(clean.libros.length, seed.libros.length);
  assert.equal(clean.gen.length, seed.gen.length);
  assert.equal(hasEmoji(JSON.stringify(clean)), false);
});

test('daysInMonth handles standard and leap months accurately', () => {
  assert.equal(daysInMonth('2026-12'), 31);
  assert.equal(daysInMonth('2026-02'), 28);
  assert.equal(daysInMonth('2024-02'), 29);
  assert.equal(daysInMonth('2026-04'), 30);
});

test('buildMilestoneTimeline plots completed reports on actual days and computes cumulative steps', () => {
  const reports = [
    { n: 'Informe de oportunidad', p: null },
    { n: 'Informe de IA', p: 50 },
    { n: 'Informe de criterio', p: null },
    { n: 'Informe de redes sociales', p: null },
  ];
  const tl = buildMilestoneTimeline(
    '2026-12',
    reports,
    { 0: true, 2: true },
    { 0: '2026-12-04', 2: '2026-12-10' },
    '2026-12-12'
  );
  assert.equal(tl.daysInMonth, 31);
  assert.equal(tl.todayDay, 12);
  assert.equal(tl.completedCount, 2);
  assert.equal(tl.completionPct, 50);
  assert.equal(tl.nodes[0].actualDay, 4);
  assert.equal(tl.nodes[0].shortName, 'Oportunidad');
  assert.equal(tl.nodes[1].done, false);
  assert.equal(tl.nodes[1].actualDay, null);
  assert.equal(tl.nodes[2].actualDay, 10);
  assert.deepEqual(tl.steps, [
    { day: 1, completed: 0, pct: 0 },
    { day: 4, completed: 1, pct: 25 },
    { day: 10, completed: 2, pct: 50 },
    { day: 12, completed: 2, pct: 50 },
  ]);
});

test('recordDailyChange tracks timestamped edits and deduplicates when once=true', () => {
  const day: DailyRecord = { lg: [] };
  recordDailyChange(day, 'Informe completado: Informe de IA', 1000, false);
  recordDailyChange(day, 'Panel: editó Criterios', 2000, true);
  recordDailyChange(day, 'Panel: editó Criterios', 3000, true);
  assert.equal(day.lg?.length, 2);
  assert.equal(day.edits, 3);
  assert.equal(day.updatedAt, 3000);
});

test('sanitizeSheetName enforces Excel 31-char limit, strips forbidden chars, and deduplicates', () => {
  const used = new Set<string>();
  const a = sanitizeSheetName('BD: Cursos / Ingeniería [2026]* Extra Largo', used);
  const b = sanitizeSheetName('BD: Cursos / Ingeniería [2026]* Extra Largo', used);
  assert.ok(a.length <= 31);
  assert.ok(b.length <= 31);
  assert.notEqual(a.toLowerCase(), b.toLowerCase());
  assert.equal(/[\\/?*[\]:]/.test(a), false);
  assert.equal(colLetter(0), 'A');
  assert.equal(colLetter(25), 'Z');
  assert.equal(colLetter(26), 'AA');
  assert.equal(xmlEscape('A & B <C>\x00'), 'A &amp; B &lt;C&gt;');
});

test('buildXlsxBytes emits a valid ZIP OOXML workbook with all required XML parts', () => {
  const bytes = buildXlsxBytes([
    {
      name: 'Resumen_General',
      headers: ['Métrica', 'Valor', 'Activo'],
      rows: [['Informes completados', 3, true]],
    },
    {
      name: 'Biblioteca',
      headers: ['Título', 'Avance'],
      rows: [['Libro <1> & Notas', 120]],
    },
  ]);
  // ZIP local file header signature PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  // ZIP EOCD signature PK\x05\x06 at end
  const eocdOffset = bytes.length - 22;
  assert.equal(bytes[eocdOffset], 0x50);
  assert.equal(bytes[eocdOffset + 1], 0x4b);
  assert.equal(bytes[eocdOffset + 2], 0x05);
  assert.equal(bytes[eocdOffset + 3], 0x06);
  // Total entries = 5 metadata files + 2 worksheets = 7
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(view.getUint16(eocdOffset + 8, true), 7);
  const text = new TextDecoder().decode(bytes);
  assert.ok(text.includes('[Content_Types].xml'));
  assert.ok(text.includes('xl/workbook.xml'));
  assert.ok(text.includes('xl/worksheets/sheet1.xml'));
  assert.ok(text.includes('xl/worksheets/sheet2.xml'));
  assert.ok(text.includes('Libro &lt;1&gt; &amp; Notas'));
});


