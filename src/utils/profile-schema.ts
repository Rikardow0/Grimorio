export const PROFILE_ACCENTS = ['violet', 'blue', 'emerald', 'amber'] as const;
export type ProfileAccent = (typeof PROFILE_ACCENTS)[number];

export const SECTION_KEYS = ['core', 'med', 'mes', 'tbl'] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export interface ProfileRecord {
  id: string;
  ownerId: string;
  name: string;
  tagline: string;
  accent: ProfileAccent;
}

export interface UserAccountInput {
  uid: string;
  displayName?: string | null;
  email?: string | null;
  photoUrl?: string | null;
  activeProfileId?: string | null;
}

export interface NormalizedUserAccount {
  ownerId: string;
  displayName: string;
  email: string;
  photoUrl: string;
  activeProfileId: string;
}

export interface ProfileInput {
  name: string;
  tagline?: string;
  accent?: string;
}

export interface NormalizedProfileInput {
  name: string;
  tagline: string;
  accent: ProfileAccent;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_DAY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu;

export function stripEmojis(text: string): string {
  return text.replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();
}

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && VALID_ID_RE.test(id);
}

export function isValidDayKey(dayKey: string): boolean {
  return typeof dayKey === 'string' && VALID_DAY_RE.test(dayKey);
}

export function makeProfileId(name: string, suffix?: string): string {
  const slug = stripEmojis(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand =
    suffix ??
    (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)).replace(
      /[^a-z0-9]/g,
      ''
    );
  const candidate = `${slug || 'perfil'}-${rand}`.slice(0, 64);
  return isValidFirestoreId(candidate) ? candidate : `perfil-${Date.now().toString(36)}`;
}

export function normalizeProfileInput(input: ProfileInput): NormalizedProfileInput {
  const name = stripEmojis(String(input.name ?? '')).slice(0, 60);
  if (!name) {
    throw new Error('Escribe un nombre para el perfil.');
  }
  const tagline = stripEmojis(String(input.tagline ?? '')).slice(0, 140);
  const accent: ProfileAccent = (PROFILE_ACCENTS as readonly string[]).includes(
    String(input.accent ?? '')
  )
    ? (input.accent as ProfileAccent)
    : 'violet';
  return { name, tagline, accent };
}

export function normalizeUserAccountInput(
  input: UserAccountInput
): NormalizedUserAccount {
  if (!isValidFirestoreId(input.uid)) {
    throw new Error('Identificador de usuario inválido.');
  }
  const email = String(input.email ?? '').trim().slice(0, 200);
  if (email.length < 3 || !email.includes('@')) {
    throw new Error('Tu cuenta de Google debe proporcionar un correo verificado.');
  }
  const rawName = stripEmojis(String(input.displayName ?? '')) || email.split('@')[0] || 'Usuario';
  const displayName = rawName.slice(0, 100) || 'Usuario';
  const photoUrl = String(input.photoUrl ?? '').trim().slice(0, 500);
  const activeProfileId =
    input.activeProfileId && isValidFirestoreId(input.activeProfileId)
      ? input.activeProfileId
      : 'principal';

  return {
    ownerId: input.uid,
    displayName,
    email,
    photoUrl,
    activeProfileId,
  };
}

/**
 * Recursively strips undefined, functions, symbols, and non-finite numbers so
 * objects can be stored cleanly as native Firestore Maps and Lists.
 */
export function sanitizeFirestoreValue<T>(value: T): T {
  if (value === null || value === undefined) {
    return null as unknown as T;
  }
  if (typeof value === 'number') {
    return (Number.isFinite(value) ? value : 0) as unknown as T;
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined && typeof item !== 'function' && typeof item !== 'symbol')
      .map((item) => sanitizeFirestoreValue(item)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') {
        continue;
      }
      out[k] = sanitizeFirestoreValue(v);
    }
    return out as T;
  }
  return null as unknown as T;
}

export function splitCoreIntoSections(
  coreObj: Record<string, unknown>
): Record<SectionKey, Record<string, unknown>> {
  const { med, gen, mes, imgs: _omitLocalImgs, tbl, ...rest } = coreObj || {};
  return {
    core: sanitizeFirestoreValue(rest) as Record<string, unknown>,
    med: sanitizeFirestoreValue({
      med: med ?? {},
      gen: gen ?? [],
    }) as Record<string, unknown>,
    mes: sanitizeFirestoreValue({
      mes: mes ?? {},
    }) as Record<string, unknown>,
    tbl: sanitizeFirestoreValue({
      tbl: tbl ?? {},
    }) as Record<string, unknown>,
  };
}

export function mergeSectionsIntoState(
  baseState: { core: Record<string, unknown>; days: Record<string, unknown> },
  sections: Partial<Record<SectionKey, Record<string, unknown>>>,
  days: Record<string, Record<string, unknown>>
): { core: Record<string, unknown>; days: Record<string, unknown> } {
  const next = {
    core: { ...baseState.core },
    days: { ...baseState.days },
  };

  if (sections.core && typeof sections.core === 'object') {
    Object.assign(next.core, sections.core);
  }
  if (sections.med && typeof sections.med === 'object') {
    if (sections.med.med) next.core.med = sections.med.med;
    if (sections.med.gen) next.core.gen = sections.med.gen;
  }
  if (sections.mes && typeof sections.mes === 'object' && sections.mes.mes) {
    next.core.mes = sections.mes.mes;
  }
  if (sections.tbl && typeof sections.tbl === 'object' && sections.tbl.tbl) {
    next.core.tbl = sections.tbl.tbl;
  }

  for (const [dayKey, payload] of Object.entries(days || {})) {
    if (isValidDayKey(dayKey) && payload && typeof payload === 'object') {
      next.days[dayKey] = payload;
    }
  }

  return next;
}

export interface AppTimeoutError extends Error {
  code: 'app/timeout';
}

export function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label = 'operación'
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(
        `Tiempo de espera agotado (${Math.round(ms / 1000)}s) al completar: ${label}.`
      ) as AppTimeoutError;
      err.code = 'app/timeout';
      reject(err);
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export function isHostAuthorized(
  hostname: string,
  authorizedDomains: readonly string[]
): boolean {
  const host = String(hostname || '').trim().toLowerCase();
  if (!host || !Array.isArray(authorizedDomains) || authorizedDomains.length === 0) {
    return false;
  }
  return authorizedDomains.some((raw) => {
    const dom = String(raw || '').trim().toLowerCase();
    if (!dom) return false;
    return host === dom || host.endsWith('.' + dom);
  });
}

export function buildFirebaseAuthSettingsUrl(projectId: string): string {
  const pid = encodeURIComponent(String(projectId || '').trim());
  return `https://console.firebase.google.com/project/${pid}/authentication/settings`;
}

function extractErrorDetails(err: unknown): { code: string; msg: string } {
  let code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  let msg = err instanceof Error ? err.message : String(err ?? '');

  if (msg.startsWith('{') && msg.includes('"error"')) {
    try {
      const parsed = JSON.parse(msg) as { error?: unknown; code?: unknown };
      if (typeof parsed.error === 'string' && parsed.error) {
        msg = parsed.error;
      }
      if (!code && typeof parsed.code === 'string') {
        code = parsed.code;
      }
    } catch {
      // Keep raw message if not valid JSON
    }
  }
  return { code, msg };
}

export function isRecoverableFirestoreError(err: unknown): boolean {
  const details = extractErrorDetails(err);
  const code = details.code.toLowerCase();
  const msg = details.msg.toLowerCase();

  if (
    msg.includes('cuenta verificada de google') ||
    msg.includes('correo verificado') ||
    code.startsWith('auth/')
  ) {
    return false;
  }

  return (
    code === 'app/timeout' ||
    code === 'unavailable' ||
    code === 'deadline-exceeded' ||
    code === 'failed-precondition' ||
    code === 'cancelled' ||
    code === 'aborted' ||
    code === 'resource-exhausted' ||
    msg.includes('tiempo de espera agotado') ||
    msg.includes('currently unavailable') ||
    msg.includes('client is offline') ||
    msg.includes('failed to get document') ||
    msg.includes('network') ||
    msg.includes('requires an index') ||
    msg.includes('quota')
  );
}

export function formatAuthError(err: unknown): string {
  const { code, msg } = extractErrorDetails(err);
  const lowMsg = msg.toLowerCase();

  if (code === 'app/timeout' || lowMsg.includes('tiempo de espera agotado')) {
    return 'La conexión con Google o la nube tardó demasiado en responder. Verifica tu red e inténtalo de nuevo.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Inicio de sesión cancelado. Vuelve a intentarlo cuando quieras.';
  }
  if (code === 'auth/popup-blocked') {
    return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes o abre la app en una pestaña independiente e intenta de nuevo.';
  }
  if (code === 'auth/operation-not-supported-in-this-environment') {
    return 'Este navegador o vista embebida restringe la ventana de Google. Abre el enlace directamente en Chrome o Safari e inténtalo de nuevo.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host =
      typeof window !== 'undefined' && window.location && window.location.hostname
        ? window.location.hostname
        : '';
    return host
      ? `El dominio "${host}" aún no está autorizado en Firebase Auth. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains.`
      : 'Este dominio aún no está autorizado en Firebase Auth. Agrégalo en Authorized Domains.';
  }
  if (
    code === 'auth/network-request-failed' ||
    code === 'unavailable' ||
    lowMsg.includes('currently unavailable') ||
    lowMsg.includes('client is offline')
  ) {
    return 'Sin conexión de red para contactar a Google o la nube. Verifica tu conexión o continúa en modo navegador.';
  }
  if (code === 'permission-denied' || msg.includes('Missing or insufficient permissions')) {
    return 'Permisos insuficientes en Firestore. Verifica que tu cuenta de Google esté verificada.';
  }
  if (code === 'resource-exhausted' || lowMsg.includes('quota')) {
    return 'Se alcanzó temporalmente la cuota de Firestore. Tus cambios quedan guardados localmente.';
  }
  return msg || 'No se pudo completar la operación con Google.';
}
