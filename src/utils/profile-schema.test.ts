import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidFirestoreId,
  isValidDayKey,
  makeProfileId,
  normalizeProfileInput,
  normalizeUserAccountInput,
  sanitizeFirestoreValue,
  splitCoreIntoSections,
  mergeSectionsIntoState,
  withTimeout,
  isHostAuthorized,
  buildFirebaseAuthSettingsUrl,
  isRecoverableFirestoreError,
  formatAuthError,
} from './profile-schema';

test('normalizeProfileInput enforces length limits, strips emojis, and validates accent enum', () => {
  const clean = normalizeProfileInput({
    name: '  Estudio Nocturno  ',
    tagline: 'Notas de investigación y lectura',
    accent: 'emerald',
  });
  assert.equal(clean.name, 'Estudio Nocturno');
  assert.equal(clean.tagline, 'Notas de investigación y lectura');
  assert.equal(clean.accent, 'emerald');

  const fallbackAccent = normalizeProfileInput({
    name: 'A'.repeat(90),
    tagline: 'B'.repeat(200),
    accent: 'neon-pink',
  });
  assert.equal(fallbackAccent.name.length, 60);
  assert.equal(fallbackAccent.tagline.length, 140);
  assert.equal(fallbackAccent.accent, 'violet');

  assert.throws(() => normalizeProfileInput({ name: '   ' }), /nombre/i);
});

test('makeProfileId produces valid Firestore IDs matching ^[a-zA-Z0-9_-]{1,128}$', () => {
  const id1 = makeProfileId('Trabajo & Proyectos 2026', 'abc1');
  assert.equal(id1, 'trabajo-proyectos-2026-abc1');
  assert.equal(isValidFirestoreId(id1), true);

  const id2 = makeProfileId('!!!', 'xyz9');
  assert.equal(id2, 'perfil-xyz9');
  assert.equal(isValidFirestoreId(id2), true);
  assert.equal(isValidFirestoreId('../evil'), false);
  assert.equal(isValidDayKey('2026-12-04'), true);
  assert.equal(isValidDayKey('2026-12-4'), false);
});

test('normalizeUserAccountInput enforces blueprint bounds and verified email', () => {
  const acc = normalizeUserAccountInput({
    uid: 'googleUid_123',
    displayName: 'Ana Torres',
    email: 'ana@example.com',
    photoUrl: 'https://lh3.googleusercontent.com/avatar.jpg',
    activeProfileId: 'principal',
  });
  assert.equal(acc.ownerId, 'googleUid_123');
  assert.equal(acc.displayName, 'Ana Torres');
  assert.equal(acc.email, 'ana@example.com');
  assert.equal(acc.activeProfileId, 'principal');

  assert.throws(
    () =>
      normalizeUserAccountInput({
        uid: 'googleUid_123',
        email: '',
      }),
    /correo/i
  );
});

test('sanitizeFirestoreValue removes undefined/NaN deeply while preserving native maps and lists', () => {
  const dirty = {
    a: 1,
    b: undefined,
    c: Number.NaN,
    nested: { ok: true, drop: undefined, arr: [1, undefined, 'x', { k: 2, u: undefined }] },
  };
  const clean = sanitizeFirestoreValue(dirty) as Record<string, unknown>;
  assert.deepEqual(clean, {
    a: 1,
    c: 0,
    nested: { ok: true, arr: [1, 'x', { k: 2 }] },
  });
  assert.equal('b' in clean, false);
});

test('splitCoreIntoSections omits local base64 imgs and round-trips cleanly with mergeSectionsIntoState', () => {
  const core = {
    hab: [{ id: 'h1', n: 'Meditar' }],
    med: { libros: [{ id: 'b1', t: 'Libro' }] },
    gen: [{ n: 'Filosofía' }],
    mes: { cfg: { trim: ['Q1'] }, plan: {} },
    tbl: { ord: ['cursos'], tb: { cursos: { n: 'Cursos', rows: [] } } },
    imgs: { img1: 'data:image/jpeg;base64,HUGE_LOCAL_ONLY' },
  };
  const sections = splitCoreIntoSections(core);
  assert.equal('imgs' in sections.core, false);
  assert.deepEqual(sections.core.hab, [{ id: 'h1', n: 'Meditar' }]);

  const merged = mergeSectionsIntoState(
    { core: { imgs: {} }, days: {} },
    sections,
    { '2026-12-04': { bed: '23:00', wake: '07:00', h: { h1: true } } }
  );
  assert.deepEqual(merged.core.hab, [{ id: 'h1', n: 'Meditar' }]);
  assert.deepEqual(merged.core.gen, [{ n: 'Filosofía' }]);
  assert.deepEqual(merged.days['2026-12-04'], {
    bed: '23:00',
    wake: '07:00',
    h: { h1: true },
  });
});

test('withTimeout resolves fast promises and rejects stalled promises with app/timeout', async () => {
  const ok = await withTimeout(Promise.resolve('ready'), 200, 'fast');
  assert.equal(ok, 'ready');

  await assert.rejects(
    () => withTimeout(new Promise(() => {}), 25, 'stalled'),
    (err: unknown) => {
      assert.equal((err as { code?: string }).code, 'app/timeout');
      return true;
    }
  );
});

test('isHostAuthorized matches exact hosts and subdomains while rejecting unauthorized hosts', () => {
  const domains = [
    'gen-lang-client-0773383871.firebaseapp.com',
    'ais-pre-ubmrun2x6qdoyhw7g6hjbz-787878310501.us-west2.run.app',
  ];
  assert.equal(
    isHostAuthorized('ais-pre-ubmrun2x6qdoyhw7g6hjbz-787878310501.us-west2.run.app', domains),
    true
  );
  assert.equal(isHostAuthorized('sub.gen-lang-client-0773383871.firebaseapp.com', domains), true);
  assert.equal(isHostAuthorized('ricardo.github.io', domains), false);
  assert.equal(isHostAuthorized('localhost', domains), false);
  assert.equal(isHostAuthorized('ricardo.github.io', ['github.io']), true);
  assert.equal(
    buildFirebaseAuthSettingsUrl('gen-lang-client-0773383871'),
    'https://console.firebase.google.com/project/gen-lang-client-0773383871/authentication/settings'
  );
});

test('isRecoverableFirestoreError distinguishes transient cloud/timeout errors from auth rejections', () => {
  assert.equal(isRecoverableFirestoreError({ code: 'app/timeout' }), true);
  assert.equal(isRecoverableFirestoreError({ code: 'unavailable' }), true);
  assert.equal(isRecoverableFirestoreError(new Error('Failed to get document because the client is offline.')), true);
  assert.equal(isRecoverableFirestoreError({ code: 'auth/popup-blocked' }), false);
  assert.equal(
    isRecoverableFirestoreError(new Error('Solo se permite el acceso con una cuenta verificada de Google.')),
    false
  );
});

test('formatAuthError maps Firebase error codes and JSON-wrapped Firestore errors to clear Spanish messages', () => {
  assert.match(formatAuthError({ code: 'auth/popup-blocked' }), /ventanas emergentes/i);
  assert.match(formatAuthError({ code: 'auth/popup-closed-by-user' }), /cancelado/i);
  assert.match(formatAuthError({ code: 'auth/operation-not-supported-in-this-environment' }), /Chrome o Safari/i);
  assert.match(formatAuthError({ code: 'app/timeout' }), /tardó demasiado/i);
  assert.match(formatAuthError({ code: 'permission-denied' }), /Permisos insuficientes/i);

  const wrappedTimeout = new Error(
    JSON.stringify({
      error: 'Tiempo de espera agotado (10s) al completar: leer perfiles.',
      code: 'app/timeout',
      operationType: 'list',
      path: 'users/u1/profiles',
    })
  );
  assert.equal(isRecoverableFirestoreError(wrappedTimeout), true);
  assert.match(formatAuthError(wrappedTimeout), /tardó demasiado/i);
  assert.equal(formatAuthError(wrappedTimeout).includes('{'), false);

  const wrappedOffline = new Error(
    JSON.stringify({
      error: 'The service is currently unavailable.',
      operationType: 'get',
      path: 'users/u1',
    })
  );
  assert.equal(isRecoverableFirestoreError(wrappedOffline), true);
  assert.match(formatAuthError(wrappedOffline), /Sin conexión/i);
});
