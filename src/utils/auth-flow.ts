import {
  formatAuthError,
  isHostAuthorized,
  isRecoverableFirestoreError,
  normalizeProfileInput,
  makeProfileId,
  type ProfileRecord,
} from './profile-schema';

export type AuthMode = 'loading' | 'signedOut' | 'local' | 'signedIn';

export interface AuthProviderEntry {
  providerId?: string | null;
  email?: string | null;
}

export interface MinimalGoogleUser {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  emailVerified?: boolean;
  photoURL?: string | null;
  providerData?: AuthProviderEntry[];
}

export interface DomainStatus {
  authorized: boolean;
  hostname: string;
  consoleUrl: string;
  checked: boolean;
}

export interface BootstrapOutcome {
  ok: boolean;
  localFallback: boolean;
  user?: {
    uid: string;
    displayName: string;
    email: string;
    photoUrl: string;
  };
  profiles?: ProfileRecord[];
  activeProfileId?: string;
  errorMessage?: string;
}

export interface SignInAttemptOutcome {
  status: 'authenticated' | 'domain_blocked' | 'cancelled' | 'error';
  user?: MinimalGoogleUser;
  errorMessage?: string;
}

export function validateGoogleUser(user: MinimalGoogleUser | null | undefined): {
  valid: boolean;
  email: string;
  reason?: string;
} {
  if (!user || !user.uid) {
    return { valid: false, email: '', reason: 'No se recibió una cuenta de Google válida.' };
  }
  const providers = Array.isArray(user.providerData) ? user.providerData : [];
  const hasGoogleProvider = providers.some((p) => p && p.providerId === 'google.com');
  if (!hasGoogleProvider) {
    return {
      valid: false,
      email: '',
      reason: 'Solo se permite enlazar con una cuenta de Google.',
    };
  }
  if (!user.emailVerified) {
    return {
      valid: false,
      email: '',
      reason: 'Tu cuenta de Google debe tener el correo verificado.',
    };
  }
  const primaryEmail = String(
    user.email || providers.find((p) => p && p.providerId === 'google.com')?.email || ''
  ).trim();
  if (primaryEmail.length < 3 || !primaryEmail.includes('@')) {
    return {
      valid: false,
      email: '',
      reason: 'Tu cuenta de Google no devolvió un correo electrónico válido.',
    };
  }
  return { valid: true, email: primaryEmail };
}

export function resolveStorageKey(params: {
  authEnabled: boolean;
  status: AuthMode;
  uid?: string | null;
  activeProfileId?: string | null;
}): string {
  const pid = params.activeProfileId || 'principal';
  if (!params.authEnabled) return 'grimorio';
  if (params.status === 'signedIn' && params.uid) {
    return `grimorio:${params.uid}:${pid}`;
  }
  if (params.status === 'local') {
    return `grimorio:local:${pid}`;
  }
  return 'grimorio';
}

export function isWorkspaceUnlocked(authEnabled: boolean, status: AuthMode): boolean {
  return !authEnabled || status === 'signedIn' || status === 'local';
}

export function canSyncToCloud(params: {
  authEnabled: boolean;
  status: AuthMode;
  cloudReady: boolean;
  hasBridge: boolean;
  uid?: string | null;
  activeProfileId?: string | null;
}): boolean {
  return Boolean(
    params.authEnabled &&
      params.status === 'signedIn' &&
      params.cloudReady &&
      params.hasBridge &&
      params.uid &&
      params.activeProfileId
  );
}

export interface MigrationCandidate {
  source: 'user_cache' | 'local_mode' | 'legacy' | 'fresh';
  data: { core: Record<string, unknown>; days: Record<string, unknown> } | null;
}

export function pickMigrationSource(params: {
  profileId: string;
  userCache?: { core?: unknown; days?: unknown } | null;
  localModeData?: { core?: unknown; days?: unknown } | null;
  legacyData?: { core?: unknown; days?: unknown } | null;
}): MigrationCandidate {
  const isValidState = (
    v: { core?: unknown; days?: unknown } | null | undefined
  ): v is { core: Record<string, unknown>; days: Record<string, unknown> } =>
    Boolean(v && typeof v.core === 'object' && v.core && typeof v.days === 'object' && v.days);

  if (isValidState(params.userCache)) {
    return { source: 'user_cache', data: params.userCache };
  }
  if (params.profileId === 'principal' && isValidState(params.localModeData)) {
    return { source: 'local_mode', data: params.localModeData };
  }
  if (params.profileId === 'principal' && isValidState(params.legacyData)) {
    return { source: 'legacy', data: params.legacyData };
  }
  return { source: 'fresh', data: null };
}

export function createDefaultLocalProfiles(): ProfileRecord[] {
  return [
    {
      id: 'principal',
      ownerId: 'local',
      name: 'Principal',
      tagline: 'Guardado en este navegador',
      accent: 'violet',
    },
  ];
}

export function addLocalProfileRecord(
  existing: readonly ProfileRecord[],
  input: { name: string; tagline?: string; accent?: string },
  suffix?: string
): { profiles: ProfileRecord[]; created: ProfileRecord } {
  const norm = normalizeProfileInput(input);
  const id = makeProfileId(norm.name, suffix);
  const created: ProfileRecord = {
    id,
    ownerId: 'local',
    name: norm.name,
    tagline: norm.tagline,
    accent: norm.accent,
  };
  return {
    profiles: [...existing, created],
    created,
  };
}

export async function orchestrateGoogleSignIn(deps: {
  domain: DomainStatus | null;
  recheckDomain: () => Promise<DomainStatus | null>;
  signInPopup: () => Promise<MinimalGoogleUser | null>;
}): Promise<SignInAttemptOutcome> {
  if (deps.domain && deps.domain.checked && !deps.domain.authorized) {
    const refreshed = await deps.recheckDomain();
    if (refreshed && refreshed.checked && !refreshed.authorized) {
      return {
        status: 'domain_blocked',
        errorMessage: `El dominio "${refreshed.hostname}" aún no está autorizado en Firebase Auth.`,
      };
    }
  }

  try {
    const user = await deps.signInPopup();
    if (!user) {
      return {
        status: 'cancelled',
        errorMessage: 'Inicio de sesión cancelado. Vuelve a intentarlo cuando quieras.',
      };
    }
    const validation = validateGoogleUser(user);
    if (!validation.valid) {
      return {
        status: 'error',
        errorMessage: validation.reason,
      };
    }
    return { status: 'authenticated', user };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { status: 'cancelled', errorMessage: formatAuthError(err) };
    }
    if (code === 'auth/unauthorized-domain') {
      return { status: 'domain_blocked', errorMessage: formatAuthError(err) };
    }
    return { status: 'error', errorMessage: formatAuthError(err) };
  }
}

export async function orchestrateUserBootstrap(
  user: MinimalGoogleUser,
  deps: {
    bootstrapRemote: (u: MinimalGoogleUser) => Promise<{
      user: { uid: string; displayName: string; email: string; photoUrl: string };
      profiles: ProfileRecord[];
      activeProfileId: string;
    }>;
    bootstrapLocalFallback: (u: MinimalGoogleUser) => {
      user: { uid: string; displayName: string; email: string; photoUrl: string };
      profiles: ProfileRecord[];
      activeProfileId: string;
    };
  }
): Promise<BootstrapOutcome> {
  const validation = validateGoogleUser(user);
  if (!validation.valid) {
    return { ok: false, localFallback: false, errorMessage: validation.reason };
  }

  try {
    const res = await deps.bootstrapRemote(user);
    return {
      ok: true,
      localFallback: false,
      user: res.user,
      profiles: res.profiles,
      activeProfileId: res.activeProfileId,
    };
  } catch (err) {
    if (isRecoverableFirestoreError(err)) {
      const fb = deps.bootstrapLocalFallback(user);
      return {
        ok: true,
        localFallback: true,
        user: fb.user,
        profiles: fb.profiles,
        activeProfileId: fb.activeProfileId,
      };
    }
    return {
      ok: false,
      localFallback: false,
      errorMessage: formatAuthError(err),
    };
  }
}

export function evaluateDomainList(
  hostname: string,
  authorizedDomains: readonly string[],
  consoleUrl: string
): DomainStatus {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host) {
    return { authorized: true, hostname: '', consoleUrl, checked: false };
  }
  return {
    authorized: isHostAuthorized(host, authorizedDomains),
    hostname: host,
    consoleUrl,
    checked: true,
  };
}
