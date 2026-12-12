import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultNotifConfig,
  normalizeNotifConfig,
  isInQuietHours,
  evaluateDueNotifications,
  getUpcomingNotifications,
  type NotifContext,
} from './notifications.ts';

function makeDateAt(hh: number, mm: number): Date {
  return new Date(2026, 4, 11, hh, mm, 0); // Monday
}

function baseCtx(overrides: Partial<NotifContext> = {}): NotifContext {
  return {
    todayKey: '2026-05-11',
    weekday: 1,
    routines: [
      { id: 'r1', n: 'Lectura matutina', t: '08:00', d: [1, 2, 3, 4, 5] },
      { id: 'r2', n: 'Cierre semanal', t: '18:00', d: [0] },
    ],
    doneRoutineIds: {},
    training: {
      isRestDay: false,
      hasMorning: true,
      hasNight: true,
      morningTitle: 'Fuerza Superior',
      nightTitle: 'Movilidad',
      morningDone: false,
      nightDone: false,
    },
    pendingHabitsCount: 3,
    hasBedTime: false,
    ...overrides,
  };
}

test('isInQuietHours handles overnight and daytime windows', () => {
  // Overnight 23:00 -> 06:00
  assert.equal(isInQuietHours(23 * 60 + 30, '23:00', '06:00'), true);
  assert.equal(isInQuietHours(2 * 60 + 15, '23:00', '06:00'), true);
  assert.equal(isInQuietHours(6 * 60, '23:00', '06:00'), false);
  assert.equal(isInQuietHours(14 * 60, '23:00', '06:00'), false);

  // Daytime 13:00 -> 15:00
  assert.equal(isInQuietHours(13 * 60 + 30, '13:00', '15:00'), true);
  assert.equal(isInQuietHours(12 * 60 + 59, '13:00', '15:00'), false);
  assert.equal(isInQuietHours(15 * 60, '13:00', '15:00'), false);
});

test('routine triggers with leadMinutes, skips completed routines and inactive weekdays', () => {
  const cfg = createDefaultNotifConfig();
  cfg.leadMinutes = 10;

  // 07:50 should trigger 08:00 routine (10 min lead)
  const due = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(7, 50), {});
  assert.equal(due.length, 1);
  assert.equal(due[0].channel, 'rutinas');
  assert.match(due[0].title, /Lectura matutina/);

  // Deduplication: once in firedKeys, must not fire again
  const dueAgain = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(7, 51), {
    [due[0].key]: true,
  });
  assert.equal(dueAgain.length, 0);

  // Completed routine must not fire
  const dueDone = evaluateDueNotifications(
    cfg,
    baseCtx({ doneRoutineIds: { r1: true } }),
    makeDateAt(7, 50),
    {}
  );
  assert.equal(dueDone.length, 0);

  // Sunday-only routine must not fire on Monday
  const dueInactive = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(17, 50), {});
  assert.equal(dueInactive.length, 0);
});

test('training notifications skip rest days and completed blocks', () => {
  const cfg = createDefaultNotifConfig();
  cfg.leadMinutes = 0;
  cfg.trainMorning = '06:30';
  cfg.trainNight = '20:00';

  const am = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(6, 30), {});
  assert.equal(am.length, 1);
  assert.equal(am[0].channel, 'entrenamiento');

  const amRest = evaluateDueNotifications(
    cfg,
    baseCtx({ training: { isRestDay: true, hasMorning: true, hasNight: true } }),
    makeDateAt(6, 30),
    {}
  );
  assert.equal(amRest.length, 0);

  const pmDone = evaluateDueNotifications(
    cfg,
    baseCtx({
      training: {
        isRestDay: false,
        hasMorning: true,
        hasNight: true,
        morningDone: true,
        nightDone: true,
      },
    }),
    makeDateAt(20, 0),
    {}
  );
  assert.equal(pmDone.length, 0);
});

test('habits and bedtime alerts skip when already completed and obey quiet hours', () => {
  const cfg = createDefaultNotifConfig();
  cfg.habitsTime = '19:00';
  cfg.sleepTime = '22:30';

  const habDue = evaluateDueNotifications(cfg, baseCtx({ pendingHabitsCount: 2 }), makeDateAt(19, 0), {});
  assert.equal(habDue.length, 1);
  assert.equal(habDue[0].channel, 'habitos');

  const habZero = evaluateDueNotifications(cfg, baseCtx({ pendingHabitsCount: 0 }), makeDateAt(19, 0), {});
  assert.equal(habZero.length, 0);

  const sleepDue = evaluateDueNotifications(cfg, baseCtx({ hasBedTime: false }), makeDateAt(22, 30), {});
  assert.equal(sleepDue.length, 1);
  assert.equal(sleepDue[0].channel, 'descanso');

  const sleepDone = evaluateDueNotifications(cfg, baseCtx({ hasBedTime: true }), makeDateAt(22, 30), {});
  assert.equal(sleepDone.length, 0);

  // Quiet hours suppress sleep reminder
  cfg.quietEnabled = true;
  cfg.quietStart = '22:00';
  cfg.quietEnd = '06:00';
  const sleepSilenced = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(22, 30), {});
  assert.equal(sleepSilenced.length, 0);
});

test('custom reminders respect days, toggle, and appear sorted in upcoming list', () => {
  const cfg = normalizeNotifConfig({
    enabled: true,
    leadMinutes: 0,
    trainMorning: '07:00',
    trainNight: '20:00',
    habitsTime: '19:00',
    sleepTime: '22:30',
    custom: [
      {
        id: 'c1',
        title: 'Estirar espalda',
        body: '5 minutos de descompresión',
        time: '15:30',
        days: [1, 3, 5],
        tab: 'trn',
        enabled: true,
      },
      {
        id: 'c2',
        title: 'Pausado',
        body: 'No debería salir',
        time: '15:30',
        days: [1],
        tab: 'hoy',
        enabled: false,
      },
    ],
  });

  const due = evaluateDueNotifications(cfg, baseCtx(), makeDateAt(15, 30), {});
  assert.equal(due.length, 1);
  assert.equal(due[0].title, 'Estirar espalda');
  assert.equal(due[0].tab, 'trn');

  const upcoming = getUpcomingNotifications(cfg, baseCtx(), makeDateAt(10, 0));
  assert.ok(upcoming.length >= 5);
  for (let i = 1; i < upcoming.length; i++) {
    assert.ok(upcoming[i].triggerMinutes >= upcoming[i - 1].triggerMinutes);
  }
  assert.equal(upcoming[0].passed, true); // 07:00 already passed at 10:00
  assert.equal(upcoming.some((u) => u.title === 'Estirar espalda' && !u.passed), true);
  assert.equal(upcoming.some((u) => u.title === 'Pausado'), false);
});
