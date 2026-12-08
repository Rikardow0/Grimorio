import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomTrainingCycle,
  isLibraryItemCompleted,
  filterVisibleLibraryItems,
} from './training-builder';

test('buildCustomTrainingCycle creates a clean blank plan from scratch respecting active days and slots', () => {
  const cy = buildCustomTrainingCycle(
    {
      name: 'Mi Rutina Personal',
      subtitle: 'Fuerza y salud en casa',
      preset: 'blank',
      startDate: '2026-12-10',
      weeks: 8,
      activeDays: [1, 3, 5],
      useMorning: true,
      useNight: false,
      useSleep: true,
      weightKg: 72,
      heightM: 1.76,
      targetKg: 75,
      dailyKcal: 2500,
    },
    'test1'
  );

  assert.equal(cy.name, 'Mi Rutina Personal');
  assert.equal(cy.weeks, 8);
  assert.equal(cy.customBuilt, true);
  assert.equal(cy.protocols.length, 2);
  assert.equal(cy.protocols[0].items.length, 0);
  assert.equal(cy.protocols[1].items.length, 0);
  assert.equal(cy.weekPlan.length, 7);

  const mon = cy.weekPlan.find((d) => d.d === 1)!;
  const tue = cy.weekPlan.find((d) => d.d === 2)!;
  assert.equal(mon.rest, false);
  assert.deepEqual(mon.mProts, ['p_morning']);
  assert.deepEqual(mon.nProts, []);
  assert.deepEqual(mon.sProts, ['p_close']);

  assert.equal(tue.rest, true);
  assert.deepEqual(tue.mProts, []);
  assert.equal(tue.nutType, 'descanso');
});

test('buildCustomTrainingCycle populates starter presets with valid motion SVG paths and zero private markers', () => {
  for (const preset of ['strength', 'calisthenics', 'endurance', 'mobility'] as const) {
    const cy = buildCustomTrainingCycle(
      {
        name: `Plan ${preset}`,
        preset,
        startDate: '2026-12-08',
        weeks: 6,
        activeDays: [1, 2, 4, 5],
        useMorning: true,
        useNight: true,
        useSleep: true,
      },
      preset
    );
    assert.ok(cy.protocols.length === 3);
    for (const pr of cy.protocols) {
      assert.ok(pr.items.length >= 1);
      for (const it of pr.items) {
        assert.ok(it.media && it.media.startsWith('./assets/motion/'), `Expected motion SVG on ${it.n}`);
      }
    }
    const serialized = JSON.stringify(cy);
    assert.ok(!serialized.includes('7 Campanas'));
    assert.ok(!serialized.includes('Baby Freeze'));
    assert.ok(!serialized.includes('61.25'));
  }
});

test('filterVisibleLibraryItems hides completed items cleanly and tracks hidden count', () => {
  assert.equal(isLibraryItemCompleted('Completado'), true);
  assert.equal(isLibraryItemCompleted('Terminado'), true);
  assert.equal(isLibraryItemCompleted('Leyendo'), false);
  assert.equal(isLibraryItemCompleted('Por Empezar'), false);

  const items = [
    { id: '1', x: { s: 'Completado' } },
    { id: '2', x: { s: 'Leyendo' } },
    { id: '3', x: { s: 'Por Empezar' } },
    { id: '4', x: { s: 'Completado' } },
  ];

  const all = filterVisibleLibraryItems(items, false);
  assert.equal(all.visible.length, 4);
  assert.equal(all.hiddenCount, 0);

  const filtered = filterVisibleLibraryItems(items, true);
  assert.equal(filtered.visible.length, 2);
  assert.equal(filtered.hiddenCount, 2);
  assert.deepEqual(
    filtered.visible.map((x) => x.id),
    ['2', '3']
  );
});
