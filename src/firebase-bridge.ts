import { initializeApp } from 'firebase/app';
import {
  getAnalytics,
  isSupported,
  logEvent,
  type Analytics,
} from 'firebase/analytics';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  collection,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  type Firestore,
} from 'firebase/firestore';
import rawFirebaseConfig from '../firebase-applet-config.json';
import {
  ANALYTICS_ORIGIN,
  sanitizeAnalyticsEventName,
  sanitizeAnalyticsParams,
  type AnalyticsEventParams,
} from './utils/analytics-events';
import {
  SECTION_KEYS,
  buildFirebaseAuthSettingsUrl,
  formatAuthError,
  isHostAuthorized,
  isRecoverableFirestoreError,
  isValidDayKey,
  isValidFirestoreId,
  makeProfileId,
  normalizeProfileInput,
  normalizeUserAccountInput,
  sanitizeFirestoreValue,
  withTimeout,
  type ProfileAccent,
  type ProfileRecord,
  type SectionKey,
} from './utils/profile-schema';

const firebaseConfig = {
  ...rawFirebaseConfig,
  measurementId: rawFirebaseConfig.measurementId || 'G-R4MDV8CRD1',
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: Array<{
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }>;
  };
}

const FIRESTORE_OP_TIMEOUT_MS = 10000;

const app = initializeApp(firebaseConfig);

function createFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createAuth(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const db = createFirestore();
export const auth = createAuth();

let analyticsInstance: Analytics | null = null;
let analyticsResolved = false;
const pendingAnalyticsEvents: Array<{ name: string; params: AnalyticsEventParams }> = [];

function emitAnalyticsEvent(name: string, params?: Record<string, unknown>): void {
  const safeName = sanitizeAnalyticsEventName(name);
  const safeParams = sanitizeAnalyticsParams(params);
  if (!analyticsResolved) {
    if (pendingAnalyticsEvents.length < 25) {
      pendingAnalyticsEvents.push({ name: safeName, params: safeParams });
    }
    return;
  }
  if (!analyticsInstance) return;
  try {
    logEvent(analyticsInstance, safeName, safeParams);
  } catch {
    // Never interrupt app execution if analytics is blocked by an ad blocker or browser policy.
  }
}

async function initAnalyticsSafely(): Promise<Analytics | null> {
  try {
    const supported = await isSupported();
    if (!supported) {
      analyticsResolved = true;
      pendingAnalyticsEvents.length = 0;
      return null;
    }
    analyticsInstance = getAnalytics(app);
    analyticsResolved = true;
    try {
      logEvent(analyticsInstance, 'app_abierta', { origen: ANALYTICS_ORIGIN });
    } catch {
      // Ignore blocked analytics beacons
    }
    while (pendingAnalyticsEvents.length > 0) {
      const next = pendingAnalyticsEvents.shift();
      if (!next) continue;
      try {
        logEvent(analyticsInstance, next.name, next.params);
      } catch {
        // Ignore blocked analytics beacons
      }
    }
    return analyticsInstance;
  } catch {
    analyticsResolved = true;
    analyticsInstance = null;
    pendingAnalyticsEvents.length = 0;
    return null;
  }
}

export const analyticsReady = initAnalyticsSafely();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const origCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  const wrapped = new Error(JSON.stringify(errInfo)) as Error & { code?: string };
  if (origCode) {
    wrapped.code = origCode;
  }
  throw wrapped;
}

async function testConnection(): Promise<void> {
  try {
    await withTimeout(
      getDocFromServer(doc(db, 'test', 'connection')),
      8000,
      'testConnection'
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    // Skip logging for other errors (such as permission-denied on test/connection), as this is simply a connection test.
  }
}

void testConnection();

// Track existing section & day document IDs per `${uid}:${profileId}` to cleanly choose setDoc vs updateDoc
const knownSections = new Map<string, Set<string>>();
const knownDays = new Map<string, Set<string>>();

function scopeKey(uid: string, profileId: string): string {
  return `${uid}:${profileId}`;
}

export interface BridgeUser {
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
}

export interface BootstrapResult {
  user: BridgeUser;
  profiles: ProfileRecord[];
  activeProfileId: string;
}

export interface LoadedProfileData {
  hasRemoteData: boolean;
  sections: Partial<Record<SectionKey, Record<string, unknown>>>;
  days: Record<string, Record<string, unknown>>;
}

function isGoogleProviderUser(user: User): boolean {
  return user.providerData.some((p) => p.providerId === 'google.com');
}

function getGoogleUserEmail(user: User): string {
  const providerEmail = user.providerData.find((p) => p.providerId === 'google.com')?.email;
  return String(user.email || providerEmail || '').trim();
}

function bootstrapLocalFallback(user: User): BootstrapResult {
  if (!isGoogleProviderUser(user) || !user.emailVerified) {
    throw new Error('Solo se permite el acceso con una cuenta verificada de Google.');
  }
  const normalized = normalizeUserAccountInput({
    uid: user.uid,
    displayName: user.displayName,
    email: getGoogleUserEmail(user),
    photoUrl: user.photoURL,
    activeProfileId: 'principal',
  });
  return {
    user: {
      uid: user.uid,
      displayName: normalized.displayName,
      email: normalized.email,
      photoUrl: normalized.photoUrl,
    },
    profiles: [
      {
        id: 'principal',
        ownerId: user.uid,
        name: 'Principal',
        tagline: 'Espacio principal del Grimorio',
        accent: 'violet',
      },
    ],
    activeProfileId: 'principal',
  };
}

export interface DomainCheckResult {
  authorized: boolean;
  hostname: string;
  consoleUrl: string;
  checked: boolean;
}

let cachedDomainCheck: DomainCheckResult | null = null;

function getCachedDomainCheck(): DomainCheckResult | null {
  return cachedDomainCheck;
}

async function checkAuthorizedDomain(forceRefresh = false): Promise<DomainCheckResult> {
  const hostname =
    typeof window !== 'undefined' && window.location && window.location.hostname
      ? window.location.hostname.toLowerCase()
      : '';
  const consoleUrl = buildFirebaseAuthSettingsUrl(firebaseConfig.projectId);

  if (!forceRefresh && cachedDomainCheck && cachedDomainCheck.hostname === hostname) {
    return cachedDomainCheck;
  }

  if (!hostname) {
    return { authorized: true, hostname: '', consoleUrl, checked: false };
  }

  try {
    const res = await withTimeout(
      fetch(
        `https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
        { method: 'GET', cache: 'no-store' }
      ),
      4500,
      'verificar dominio autorizado'
    );
    if (!res.ok) {
      return { authorized: true, hostname, consoleUrl, checked: false };
    }
    const data = (await res.json()) as { authorizedDomains?: unknown };
    const domains = Array.isArray(data.authorizedDomains)
      ? data.authorizedDomains.map((d) => String(d))
      : [];
    const result: DomainCheckResult = {
      authorized: isHostAuthorized(hostname, domains),
      hostname,
      consoleUrl,
      checked: true,
    };
    cachedDomainCheck = result;
    return result;
  } catch {
    return { authorized: true, hostname, consoleUrl, checked: false };
  }
}

async function signInGoogle(): Promise<User> {
  if (cachedDomainCheck && cachedDomainCheck.checked && !cachedDomainCheck.authorized) {
    const err = new Error(
      `El dominio "${cachedDomainCheck.hostname}" no está autorizado en Firebase Auth.`
    ) as Error & { code?: string };
    err.code = 'auth/unauthorized-domain';
    throw err;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
  return cred.user;
}

async function signOutGoogle(): Promise<void> {
  knownSections.clear();
  knownDays.clear();
  await signOut(auth);
}

async function bootstrapUserAndProfiles(user: User): Promise<BootstrapResult> {
  if (!isGoogleProviderUser(user) || !user.emailVerified) {
    await signOut(auth);
    throw new Error('Solo se permite el acceso con una cuenta verificada de Google.');
  }

  const normalized = normalizeUserAccountInput({
    uid: user.uid,
    displayName: user.displayName,
    email: getGoogleUserEmail(user),
    photoUrl: user.photoURL,
    activeProfileId: 'principal',
  });

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  let activeProfileId = normalized.activeProfileId;

  // Step 1: Ensure parent /users/{uid} document exists BEFORE any subcollection operations
  let userSnap;
  try {
    userSnap = await withTimeout(getDoc(userRef), FIRESTORE_OP_TIMEOUT_MS, 'leer cuenta');
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    try {
      await withTimeout(
        setDoc(userRef, {
          ownerId: normalized.ownerId,
          displayName: normalized.displayName,
          email: normalized.email,
          photoUrl: normalized.photoUrl,
          activeProfileId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        FIRESTORE_OP_TIMEOUT_MS,
        'crear cuenta'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  } else {
    const data = userSnap.data();
    if (typeof data.activeProfileId === 'string' && isValidFirestoreId(data.activeProfileId)) {
      activeProfileId = data.activeProfileId;
    }
    if (
      data.displayName !== normalized.displayName ||
      data.photoUrl !== normalized.photoUrl ||
      data.email !== normalized.email
    ) {
      try {
        await withTimeout(
          updateDoc(userRef, {
            displayName: normalized.displayName,
            photoUrl: normalized.photoUrl,
            email: normalized.email,
            updatedAt: serverTimestamp(),
          }),
          FIRESTORE_OP_TIMEOUT_MS,
          'actualizar cuenta'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
  }

  // Step 2: List user's Grimorio profiles (filtered by ownerId to satisfy security rules)
  const profilesPath = `users/${user.uid}/profiles`;
  const profilesQuery = query(
    collection(db, 'users', user.uid, 'profiles'),
    where('ownerId', '==', user.uid),
    limit(50)
  );
  let profilesSnap;
  try {
    profilesSnap = await withTimeout(
      getDocs(profilesQuery),
      FIRESTORE_OP_TIMEOUT_MS,
      'listar perfiles'
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, profilesPath);
  }

  let profiles: ProfileRecord[] = profilesSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      ownerId: String(data.ownerId ?? user.uid),
      name: String(data.name ?? 'Principal'),
      tagline: String(data.tagline ?? ''),
      accent: (['violet', 'blue', 'emerald', 'amber'].includes(String(data.accent))
        ? data.accent
        : 'violet') as ProfileAccent,
    };
  });

  // Step 3: Create default 'principal' profile if the user has no profiles yet
  if (profiles.length === 0) {
    const defaultId = 'principal';
    const defaultPath = `users/${user.uid}/profiles/${defaultId}`;
    const defaultDoc = {
      ownerId: user.uid,
      name: 'Principal',
      tagline: 'Espacio principal del Grimorio',
      accent: 'violet' as ProfileAccent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await withTimeout(
        setDoc(doc(db, 'users', user.uid, 'profiles', defaultId), defaultDoc),
        FIRESTORE_OP_TIMEOUT_MS,
        'crear perfil principal'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, defaultPath);
    }
    profiles = [
      {
        id: defaultId,
        ownerId: user.uid,
        name: defaultDoc.name,
        tagline: defaultDoc.tagline,
        accent: defaultDoc.accent,
      },
    ];
    activeProfileId = defaultId;
  }

  // Ensure activeProfileId points to an existing profile
  if (!profiles.some((p) => p.id === activeProfileId)) {
    activeProfileId = profiles[0].id;
    try {
      await withTimeout(
        updateDoc(userRef, {
          activeProfileId,
          updatedAt: serverTimestamp(),
        }),
        FIRESTORE_OP_TIMEOUT_MS,
        'actualizar perfil activo'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }

  profiles.sort((a, b) => {
    if (a.id === 'principal') return -1;
    if (b.id === 'principal') return 1;
    return a.name.localeCompare(b.name, 'es');
  });

  return {
    user: {
      uid: user.uid,
      displayName: normalized.displayName,
      email: normalized.email,
      photoUrl: normalized.photoUrl,
    },
    profiles,
    activeProfileId,
  };
}

async function loadProfileData(uid: string, profileId: string): Promise<LoadedProfileData> {
  if (!isValidFirestoreId(uid) || !isValidFirestoreId(profileId)) {
    throw new Error('Identificador de perfil inválido.');
  }

  const sectionsPath = `users/${uid}/profiles/${profileId}/sections`;
  const daysPath = `users/${uid}/profiles/${profileId}/days`;

  // Direct getDoc on the 4 fixed section keys avoids composite-index requirements and is faster
  const sectionReads = Promise.all(
    SECTION_KEYS.map((k) =>
      getDoc(doc(db, 'users', uid, 'profiles', profileId, 'sections', k))
    )
  );
  const daysQuery = query(
    collection(db, 'users', uid, 'profiles', profileId, 'days'),
    where('ownerId', '==', uid),
    where('profileId', '==', profileId),
    limit(120)
  );

  let sectionSnaps;
  try {
    sectionSnaps = await withTimeout(sectionReads, FIRESTORE_OP_TIMEOUT_MS, 'cargar secciones');
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, sectionsPath);
  }

  const sKey = scopeKey(uid, profileId);
  const secSet = new Set<string>();
  const daySet = new Set<string>();

  const sections: Partial<Record<SectionKey, Record<string, unknown>>> = {};
  sectionSnaps.forEach((snap, idx) => {
    if (!snap.exists()) return;
    const data = snap.data();
    const k = SECTION_KEYS[idx];
    if (data && data.payload && typeof data.payload === 'object') {
      sections[k] = data.payload as Record<string, unknown>;
      secSet.add(k);
    }
  });

  const days: Record<string, Record<string, unknown>> = {};
  try {
    const daySnap = await withTimeout(getDocs(daysQuery), FIRESTORE_OP_TIMEOUT_MS, 'cargar días');
    daySnap.docs.forEach((d) => {
      const data = d.data();
      if (isValidDayKey(d.id) && data.payload && typeof data.payload === 'object') {
        days[d.id] = data.payload as Record<string, unknown>;
        daySet.add(d.id);
      }
    });
  } catch (err) {
    console.warn('Days list fallback triggered:', daysPath, err);
  }

  knownSections.set(sKey, secSet);
  knownDays.set(sKey, daySet);

  return {
    hasRemoteData: secSet.size > 0 || daySet.size > 0,
    sections,
    days,
  };
}

async function saveProfileSection(
  uid: string,
  profileId: string,
  sectionKey: SectionKey,
  payload: Record<string, unknown>
): Promise<void> {
  const path = `users/${uid}/profiles/${profileId}/sections/${sectionKey}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'sections', sectionKey);
  const cleanPayload = sanitizeFirestoreValue(payload) as Record<string, unknown>;
  const sKey = scopeKey(uid, profileId);
  const secSet = knownSections.get(sKey) ?? new Set<string>();
  knownSections.set(sKey, secSet);

  if (secSet.has(sectionKey)) {
    try {
      await updateDoc(ref, {
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code !== 'not-found') {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }

  try {
    await setDoc(ref, {
      ownerId: uid,
      profileId,
      sectionKey,
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    });
    secSet.add(sectionKey);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function saveProfileDay(
  uid: string,
  profileId: string,
  dayKey: string,
  payload: Record<string, unknown>
): Promise<void> {
  if (!isValidDayKey(dayKey)) return;
  const path = `users/${uid}/profiles/${profileId}/days/${dayKey}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId, 'days', dayKey);
  const cleanPayload = sanitizeFirestoreValue(payload) as Record<string, unknown>;
  const sKey = scopeKey(uid, profileId);
  const daySet = knownDays.get(sKey) ?? new Set<string>();
  knownDays.set(sKey, daySet);

  if (daySet.has(dayKey)) {
    try {
      await updateDoc(ref, {
        payload: cleanPayload,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (err) {
      const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code !== 'not-found') {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    }
  }

  try {
    await setDoc(ref, {
      ownerId: uid,
      profileId,
      dayKey,
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    });
    daySet.add(dayKey);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

async function createProfile(
  uid: string,
  input: { name: string; tagline?: string; accent?: string }
): Promise<ProfileRecord> {
  const norm = normalizeProfileInput(input);
  const profileId = makeProfileId(norm.name);
  const path = `users/${uid}/profiles/${profileId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId);

  try {
    await setDoc(ref, {
      ownerId: uid,
      name: norm.name,
      tagline: norm.tagline,
      accent: norm.accent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  await setActiveProfile(uid, profileId);
  emitAnalyticsEvent('elemento_creado', {
    modulo: 'perfiles',
    accion: 'crear_perfil',
    origen: ANALYTICS_ORIGIN,
  });

  return {
    id: profileId,
    ownerId: uid,
    name: norm.name,
    tagline: norm.tagline,
    accent: norm.accent,
  };
}

async function updateProfile(
  uid: string,
  profileId: string,
  input: { name: string; tagline?: string; accent?: string }
): Promise<ProfileRecord> {
  const norm = normalizeProfileInput(input);
  const path = `users/${uid}/profiles/${profileId}`;
  const ref = doc(db, 'users', uid, 'profiles', profileId);

  try {
    await updateDoc(ref, {
      name: norm.name,
      tagline: norm.tagline,
      accent: norm.accent,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }

  emitAnalyticsEvent('elemento_modificado', {
    modulo: 'perfiles',
    accion: 'actualizar_perfil',
    origen: ANALYTICS_ORIGIN,
  });

  return {
    id: profileId,
    ownerId: uid,
    name: norm.name,
    tagline: norm.tagline,
    accent: norm.accent,
  };
}

async function setActiveProfile(uid: string, profileId: string): Promise<void> {
  if (!isValidFirestoreId(profileId)) {
    throw new Error('Identificador de perfil inválido.');
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeProfileId: profileId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function deleteProfile(
  uid: string,
  profileId: string,
  fallbackProfileId: string
): Promise<void> {
  if (!isValidFirestoreId(profileId) || !isValidFirestoreId(fallbackProfileId)) {
    throw new Error('Identificador de perfil inválido.');
  }
  // Delete child sections and days first so no orphaned documents remain
  const sectionsQuery = query(
    collection(db, 'users', uid, 'profiles', profileId, 'sections'),
    where('ownerId', '==', uid),
    where('profileId', '==', profileId)
  );
  const daysQuery = query(
    collection(db, 'users', uid, 'profiles', profileId, 'days'),
    where('ownerId', '==', uid),
    where('profileId', '==', profileId)
  );

  try {
    const [secSnap, daySnap] = await Promise.all([getDocs(sectionsQuery), getDocs(daysQuery)]);
    await Promise.all([
      ...secSnap.docs.map((d) => deleteDoc(d.ref)),
      ...daySnap.docs.map((d) => deleteDoc(d.ref)),
    ]);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}/profiles/${profileId}/*`);
  }

  const profilePath = `users/${uid}/profiles/${profileId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'profiles', profileId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, profilePath);
  }

  const sKey = scopeKey(uid, profileId);
  knownSections.delete(sKey);
  knownDays.delete(sKey);

  await setActiveProfile(uid, fallbackProfileId);
}

export interface GrimorioBridgeApi {
  subscribeAuth: (cb: (user: User | null) => void) => () => void;
  getCurrentUser: () => User | null;
  checkAuthorizedDomain: typeof checkAuthorizedDomain;
  getCachedDomainCheck: typeof getCachedDomainCheck;
  signInGoogle: typeof signInGoogle;
  signOutGoogle: typeof signOutGoogle;
  bootstrapUserAndProfiles: typeof bootstrapUserAndProfiles;
  bootstrapLocalFallback: typeof bootstrapLocalFallback;
  isRecoverableFirestoreError: typeof isRecoverableFirestoreError;
  loadProfileData: typeof loadProfileData;
  saveProfileSection: typeof saveProfileSection;
  saveProfileDay: typeof saveProfileDay;
  createProfile: typeof createProfile;
  updateProfile: typeof updateProfile;
  setActiveProfile: typeof setActiveProfile;
  deleteProfile: typeof deleteProfile;
  formatAuthError: typeof formatAuthError;
  trackEvent: (eventName: string, params?: Record<string, unknown>) => void;
}

const bridgeApi: GrimorioBridgeApi = {
  subscribeAuth: (cb) => onAuthStateChanged(auth, cb),
  getCurrentUser: () => auth.currentUser,
  checkAuthorizedDomain,
  getCachedDomainCheck,
  signInGoogle,
  signOutGoogle,
  bootstrapUserAndProfiles,
  bootstrapLocalFallback,
  isRecoverableFirestoreError,
  loadProfileData,
  saveProfileSection,
  saveProfileDay,
  createProfile,
  updateProfile,
  setActiveProfile,
  deleteProfile,
  formatAuthError,
  trackEvent: emitAnalyticsEvent,
};

declare global {
  interface Window {
    __grimorioBridge?: GrimorioBridgeApi;
    __grimorioOnBridgeReady?: (api: GrimorioBridgeApi) => void;
  }
}

window.__grimorioBridge = bridgeApi;
if (typeof window.__grimorioOnBridgeReady === 'function') {
  window.__grimorioOnBridgeReady(bridgeApi);
}
