import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateGoogleUser,
  resolveStorageKey,
  isWorkspaceUnlocked,
  canSyncToCloud,
  pickMigrationSource,
  createDefaultLocalProfiles,
  addLocalProfileRecord,
  evaluateDomainList,
  orchestrateGoogleSignIn,
  orchestrateUserBootstrap,
  type MinimalGoogleUser,
  type DomainStatus,
} from './auth-flow';

const VALID_USER: MinimalGoogleUser = {
  uid: 'uid_google_001',
  displayName: 'Ricardo Gómez',
  email: 'ricardo@gmail.com',
  emailVerified: true,
  photoURL: 'https://lh3.googleusercontent.com/a/photo.jpg',
  providerData: [{ providerId: 'google.com', email: 'ricardo@gmail.com' }],
};

test('validateGoogleUser accepts verified Google user and falls back to providerData email', () => {
  const ok = validateGoogleUser(VALID_USER);
  assert.equal(ok.valid, true);
  assert.equal(ok.email, 'ricardo@gmail.com');

  const fallbackEmail = validateGoogleUser({
    uid: 'uid_google_002',
    email: null,
    emailVerified: true,
    providerData: [{ providerId: 'google.com', email: 'fallback@gmail.com' }],
  });
  assert.equal(fallbackEmail.valid, true);
  assert.equal(fallbackEmail.email, 'fallback@gmail.com');
});

test('validateGoogleUser rejects missing uid, non-Google provider, unverified email, and empty email', () => {
  assert.equal(validateGoogleUser(null).valid, false);
  assert.equal(validateGoogleUser({ uid: '' }).valid, false);

  const nonGoogle = validateGoogleUser({
    uid: 'u1',
    email: 'a@b.com',
    emailVerified: true,
    providerData: [{ providerId: 'password', email: 'a@b.com' }],
  });
  assert.equal(nonGoogle.valid, false);
  assert.match(nonGoogle.reason || '', /Google/i);

  const unverified = validateGoogleUser({
    uid: 'u2',
    email: 'a@b.com',
    emailVerified: false,
    providerData: [{ providerId: 'google.com', email: 'a@b.com' }],
  });
  assert.equal(unverified.valid, false);
  assert.match(unverified.reason || '', /verificado/i);

  const noEmail = validateGoogleUser({
    uid: 'u3',
    email: '',
    emailVerified: true,
    providerData: [{ providerId: 'google.com', email: '' }],
  });
  assert.equal(noEmail.valid, false);
  assert.match(noEmail.reason || '', /correo/i);
});

test('resolveStorageKey, isWorkspaceUnlocked, and canSyncToCloud respect local vs Google modes', () => {
  assert.equal(
    resolveStorageKey({ authEnabled: true, status: 'local', activeProfileId: 'principal' }),
    'grimorio:local:principal'
  );
  assert.equal(
    resolveStorageKey({ authEnabled: true, status: 'local', activeProfileId: 'entreno-1' }),
    'grimorio:local:entreno-1'
  );
  assert.equal(
    resolveStorageKey({
      authEnabled: true,
      status: 'signedIn',
      uid: 'uid_1',
      activeProfileId: 'principal',
    }),
    'grimorio:uid_1:principal'
  );
  assert.equal(resolveStorageKey({ authEnabled: false, status: 'signedOut' }), 'grimorio');

  assert.equal(isWorkspaceUnlocked(true, 'loading'), false);
  assert.equal(isWorkspaceUnlocked(true, 'signedOut'), false);
  assert.equal(isWorkspaceUnlocked(true, 'local'), true);
  assert.equal(isWorkspaceUnlocked(true, 'signedIn'), true);
  assert.equal(isWorkspaceUnlocked(false, 'signedOut'), true);

  assert.equal(
    canSyncToCloud({
      authEnabled: true,
      status: 'local',
      cloudReady: true,
      hasBridge: true,
      uid: 'u1',
      activeProfileId: 'principal',
    }),
    false
  );
  assert.equal(
    canSyncToCloud({
      authEnabled: true,
      status: 'signedIn',
      cloudReady: false,
      hasBridge: true,
      uid: 'u1',
      activeProfileId: 'principal',
    }),
    false
  );
  assert.equal(
    canSyncToCloud({
      authEnabled: true,
      status: 'signedIn',
      cloudReady: true,
      hasBridge: true,
      uid: 'u1',
      activeProfileId: 'principal',
    }),
    true
  );
});

test('pickMigrationSource prioritizes user_cache -> local_mode (principal) -> legacy (principal) -> fresh', () => {
  const userCache = { core: { hab: [1] }, days: { '2026-12-05': {} } };
  const localModeData = { core: { hab: [2] }, days: { '2026-12-04': {} } };
  const legacyData = { core: { hab: [3] }, days: {} };

  assert.equal(
    pickMigrationSource({ profileId: 'principal', userCache, localModeData, legacyData }).source,
    'user_cache'
  );
  assert.equal(
    pickMigrationSource({ profileId: 'principal', userCache: null, localModeData, legacyData }).source,
    'local_mode'
  );
  assert.equal(
    pickMigrationSource({ profileId: 'principal', userCache: null, localModeData: null, legacyData }).source,
    'legacy'
  );
  assert.equal(
    pickMigrationSource({ profileId: 'otro-perfil', userCache: null, localModeData, legacyData }).source,
    'fresh'
  );
  assert.equal(
    pickMigrationSource({ profileId: 'principal', userCache: { core: null }, localModeData: null, legacyData: null })
      .source,
    'fresh'
  );
});

test('createDefaultLocalProfiles and addLocalProfileRecord manage local browser profiles cleanly', () => {
  const defaults = createDefaultLocalProfiles();
  assert.equal(defaults.length, 1);
  assert.equal(defaults[0].id, 'principal');
  assert.equal(defaults[0].ownerId, 'local');

  const added = addLocalProfileRecord(
    defaults,
    { name: 'Acrobacia 12 Semanas', tagline: '7 Campanas', accent: 'emerald' },
    'test1'
  );
  assert.equal(added.profiles.length, 2);
  assert.equal(added.created.id, 'acrobacia-12-semanas-test1');
  assert.equal(added.created.ownerId, 'local');
  assert.equal(added.created.accent, 'emerald');
});

test('evaluateDomainList detects authorized and unauthorized hosts accurately', () => {
  const consoleUrl = 'https://console.firebase.google.com/project/demo/authentication/settings';
  const authList = ['demo.firebaseapp.com', 'ais-pre-demo.run.app'];

  const ok = evaluateDomainList('ais-pre-demo.run.app', authList, consoleUrl);
  assert.equal(ok.checked, true);
  assert.equal(ok.authorized, true);

  const blocked = evaluateDomainList('usuario.github.io', authList, consoleUrl);
  assert.equal(blocked.checked, true);
  assert.equal(blocked.authorized, false);
  assert.equal(blocked.hostname, 'usuario.github.io');

  const empty = evaluateDomainList('', authList, consoleUrl);
  assert.equal(empty.checked, false);
  assert.equal(empty.authorized, true);
});

test('orchestrateGoogleSignIn blocks unauthorized domain before launching broken popup', async () => {
  let popupCalled = false;
  const blockedDomain: DomainStatus = {
    authorized: false,
    hostname: 'usuario.github.io',
    consoleUrl: 'https://console.firebase.google.com',
    checked: true,
  };

  const res = await orchestrateGoogleSignIn({
    domain: blockedDomain,
    recheckDomain: async () => blockedDomain,
    signInPopup: async () => {
      popupCalled = true;
      return VALID_USER;
    },
  });

  assert.equal(popupCalled, false);
  assert.equal(res.status, 'domain_blocked');
  assert.match(res.errorMessage || '', /usuario\.github\.io/);
});

test('orchestrateGoogleSignIn proceeds when refreshed domain becomes authorized, handles cancel, and verifies user', async () => {
  const ok = await orchestrateGoogleSignIn({
    domain: { authorized: false, hostname: 'demo.run.app', consoleUrl: '', checked: true },
    recheckDomain: async () => ({
      authorized: true,
      hostname: 'demo.run.app',
      consoleUrl: '',
      checked: true,
    }),
    signInPopup: async () => VALID_USER,
  });
  assert.equal(ok.status, 'authenticated');
  assert.equal(ok.user?.uid, 'uid_google_001');

  const cancelled = await orchestrateGoogleSignIn({
    domain: { authorized: true, hostname: 'demo.run.app', consoleUrl: '', checked: true },
    recheckDomain: async () => null,
    signInPopup: async () => {
      const err = new Error('closed') as Error & { code?: string };
      err.code = 'auth/popup-closed-by-user';
      throw err;
    },
  });
  assert.equal(cancelled.status, 'cancelled');

  const unverified = await orchestrateGoogleSignIn({
    domain: { authorized: true, hostname: 'demo.run.app', consoleUrl: '', checked: true },
    recheckDomain: async () => null,
    signInPopup: async () => ({ ...VALID_USER, emailVerified: false }),
  });
  assert.equal(unverified.status, 'error');
  assert.match(unverified.errorMessage || '', /verificado/i);
});

test('orchestrateUserBootstrap handles remote success, recoverable timeout/JSON fallback, and hard errors', async () => {
  const remoteProfiles = [
    { id: 'principal', ownerId: 'uid_google_001', name: 'Principal', tagline: '', accent: 'violet' as const },
  ];

  const success = await orchestrateUserBootstrap(VALID_USER, {
    bootstrapRemote: async () => ({
      user: { uid: 'uid_google_001', displayName: 'Ricardo', email: 'ricardo@gmail.com', photoUrl: '' },
      profiles: remoteProfiles,
      activeProfileId: 'principal',
    }),
    bootstrapLocalFallback: () => {
      throw new Error('should not call fallback');
    },
  });
  assert.equal(success.ok, true);
  assert.equal(success.localFallback, false);
  assert.equal(success.activeProfileId, 'principal');

  const jsonWrappedTimeout = new Error(
    JSON.stringify({
      error: 'Tiempo de espera agotado (10s) al completar: leer cuenta de usuario.',
      code: 'app/timeout',
      operationType: 'get',
      path: 'users/uid_google_001',
    })
  );
  const fallback = await orchestrateUserBootstrap(VALID_USER, {
    bootstrapRemote: async () => {
      throw jsonWrappedTimeout;
    },
    bootstrapLocalFallback: () => ({
      user: { uid: 'uid_google_001', displayName: 'Ricardo', email: 'ricardo@gmail.com', photoUrl: '' },
      profiles: remoteProfiles,
      activeProfileId: 'principal',
    }),
  });
  assert.equal(fallback.ok, true);
  assert.equal(fallback.localFallback, true);

  const hardErr = await orchestrateUserBootstrap(VALID_USER, {
    bootstrapRemote: async () => {
      const err = new Error('Missing or insufficient permissions') as Error & { code?: string };
      err.code = 'permission-denied';
      throw err;
    },
    bootstrapLocalFallback: () => ({
      user: { uid: 'uid_google_001', displayName: 'Ricardo', email: 'ricardo@gmail.com', photoUrl: '' },
      profiles: remoteProfiles,
      activeProfileId: 'principal',
    }),
  });
  assert.equal(hardErr.ok, false);
  assert.match(hardErr.errorMessage || '', /Permisos insuficientes/i);
});
