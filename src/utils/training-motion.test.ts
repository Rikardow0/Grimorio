import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MOTION_CATALOG,
  suggestMotionForExercise,
  resolveMediaSrc,
  hydrateCycleMotionVisuals,
} from './training-motion';

const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

test('every catalog entry points to an existing animated SVG file in public/assets/motion', () => {
  assert.ok(MOTION_CATALOG.length >= 20);
  for (const entry of MOTION_CATALOG) {
    assert.ok(entry.file.startsWith('./assets/motion/'));
    const diskPath = path.join(PUBLIC_ROOT, entry.file.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing motion SVG on disk: ${diskPath}`);
    const content = fs.readFileSync(diskPath, 'utf8');
    assert.ok(content.includes('<svg'), `Invalid SVG root in ${entry.file}`);
    assert.ok(content.includes('@keyframes'), `Missing CSS animation keyframes in ${entry.file}`);
  }
});

test('suggestMotionForExercise accurately classifies diverse exercises from both base and specialized routines', () => {
  const cases: Array<[string, string, string]> = [
    ['Muñecas en cuatro apoyos', 'Calentamiento tren superior', './assets/motion/wrist-mobility.svg'],
    ['Codos y bíceps', 'Calentamiento', './assets/motion/elbow-lean.svg'],
    ['Hombros y escápulas', 'Calentamiento', './assets/motion/shoulder-scapula.svg'],
    ['Activación central', 'Calentamiento', './assets/motion/hollow-core.svg'],
    ['Tobillos y rodillas', 'Piernas', './assets/motion/ankle-knee.svg'],
    ['Cadera y aductores', 'Piernas', './assets/motion/hip-mobility.svg'],
    ['Activación posterior y core', 'Piernas', './assets/motion/glute-bridge.svg'],
    ['Pulso y temperatura', 'Activación nocturna', './assets/motion/plyo-pogo.svg'],
    ['Movilidad balística controlada', 'Activación nocturna', './assets/motion/hip-mobility.svg'],
    ['Activación reactiva', 'Activación nocturna', './assets/motion/plyo-pogo.svg'],
    ['Pike Push-ups elevados en silla', 'Hipertrofia', './assets/motion/pike-pushup.svg'],
    ['Remos invertidos (mesa o sábana)', 'Hipertrofia', './assets/motion/inverted-row.svg'],
    ['Flexiones Pseudo Planche con silla', 'Hipertrofia', './assets/motion/planche-pushup.svg'],
    ['Fondos lentos en silla + Compresión Straddle', 'Hipertrofia', './assets/motion/chair-dips.svg'],
    ['Planche Lean isométrico', 'Hipertrofia', './assets/motion/elbow-lean.svg'],
    ['Equilibrio invertido en pared', 'Handstand', './assets/motion/wall-handstand.svg'],
    ['Freeze isométrico lateral', 'Freezes', './assets/motion/arm-balance.svg'],
    ['Barrido frontal a Straddle', 'Técnica', './assets/motion/dynamic-sweep.svg'],
    ['Mortal normal y Flip Flaps', 'Acrobacia', './assets/motion/acro-tuck.svg'],
    ['Mortal atrás estático', 'Acrobacia', './assets/motion/acro-backflip.svg'],
    ['Front flip corriendo', 'Acrobacia', './assets/motion/acro-frontflip.svg'],
    ['Sideflip lateral', 'Acrobacia', './assets/motion/acro-sideflip.svg'],
    ['Mortal normal (4 ejes) + 5 x 1 Flip Flap', 'Acrobacia', './assets/motion/acro-triple-combo.svg'],
    ['Dragon Flag Negativas', 'Core', './assets/motion/v-up-core.svg'],
    ['V-Ups explosivos', 'Core', './assets/motion/v-up-core.svg'],
    ['Limpiaparabrisas en piso', 'Core', './assets/motion/side-wipers.svg'],
    ['Hollow Body Rocks', 'Core', './assets/motion/hollow-core.svg'],
    ['Sentadilla Búlgara con empeine', 'Piernas', './assets/motion/lower-squat.svg'],
    ['Puente de glúteo a una pierna', 'Piernas', './assets/motion/glute-bridge.svg'],
    ['Elevación de talones unilateral', 'Piernas', './assets/motion/calf-raise.svg'],
    ['Pancake PNF + Middle Split', 'Flexibilidad', './assets/motion/split-flex.svg'],
    ['Ciclismo de resistencia', 'Cardio', './assets/motion/cycling-cardio.svg'],
    ['Movilidad articular', 'Calentamiento', './assets/motion/split-flex.svg'],
    ['Ejercicio principal 1', 'Bloque principal A', './assets/motion/planche-pushup.svg'],
  ];

  for (const [title, protTitle, expected] of cases) {
    assert.equal(
      suggestMotionForExercise(title, protTitle),
      expected,
      `Mismatch for "${title}"`
    );
  }
});

test('hydrateCycleMotionVisuals fills missing media, keeps custom visuals, and respects mediaDisabled', () => {
  const cycle = {
    protocols: [
      {
        id: 'p1',
        title: 'Calentamiento',
        cat: 'Calentamiento',
        items: [
          { id: 'i1', n: 'Muñecas en cuatro apoyos', rx: '90 s', rest: '—', cue: 'Balanceos' },
          { id: 'i2', n: 'Custom GIF', rx: '3 x 10', media: 'https://cdn.example.com/move.gif' },
          { id: 'i3', n: 'Sin visual por elección', rx: '60 s', media: '', mediaDisabled: true },
        ],
      },
    ],
  };

  const first = hydrateCycleMotionVisuals(cycle);
  assert.equal(first.changed, 1);
  assert.equal(cycle.protocols[0].items[0].media, './assets/motion/wrist-mobility.svg');
  assert.equal(cycle.protocols[0].items[1].media, 'https://cdn.example.com/move.gif');
  assert.equal(cycle.protocols[0].items[2].media, '');

  const second = hydrateCycleMotionVisuals(cycle);
  assert.equal(second.changed, 0);
});

test('resolveMediaSrc resolves local-img refs, embedded inline SVGs, and blocks unsafe schemes', () => {
  const imgs = { gif1: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' };
  const embedded = { 'pike-pushup': 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' };
  assert.equal(resolveMediaSrc('local-img:gif1', imgs, embedded), imgs.gif1);
  assert.equal(resolveMediaSrc('./assets/motion/pike-pushup.svg', imgs, embedded), embedded['pike-pushup']);
  assert.equal(resolveMediaSrc('/assets/motion/pike-pushup.svg', imgs, embedded), embedded['pike-pushup']);
  assert.equal(resolveMediaSrc('public/assets/motion/pike-pushup.svg', imgs, embedded), embedded['pike-pushup']);
  assert.equal(resolveMediaSrc('motion:pike-pushup', imgs, embedded), embedded['pike-pushup']);
  assert.equal(resolveMediaSrc('https://example.com/demo.gif', imgs, embedded), 'https://example.com/demo.gif');
  assert.equal(resolveMediaSrc('javascript:alert(1)', imgs, embedded), '');
  assert.equal(resolveMediaSrc('vbscript:msgbox(1)', imgs, embedded), '');
});

test('built index.html and public/grimorio-refactored.html embed all motion SVGs inline for GitHub Pages', () => {
  const targets = [
    path.resolve(process.cwd(), 'index.html'),
    path.resolve(process.cwd(), 'public/grimorio-refactored.html'),
  ];
  for (const filePath of targets) {
    const html = fs.readFileSync(filePath, 'utf8');
    assert.ok(html.includes('const TRN_EMBEDDED_MOTION='), `Missing TRN_EMBEDDED_MOTION in ${filePath}`);
    for (const entry of MOTION_CATALOG) {
      assert.ok(
        html.includes(`"${entry.id}":"data:image/svg+xml;base64,`),
        `Missing embedded SVG for ${entry.id} in ${filePath}`
      );
    }
  }
});
