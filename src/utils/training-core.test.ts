import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcBmi,
  calcCycleWeek,
  legsPhaseForWeek,
  handstandPhaseForWeek,
  acroPhaseForWeek,
  calcGoalProgress,
  flexProtocolForDay,
} from './training-core';

test('calcBmi matches PDF anthropometric baseline and annual target', () => {
  assert.equal(calcBmi(61.25, 1.75), 20.0);
  assert.equal(calcBmi(66.5, 1.75), 21.7);
  assert.equal(calcBmi(71.5, 1.75), 23.3);
  assert.equal(calcBmi(76.56, 1.75), 25.0);
  assert.equal(calcBmi(0, 1.75), 0);
});

test('calcCycleWeek computes active week cleanly and clamps to cycle bounds', () => {
  assert.equal(calcCycleWeek('2026-12-03', '2026-12-03', 12), 1);
  assert.equal(calcCycleWeek('2026-12-03', '2026-12-05', 12), 1);
  assert.equal(calcCycleWeek('2026-12-03', '2026-12-10', 12), 2);
  assert.equal(calcCycleWeek('2026-12-03', '2027-01-01', 12), 5);
  assert.equal(calcCycleWeek('2026-12-03', '2027-02-24', 12), 12);
  assert.equal(calcCycleWeek('2026-12-03', '2027-06-01', 12), 12);
  assert.equal(calcCycleWeek('2026-12-03', '2026-11-20', 12), 1);
});

test('phase rotations map 12 weeks accurately across legs, handstand, and acrobatics', () => {
  assert.equal(legsPhaseForWeek(1).code, 'A');
  assert.equal(legsPhaseForWeek(5).code, 'A');
  assert.equal(legsPhaseForWeek(9).code, 'A');
  assert.equal(legsPhaseForWeek(2).code, 'B');
  assert.equal(legsPhaseForWeek(7).code, 'C');
  assert.equal(legsPhaseForWeek(12).code, 'D');

  assert.equal(handstandPhaseForWeek(1).idx, 0);
  assert.equal(handstandPhaseForWeek(4).idx, 0);
  assert.equal(handstandPhaseForWeek(5).idx, 1);
  assert.equal(handstandPhaseForWeek(8).idx, 1);
  assert.equal(handstandPhaseForWeek(9).idx, 2);
  assert.equal(handstandPhaseForWeek(12).idx, 2);

  assert.equal(acroPhaseForWeek(2).idx, 0);
  assert.equal(acroPhaseForWeek(3).idx, 1);
  assert.equal(acroPhaseForWeek(7).idx, 2);
  assert.equal(acroPhaseForWeek(11).idx, 3);
});

test('calcGoalProgress handles ascending, descending, and achieved goals', () => {
  assert.equal(
    calcGoalProgress({ dir: 'up', base: 2, cur: 4.5, target: 7, status: 'En curso' }),
    50
  );
  assert.equal(
    calcGoalProgress({ dir: 'down', base: 24, cur: 12, target: 0, status: 'En curso' }),
    50
  );
  assert.equal(
    calcGoalProgress({ dir: 'down', base: 24, cur: 0, target: 0, status: 'En curso' }),
    100
  );
  assert.equal(
    calcGoalProgress({ dir: 'up', base: 61.25, cur: 61.25, target: 76.56, status: 'Logrado' }),
    100
  );
});

test('flexProtocolForDay alternates lateral (L,X,V,D) and frontal (M,J,S)', () => {
  assert.equal(flexProtocolForDay(1), 'lateral');
  assert.equal(flexProtocolForDay(3), 'lateral');
  assert.equal(flexProtocolForDay(5), 'lateral');
  assert.equal(flexProtocolForDay(0), 'lateral');
  assert.equal(flexProtocolForDay(2), 'frontal');
  assert.equal(flexProtocolForDay(4), 'frontal');
  assert.equal(flexProtocolForDay(6), 'frontal');
});
