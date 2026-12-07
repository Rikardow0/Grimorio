import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  cleanCellText,
  extractWorkbookFromBuffer,
  normalizeAiImportPlan,
  parseDelimitedTextToWorkbook,
  slugifyKey,
} from './ai-import.ts';
import { createBaseSeedsPayload } from './base-config.ts';
import { buildXlsxBytes } from './grimorio-core.ts';

describe('AI Excel Import utilities', () => {
  it('extracts multi-sheet headers and rows from a real .xlsx buffer without third-party SheetJS', () => {
    const xlsxBytes = buildXlsxBytes([
      {
        name: 'Lecturas',
        headers: ['Título', 'Autor', 'Páginas', 'Estado'],
        rows: [
          ['Hábitos Atómicos', 'James Clear', 320, 'Leyendo'],
          ['El Arte de Pensar', 'Rolf Dobelli', 280, 'Por Empezar'],
        ],
      },
      {
        name: 'Proyectos',
        headers: ['Proyecto', 'Prioridad', 'Avance'],
        rows: [['Lanzamiento Q2', 'Alta', 45]],
      },
    ]);

    const wb = extractWorkbookFromBuffer(Buffer.from(xlsxBytes), 'plan.xlsx');
    assert.equal(wb.fileName, 'plan.xlsx');
    assert.equal(wb.sheets.length, 2);
    assert.equal(wb.sheets[0].name, 'Lecturas');
    assert.deepEqual(wb.sheets[0].headers, ['Título', 'Autor', 'Páginas', 'Estado']);
    assert.equal(wb.sheets[0].rows.length, 2);
    assert.equal(wb.sheets[0].rows[0][0], 'Hábitos Atómicos');
    assert.equal(wb.sheets[0].rows[0][2], '320');
    assert.equal(wb.sheets[1].name, 'Proyectos');
    assert.equal(wb.totalRows, 3);
  });

  it('parses pasted CSV (with RFC-4180 quotes) and TSV tables accurately', () => {
    const csv = [
      'Título,Autor,Notas,Páginas',
      '"Pensar rápido, pensar despacio",Daniel Kahneman,"Clásico de sesgos, edición completa",660',
      'Trabajo Profundo,Cal Newport,Enfoque y concentración,304',
    ].join('\n');

    const wbCsv = parseDelimitedTextToWorkbook(csv);
    assert.equal(wbCsv.sheets.length, 1);
    assert.equal(wbCsv.sheets[0].rows.length, 2);
    assert.equal(wbCsv.sheets[0].rows[0][0], 'Pensar rápido, pensar despacio');
    assert.equal(wbCsv.sheets[0].rows[0][2], 'Clásico de sesgos, edición completa');

    const tsv = 'Día\tMañana\tNoche\nLunes\tFuerza tren superior\tMovilidad 10 min\nMartes\tCardio 30 min\tDescanso';
    const wbTsv = parseDelimitedTextToWorkbook(tsv);
    assert.equal(wbTsv.sheets[0].headers.length, 3);
    assert.equal(wbTsv.sheets[0].rows.length, 2);
    assert.equal(wbTsv.sheets[0].rows[1][1], 'Cardio 30 min');
  });

  it('guards slugifyKey against prototype pollution and strips accents', () => {
    assert.equal(slugifyKey('__proto__'), 'campo');
    assert.equal(slugifyKey('constructor'), 'campo');
    assert.equal(slugifyKey('prototype'), 'campo');
    assert.equal(slugifyKey('Progreso (%) — Año 2026'), 'progreso_ano_2026');
  });

  it('normalizes structured AI output across all modules and strips emojis', () => {
    const raw = {
      summary: 'Importados 2 libros 📚 y 1 tabla de proyectos 🚀',
      biblioteca: [
        {
          category: 'libros',
          title: 'Deep Work 🔥',
          author: 'Cal Newport',
          status: 'Leyendo',
          total: 304,
          done: 120,
          notes: 'Mejorar foco profundo',
        },
        {
          category: 'unknown_cat',
          title: 'Sin categoría válida',
          total: -10,
          done: 5,
        },
      ],
      tables: [
        {
          targetKey: 'proyectos_2026',
          name: 'Proyectos 2026',
          group: 'Estrategia',
          columns: [
            { key: 'proyecto', label: 'Proyecto', type: 't' },
            { key: 'avance', label: 'Avance', type: 'p' },
            { key: 'estado', label: 'Estado', type: 's', options: ['Activo', 'Completado'] },
          ],
          rows: [
            {
              cells: [
                { key: 'proyecto', value: 'Web corporativa' },
                { key: 'avance', value: '75' },
                { key: 'estado', value: 'Activo' },
              ],
            },
          ],
        },
      ],
      habits: [{ name: 'Caminar 20 min 🚶' }, { name: 'Caminar 20 min' }],
      counters: [{ name: 'Vasos de agua' }],
      routines: [{ name: 'Lectura nocturna', time: '21:30', days: [1, 2, 3, 4, 5], durationMin: 25 }],
      training: {
        cycleName: 'Plan Base Fuerza 💪',
        goals: [
          {
            title: 'Dominadas estrictas',
            cat: 'Fuerza',
            base: 3,
            cur: 5,
            target: 12,
            unit: 'rep',
            dir: 'up',
            status: 'En curso',
          },
        ],
        protocols: [
          {
            cat: 'Fuerza',
            title: 'Tren superior A',
            meta: '30 min',
            zones: 'Pecho y espalda',
            items: [{ n: 'Flexiones', rx: '4 × 12', rest: '60 s', cue: 'Controlado' }],
          },
        ],
        weekPlan: [{ d: 1, morning: 'Fuerza A', night: 'Movilidad', sleep: 'Estiramiento', nutType: 'unica', rest: false }],
      },
    };

    const plan = normalizeAiImportPlan(raw);
    assert.equal(plan.summary, 'Importados 2 libros y 1 tabla de proyectos');
    assert.equal(plan.biblioteca.length, 2);
    assert.equal(plan.biblioteca[0].title, 'Deep Work');
    assert.equal(plan.biblioteca[1].category, 'libros');
    assert.equal(plan.biblioteca[1].total, 0);

    assert.equal(plan.tables.length, 1);
    assert.equal(plan.tables[0].rows.length, 1);
    assert.equal(plan.tables[0].rows[0].avance, 75);
    assert.equal(plan.tables[0].columns[2].key, 'estado');

    assert.deepEqual(plan.habits, [{ name: 'Caminar 20 min' }]);
    assert.equal(plan.routines[0].time, '21:30');
    assert.equal(plan.routines[0].durationMin, 25);
    assert.equal(plan.training?.cycleName, 'Plan Base Fuerza');
    assert.equal(plan.training?.goals[0].target, 12);
    assert.equal(plan.training?.protocols[0].items.length, 1);
    assert.equal(plan.training?.weekPlan[0].d, 1);
    assert.equal(cleanCellText('Hola 🌟 mundo'), 'Hola mundo');
  });
});

describe('Base Configuration privacy isolation', () => {
  it('ships an empty personal library and zero personal rows in base seeds', () => {
    const seeds = createBaseSeedsPayload();
    assert.deepEqual(seeds.SEED.libros, []);
    assert.deepEqual(seeds.SEED4.med, { series: [], mangas: [] });
    assert.deepEqual(seeds.SEED5.med, { audiolibros: [], anime: [] });
    for (const tbl of Object.values(seeds.SEED2.tb)) {
      assert.equal(tbl.rows.length, 0, `Base table ${tbl.n} must start empty`);
    }
    assert.ok(seeds.SEED2.ord.length >= 3, 'Base config should include starter table structures');
    assert.ok(seeds.SEED.gen.length >= 3, 'Base config should include neutral starter genres');
    assert.ok(typeof seeds.SEED.gen[0].n === 'string', 'Genres must have { n, k, e } shape');
    assert.ok(Array.isArray(seeds.SEED.mes.fechas), 'mes.fechas must be an array');
  });

  it('built public HTML bundles contain zero personal routine or private library markers', () => {
    const indexPath = path.join(process.cwd(), 'index.html');
    const standalonePath = path.join(process.cwd(), 'public/grimorio-refactored.html');
    assert.ok(fs.existsSync(indexPath), 'index.html must exist');
    assert.ok(fs.existsSync(standalonePath), 'public/grimorio-refactored.html must exist');

    const forbidden = [
      '7 Campanas',
      'Ruta de cicla',
      'Paradismo de manos',
      'Parada de manos',
      'Baby Freeze',
      'Chair Freeze',
      'Corta plumas',
      'Cabeza a manos',
      'cronopost',
      '61.25',
      '76.56',
    ];
    for (const file of [indexPath, standalonePath]) {
      const content = fs.readFileSync(file, 'utf8');
      for (const marker of forbidden) {
        assert.equal(
          content.includes(marker),
          false,
          `Private marker "${marker}" must not appear in ${path.basename(file)}`
        );
      }
    }
  });
});
