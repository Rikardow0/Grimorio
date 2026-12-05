import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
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
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  formatAuthError,
  isValidDayKey,
  isValidFirestoreId,
  makeProfileId,
  normalizeProfileInput,
  normalizeUserAccountInput,
  sanitizeFirestoreValue,
  type ProfileAccent,
  type ProfileRecord,
  type SectionKey,
} from './utils/profile-schema';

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

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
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
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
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

void getRedirectResult(auth).catch((err) => {
  console.warn('Redirect auth warning:', err);
});

async function signInGoogle(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    await signInWithPopup(auth, provider);
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw err;
  }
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
    email: user.email,
    photoUrl: user.photoURL,
    activeProfileId: 'principal',
  });

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  let activeProfileId = normalized.activeProfileId;

  // Step 1: Ensure parent /users/{uid} document exists BEFORE any subcollection operations
  let userSnap;
  try {
    userSnap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  if (!userSnap.exists()) {
    try {
      await setDoc(userRef, {
        ownerId: normalized.ownerId,
        displayName: normalized.displayName,
        email: normalized.email,
        photoUrl: normalized.photoUrl,
        activeProfileId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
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
        await updateDoc(userRef, {
          displayName: normalized.displayName,
          photoUrl: normalized.photoUrl,
          email: normalized.email,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }
    }
  }

  // Step 2: List user's Grimorio profiles (filtered by ownerId to satisfy security rules)
  const profilesPath = `users/${user.uid}/profiles`;
  const profilesQuery = query(
    collection(db, 'users', user.uid, 'profiles'),
    where('ownerId', '==', user.uid)
  );
  let profilesSnap;
  try {
    profilesSnap = await getDocs(profilesQuery);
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
      await setDoc(doc(db, 'users', user.uid, 'profiles', defaultId), defaultDoc);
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
      await updateDoc(userRef, {
        activeProfileId,
        updatedAt: serverTimestamp(),
      });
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

  let secSnap;
  let daySnap;
  try {
    [secSnap, daySnap] = await Promise.all([getDocs(sectionsQuery), getDocs(daysQuery)]);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `${sectionsPath} | ${daysPath}`);
  }

  const sKey = scopeKey(uid, profileId);
  const secSet = new Set<string>();
  const daySet = new Set<string>();

  const sections: Partial<Record<SectionKey, Record<string, unknown>>> = {};
  secSnap.docs.forEach((d) => {
    const data = d.data();
    const k = d.id as SectionKey;
    if ((['core', 'med', 'mes', 'tbl'] as string[]).includes(k) && data.payload && typeof data.payload === 'object') {
      sections[k] = data.payload as Record<string, unknown>;
      secSet.add(k);
    }
  });

  const days: Record<string, Record<string, unknown>> = {};
  daySnap.docs.forEach((d) => {
    const data = d.data();
    if (isValidDayKey(d.id) && data.payload && typeof data.payload === 'object') {
      days[d.id] = data.payload as Record<string, unknown>;
      daySet.add(d.id);
    }
  });

  knownSections.set(sKey, secSet);
  knownDays.set(sKey, daySet);

  return {
    hasRemoteData: secSnap.size > 0 || daySnap.size > 0,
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
  signInGoogle: typeof signInGoogle;
  signOutGoogle: typeof signOutGoogle;
  bootstrapUserAndProfiles: typeof bootstrapUserAndProfiles;
  loadProfileData: typeof loadProfileData;
  saveProfileSection: typeof saveProfileSection;
  saveProfileDay: typeof saveProfileDay;
  createProfile: typeof createProfile;
  updateProfile: typeof updateProfile;
  setActiveProfile: typeof setActiveProfile;
  deleteProfile: typeof deleteProfile;
  formatAuthError: typeof formatAuthError;
}

const bridgeApi: GrimorioBridgeApi = {
  subscribeAuth: (cb) => onAuthStateChanged(auth, cb),
  signInGoogle,
  signOutGoogle,
  bootstrapUserAndProfiles,
  loadProfileData,
  saveProfileSection,
  saveProfileDay,
  createProfile,
  updateProfile,
  setActiveProfile,
  deleteProfile,
  formatAuthError,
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
