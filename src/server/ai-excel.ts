import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  extractWorkbookFromBuffer,
  parseDelimitedTextToWorkbook,
  normalizeAiImportPlan,
  cleanCellText,
  type AiImportTarget,
  type NormalizedAiImportPlan,
  type ParsedWorkbookData,
} from '../utils/ai-import';

const MAX_DECODED_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_RAW_TEXT_CHARS = 80_000;
const ALLOWED_EXT_RE = /\.(xlsx|xls|csv|tsv|txt)$/i;

export interface AnalyzeExcelRequest {
  fileName?: string;
  fileBase64?: string;
  rawText?: string;
  target?: AiImportTarget;
  instructions?: string;
  existingTables?: Array<{
    key: string;
    name: string;
    columns: Array<{ key: string; label: string }>;
  }>;
}

export interface AnalyzeExcelResponse {
  workbook: {
    fileName: string;
    sheetCount: number;
    totalRows: number;
    sheets: Array<{ name: string; headers: string[]; totalRows: number; truncated: boolean }>;
  };
  plan: NormalizedAiImportPlan;
}

export class AiServiceError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AiServiceError(
      503,
      'La clave de Gemini API no está configurada en el servidor. Configura GEMINI_API_KEY en Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildWorkbookPromptText(wb: ParsedWorkbookData): string {
  const parts: string[] = [`Archivo: ${wb.fileName} (${wb.sheets.length} hojas, ${wb.totalRows} filas totales)`];
  for (const sheet of wb.sheets) {
    parts.push(`\n--- HOJA: "${sheet.name}" (${sheet.totalRows} filas${sheet.truncated ? ', primeras 200 mostradas' : ''}) ---`);
    parts.push(`Columnas: ${sheet.headers.join(' | ')}`);
    const maxSample = Math.min(sheet.rows.length, 150);
    for (let i = 0; i < maxSample; i++) {
      parts.push(`F${i + 1}: ${sheet.rows[i].join(' | ')}`);
    }
  }
  return parts.join('\n').slice(0, 65_000);
}

const IMPORT_PLAN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Resumen claro en español (1-2 frases) de los datos comprendidos del Excel y dónde se mapearán en Grimorio.',
    },
    biblioteca: {
      type: Type.ARRAY,
      description: 'Elementos de biblioteca detectados (libros, audiolibros, series, mangas o anime).',
      items: {
        type: Type.OBJECT,
        properties: {
          category: {
            type: Type.STRING,
            description: 'Uno de: libros, audiolibros, series, mangas, anime',
          },
          title: { type: Type.STRING },
          author: { type: Type.STRING },
          total: { type: Type.INTEGER },
          done: { type: Type.INTEGER },
          status: { type: Type.STRING },
          phase: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['category', 'title'],
      },
    },
    tables: {
      type: Type.ARRAY,
      description: 'Tablas estructuradas para la Base de datos de Grimorio (puede apuntar a una tabla existente o crear una nueva).',
      items: {
        type: Type.OBJECT,
        properties: {
          targetKey: {
            type: Type.STRING,
            description: 'Clave slug en minúsculas y guiones bajos. Usa la clave de una tabla existente si coincide, o crea una nueva.',
          },
          name: { type: Type.STRING },
          group: { type: Type.STRING },
          columns: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING },
                label: { type: Type.STRING },
                type: {
                  type: Type.STRING,
                  description: 'Tipo de columna: t (texto), n (número), s (select/estado), p (porcentaje 0-100)',
                },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['key', 'label', 'type'],
            },
          },
          rows: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                cells: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: { type: Type.STRING },
                      value: { type: Type.STRING },
                    },
                    required: ['key', 'value'],
                  },
                },
              },
              required: ['cells'],
            },
          },
        },
        required: ['targetKey', 'name', 'columns', 'rows'],
      },
    },
    habits: {
      type: Type.ARRAY,
      description: 'Hábitos diarios detectados para Registro de hoy.',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
        },
        required: ['name'],
      },
    },
    counters: {
      type: Type.ARRAY,
      description: 'Contadores diarios numéricos detectados (ej. vasos de agua, bloques de estudio).',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
        },
        required: ['name'],
      },
    },
    routines: {
      type: Type.ARRAY,
      description: 'Rutinas programadas con horario y días (0=Dom, 1=Lun..6=Sab).',
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          time: { type: Type.STRING, description: 'Formato HH:MM de 24h' },
          days: { type: Type.ARRAY, items: { type: Type.INTEGER } },
          durationMin: { type: Type.INTEGER },
        },
        required: ['name'],
      },
    },
    training: {
      type: Type.OBJECT,
      description: 'Solo incluir si el archivo contiene un plan de entrenamiento, ejercicios, metas físicas o horario semanal.',
      properties: {
        cycleName: { type: Type.STRING },
        subtitle: { type: Type.STRING },
        goals: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              cat: { type: Type.STRING },
              title: { type: Type.STRING },
              dir: { type: Type.STRING, description: 'up o down' },
              base: { type: Type.NUMBER },
              cur: { type: Type.NUMBER },
              target: { type: Type.NUMBER },
              unit: { type: Type.STRING },
              horizon: { type: Type.STRING },
              status: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: ['title'],
          },
        },
        weekPlan: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              d: { type: Type.INTEGER, description: '0=Dom, 1=Lun, 2=Mar, 3=Mie, 4=Jue, 5=Vie, 6=Sab' },
              morning: { type: Type.STRING },
              night: { type: Type.STRING },
              sleep: { type: Type.STRING },
              nutType: { type: Type.STRING, description: 'doble, unica o descanso' },
              rest: { type: Type.BOOLEAN },
            },
            required: ['d'],
          },
        },
        protocols: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              cat: { type: Type.STRING },
              title: { type: Type.STRING },
              meta: { type: Type.STRING },
              zones: { type: Type.STRING },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    n: { type: Type.STRING },
                    rx: { type: Type.STRING },
                    rest: { type: Type.STRING },
                    cue: { type: Type.STRING },
                  },
                  required: ['n'],
                },
              },
            },
            required: ['title', 'items'],
          },
        },
      },
    },
  },
  required: ['summary'],
};

export async function analyzeSpreadsheetWithGemini(
  req: AnalyzeExcelRequest
): Promise<AnalyzeExcelResponse> {
  const fileBase64 = typeof req.fileBase64 === 'string' ? req.fileBase64.trim() : '';
  const rawText = typeof req.rawText === 'string' ? req.rawText.trim() : '';
  const fileName = cleanCellText(req.fileName || 'tabla.xlsx').slice(0, 120) || 'tabla.xlsx';
  const target: AiImportTarget =
    req.target === 'tablas' ||
    req.target === 'biblioteca' ||
    req.target === 'entrenamiento' ||
    req.target === 'habitos'
      ? req.target
      : 'auto';
  const instructions = cleanCellText(req.instructions || '').slice(0, 800);

  if (!fileBase64 && !rawText) {
    throw new AiServiceError(
      400,
      'Adjunta un archivo de Excel (.xlsx, .xls, .csv) o pega una tabla de datos para analizar.'
    );
  }

  let workbook: ParsedWorkbookData;
  if (fileBase64) {
    if (!ALLOWED_EXT_RE.test(fileName)) {
      throw new AiServiceError(
        400,
        'Formato de archivo no compatible. Usa archivos .xlsx, .xls, .csv o .tsv.'
      );
    }
    const pureB64 = fileBase64.includes(',') ? fileBase64.split(',').pop() || '' : fileBase64;
    const buf = Buffer.from(pureB64, 'base64');
    if (!buf.length || buf.length > MAX_DECODED_BYTES) {
      throw new AiServiceError(400, 'El archivo está vacío o supera el límite de 5 MB.');
    }
    try {
      workbook = extractWorkbookFromBuffer(buf, fileName);
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      throw new AiServiceError(
        400,
        detail && /xls|zip|tamaño/i.test(detail)
          ? detail
          : 'No se pudo leer el archivo de Excel. Verifica que esté en formato .xlsx o .csv y no protegido con contraseña.'
      );
    }
  } else {
    if (rawText.length > MAX_RAW_TEXT_CHARS) {
      throw new AiServiceError(400, 'El texto pegado supera el tamaño máximo permitido.');
    }
    workbook = parseDelimitedTextToWorkbook(rawText, 'tabla_pegada.csv');
  }

  if (workbook.sheets.length === 0) {
    throw new AiServiceError(
      400,
      'No se encontraron columnas ni filas con datos legibles en el archivo.'
    );
  }

  const existingTables = Array.isArray(req.existingTables)
    ? req.existingTables.slice(0, 20).map((t) => ({
        key: cleanCellText(t.key).slice(0, 40),
        name: cleanCellText(t.name).slice(0, 60),
        columns: Array.isArray(t.columns)
          ? t.columns.slice(0, 14).map((c) => `${cleanCellText(c.key)} (${cleanCellText(c.label)})`)
          : [],
      }))
    : [];

  const targetGuide: Record<AiImportTarget, string> = {
    auto: 'Detecta automáticamente a qué secciones de Grimorio corresponde cada hoja o bloque (biblioteca, tablas de base de datos, entrenamiento, hábitos/rutinas).',
    tablas: 'Prioriza importar todo como tablas estructuradas en "tables" (reutilizando una tabla existente si coincide o creando una nueva).',
    biblioteca: 'Prioriza importar los títulos en "biblioteca" clasificando cada uno en libros, audiolibros, series, mangas o anime.',
    entrenamiento: 'Prioriza extraer el plan de entrenamiento en "training" (cycleName, goals, weekPlan, protocols).',
    habitos: 'Prioriza extraer hábitos diarios ("habits"), contadores ("counters") y rutinas programadas ("routines").',
  };

  const systemInstruction = [
    'Eres el Asistente de Importación Inteligente de Grimorio.',
    'Tu trabajo es comprender archivos de Excel, CSV o tablas pegadas y mapearlos de forma limpia y fiel a los campos estructurados de Grimorio.',
    'Reglas obligatorias:',
    '1. Nunca inventes filas ni datos que no estén en la tabla proporcionada.',
    '2. No uses emojis en ningún texto.',
    '3. Responde siempre en español claro y conciso.',
    '4. Cuando generes "tables", usa exactamente las claves de "columns" dentro de cada "cells: [{ key, value }]" de "rows".',
    '5. Si una hoja corresponde a libros, audiolibros, series, mangas o anime, mapea a "biblioteca".',
    '6. Si una hoja corresponde a ejercicios, bloques semanales, metas físicas o protocolos deportivos, mapea a "training".',
    '7. Si una hoja corresponde a proyectos, cursos, finanzas, habilidades, inventario u otros registros tabulares, mapea a "tables" (y reutiliza el targetKey de una tabla existente si coincide semánticamente).',
    '8. Preserva todas las filas útiles de la hoja sin omitir registros.',
  ].join('\n');

  const promptParts = [
    `Modo seleccionado por el usuario: ${target} — ${targetGuide[target]}`,
    instructions ? `Instrucciones adicionales del usuario: ${instructions}` : '',
    existingTables.length
      ? `Tablas existentes en el perfil actual de Grimorio:\n${existingTables
          .map((t) => `- ${t.key} ("${t.name}"): ${t.columns.join(', ')}`)
          .join('\n')}`
      : '',
    `Contenido extraído de la hoja de cálculo:\n${buildWorkbookPromptText(workbook)}`,
  ].filter(Boolean);

  const ai = getAiClient();
  let responseText = '';
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: promptParts.join('\n\n'),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: IMPORT_PLAN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    responseText = (response.text || '').trim();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status) || 502
        : 502;
    if (status === 403 || status === 400 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      throw new AiServiceError(
        status === 400 ? 400 : 403,
        'No se pudo autenticar con Gemini API. Verifica tu clave en Settings > Secrets.'
      );
    }
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      throw new AiServiceError(
        429,
        'Se alcanzó temporalmente el límite de cuota de Gemini API. Inténtalo de nuevo en unos momentos.'
      );
    }
    throw new AiServiceError(
      502,
      `El asistente de IA no pudo procesar la tabla en este momento: ${msg.slice(0, 180)}`
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(responseText || '{}');
  } catch {
    throw new AiServiceError(
      502,
      'La respuesta estructurada del asistente no pudo interpretarse. Intenta de nuevo.'
    );
  }

  const plan = normalizeAiImportPlan(parsedJson);
  return {
    workbook: {
      fileName: workbook.fileName,
      sheetCount: workbook.sheets.length,
      totalRows: workbook.totalRows,
      sheets: workbook.sheets.map((s) => ({
        name: s.name,
        headers: s.headers,
        totalRows: s.totalRows,
        truncated: s.truncated,
      })),
    },
    plan,
  };
}
