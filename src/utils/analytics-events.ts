export const ANALYTICS_ORIGIN = 'NoMuchedumbre';

export type AnalyticsEventParams = Record<string, string | number | boolean>;

export interface ClassifiedAnalyticsEvent {
  name: 'elemento_creado' | 'elemento_modificado';
  params: {
    modulo: string;
    accion: string;
    origen: string;
  };
}

function norm(value: string): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function sanitizeAnalyticsEventName(name: string): string {
  const cleaned = norm(name)
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!cleaned) return 'evento_app';
  return /^[a-z]/.test(cleaned) ? cleaned : `e_${cleaned}`.slice(0, 40);
}

export function sanitizeAnalyticsParams(
  params?: Record<string, unknown>
): AnalyticsEventParams {
  const out: AnalyticsEventParams = {};
  if (!params || typeof params !== 'object') return out;
  for (const [k, v] of Object.entries(params)) {
    const key = sanitizeAnalyticsEventName(k);
    if (!key) continue;
    if (typeof v === 'string') {
      out[key] = v.slice(0, 100);
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = v;
    } else if (typeof v === 'boolean') {
      out[key] = v;
    }
  }
  return out;
}

/**
 * Maps Grimorio's Spanish activity log entries into privacy-safe GA4 create/modify events
 * without sending private titles, notes, or personal data.
 */
export function classifyGrimorioLogEvent(
  logMessage: string,
  fallbackModule = 'general'
): ClassifiedAnalyticsEvent | null {
  const txt = norm(logMessage);
  if (!txt) return null;

  let modulo = sanitizeAnalyticsEventName(fallbackModule);
  if (/^entrenamiento\b|^ejercicio\b/.test(txt)) modulo = 'entrenamiento';
  else if (/^libros\b|^audiolibros\b|^series\b|^mangas\b|^anime\b|^biblioteca\b/.test(txt)) modulo = 'biblioteca';
  else if (/^rutina|^habito|^consumo/.test(txt)) modulo = 'rutinas_habitos';
  else if (/^letra|^estudio/.test(txt)) modulo = 'estudio_lirico';
  else if (/^investigacion/.test(txt)) modulo = 'investigacion';
  else if (/^base de datos|^datos\b|^tabla|^fila|^columna/.test(txt)) modulo = 'base_datos';
  else if (/^planeacion|^mes\b|^hito|^panel\b/.test(txt)) modulo = 'planeacion';
  else if (/^rol ia|^asistente ia/.test(txt)) modulo = 'asistente_ia';
  else if (/^perfil/.test(txt)) modulo = 'perfiles';

  // Skip pure deletions so create/modify metrics stay semantically accurate
  if (/\b(elimino|borro|quito)\b/.test(txt) && !/\b(creo|creado|creada|anadio|anadido|anadida|agrego|agregado|actualizo|edito|modifico|guardo)\b/.test(txt)) {
    return null;
  }

  const isCreate = /\b(creo|creado|creada|anadio|anadido|anadida|agrego|agregado|agregada|nuevo|nueva|registro|importo|duplico|sello|sellada)\b/.test(txt);
  return {
    name: isCreate ? 'elemento_creado' : 'elemento_modificado',
    params: {
      modulo,
      accion: isCreate ? 'crear' : 'modificar',
      origen: ANALYTICS_ORIGIN,
    },
  };
}
