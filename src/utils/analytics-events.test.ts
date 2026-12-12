import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ANALYTICS_ORIGIN,
  classifyGrimorioLogEvent,
  sanitizeAnalyticsEventName,
  sanitizeAnalyticsParams,
} from './analytics-events';

test('sanitizeAnalyticsEventName enforces GA4 alphanumeric+underscore format', () => {
  assert.equal(sanitizeAnalyticsEventName('app_abierta'), 'app_abierta');
  assert.equal(sanitizeAnalyticsEventName('Elemento Creado!'), 'elemento_creado');
  assert.equal(sanitizeAnalyticsEventName('123evento'), 'e_123evento');
});

test('sanitizeAnalyticsParams keeps primitives, strips invalid values, and caps length', () => {
  const res = sanitizeAnalyticsParams({
    origen: 'NoMuchedumbre',
    count: 3,
    ok: true,
    badNum: Number.NaN,
    nested: { a: 1 },
    longText: 'x'.repeat(150),
  });
  assert.equal(res.origen, 'NoMuchedumbre');
  assert.equal(res.count, 3);
  assert.equal(res.ok, true);
  assert.equal('bad_num' in res, false);
  assert.equal('nested' in res, false);
  assert.equal(String(res.longtext).length, 100);
});

test('classifyGrimorioLogEvent classifies create vs modify actions with privacy-safe modules', () => {
  const c1 = classifyGrimorioLogEvent('Entrenamiento: creó plan desde cero Mi Rutina Privada');
  assert.deepEqual(c1, {
    name: 'elemento_creado',
    params: { modulo: 'entrenamiento', accion: 'crear', origen: ANALYTICS_ORIGIN },
  });

  const c2 = classifyGrimorioLogEvent('Libros: Inteligencia Emocional +10 páginas');
  assert.deepEqual(c2, {
    name: 'elemento_modificado',
    params: { modulo: 'biblioteca', accion: 'modificar', origen: ANALYTICS_ORIGIN },
  });

  const c3 = classifyGrimorioLogEvent('Entrenamiento: actualizó ejercicio privado');
  assert.deepEqual(c3, {
    name: 'elemento_modificado',
    params: { modulo: 'entrenamiento', accion: 'modificar', origen: ANALYTICS_ORIGIN },
  });

  const c4 = classifyGrimorioLogEvent('Entrenamiento: eliminó objetivo');
  assert.equal(c4, null);

  const c5 = classifyGrimorioLogEvent('Libros: añadido “Inteligencia Emocional”');
  assert.deepEqual(c5, {
    name: 'elemento_creado',
    params: { modulo: 'biblioteca', accion: 'crear', origen: ANALYTICS_ORIGIN },
  });

  const c6 = classifyGrimorioLogEvent('Rutina creada: Movilidad');
  assert.deepEqual(c6, {
    name: 'elemento_creado',
    params: { modulo: 'rutinas_habitos', accion: 'crear', origen: ANALYTICS_ORIGIN },
  });
});

test('firebase-applet-config.json contains measurementId G-R4MDV8CRD1', () => {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  assert.equal(cfg.measurementId, 'G-R4MDV8CRD1');
});
