export type GoalDirection = 'up' | 'down';
export type GoalStatus = 'En curso' | 'Próximo' | 'Logrado' | 'Pausado';
export type NutritionDayType = 'doble' | 'unica' | 'descanso';

export interface TrainingGoal {
  id: string;
  cat: string;
  title: string;
  dir: GoalDirection;
  base: number;
  cur: number;
  target: number;
  unit: string;
  horizon: string;
  status: GoalStatus;
  notes: string;
}

export function calcBmi(weightKg: number, heightM: number): number {
  const w = Number(weightKg);
  const h = Number(heightM);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return 0;
  return Math.round((w / (h * h)) * 10) / 10;
}

export function calcCycleWeek(
  startDateIso: string,
  currentDateIso: string,
  totalWeeks: number
): number {
  const maxW = Math.max(1, Math.round(Number(totalWeeks) || 12));
  const parseLocal = (iso: string): number => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '').trim());
    if (!m) return Number.NaN;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  };
  const s = parseLocal(startDateIso);
  const c = parseLocal(currentDateIso);
  if (!Number.isFinite(s) || !Number.isFinite(c) || c < s) return 1;
  const diffDays = Math.floor((c - s) / 86400000);
  const week = Math.floor(diffDays / 7) + 1;
  return Math.max(1, Math.min(maxW, week));
}

export function legsPhaseForWeek(week: number): { code: 'A' | 'B' | 'C' | 'D'; label: string } {
  const w = Math.max(1, Math.round(Number(week) || 1));
  const idx = (w - 1) % 4;
  const phases: Array<{ code: 'A' | 'B' | 'C' | 'D'; label: string }> = [
    { code: 'A', label: 'Cuádriceps y Despegue Vertical' },
    { code: 'B', label: 'Isquiotibiales y Glúteos' },
    { code: 'C', label: 'Aductores y Estabilidad Unilateral' },
    { code: 'D', label: 'Gemelos, Tibiales y Pliometría Reactiva' },
  ];
  return phases[idx];
}

export function handstandPhaseForWeek(week: number): { idx: number; label: string } {
  const w = Math.max(1, Math.round(Number(week) || 1));
  if (w <= 4) return { idx: 0, label: 'Parada de Manos Normal (Recta)' };
  if (w <= 8) return { idx: 1, label: 'Parada de Manos Agrupada (Tuck)' };
  return { idx: 2, label: 'Parada de Manos en Pike (L invertida)' };
}

export function acroPhaseForWeek(week: number): { idx: number; label: string } {
  const w = Math.max(1, Math.round(Number(week) || 1));
  if (w <= 2) return { idx: 0, label: 'Mortal normal + 5 x 1 Flip Flap' };
  if (w <= 6) return { idx: 1, label: 'Mortal sin agrupe + 5 x 2 Flip Flaps' };
  if (w <= 10) return { idx: 2, label: 'Mortal carpado + 5 x 3 Flip Flaps' };
  return { idx: 3, label: 'Mortal sostenido + 5 x 4 Flip Flaps' };
}

export function calcGoalProgress(goal: Pick<TrainingGoal, 'dir' | 'base' | 'cur' | 'target' | 'status'>): number {
  if (goal.status === 'Logrado') return 100;
  const base = Number(goal.base);
  const cur = Number(goal.cur);
  const target = Number(goal.target);
  if (!Number.isFinite(base) || !Number.isFinite(cur) || !Number.isFinite(target)) return 0;

  if (goal.dir === 'down') {
    if (cur <= target) return 100;
    const span = base - target;
    if (span <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round(((base - cur) / span) * 100)));
  }

  if (cur >= target) return 100;
  const span = target - base;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((cur - base) / span) * 100)));
}

export function flexProtocolForDay(dayIdx: number): 'lateral' | 'frontal' {
  // dayIdx: 0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb
  return [1, 3, 5, 0].includes(dayIdx) ? 'lateral' : 'frontal';
}

export type ExerciseCategoryKey = 'push' | 'pull' | 'warm' | 'mob' | 'core' | 'rest';

export interface ExerciseCategoryTheme {
  key: ExerciseCategoryKey;
  label: string;
  cssVar: string;
}

export function classifyExerciseCategory(text: string): ExerciseCategoryTheme {
  const s = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/descanso|recuperacion|suave|pausa/.test(s)) {
    return { key: 'rest', label: 'Recuperación', cssVar: 'var(--cat-rest)' };
  }
  if (/calentamiento|activacion|articular|preparacion/.test(s)) {
    return { key: 'warm', label: 'Activación', cssVar: 'var(--cat-warm)' };
  }
  if (/movilidad|flexibilidad|estiramiento|enfriamiento|split|dormir/.test(s)) {
    return { key: 'mob', label: 'Movilidad', cssVar: 'var(--cat-mob)' };
  }
  if (/traccion|espalda|remo|dominada|bloque b|bloque principal b|biceps/.test(s)) {
    return { key: 'pull', label: 'Tracción / Técnica', cssVar: 'var(--cat-pull)' };
  }
  if (/empuje|hipertrofia|bloque a|bloque principal a|tren superior|pecho|hombro/.test(s)) {
    return { key: 'push', label: 'Empuje / Fuerza', cssVar: 'var(--cat-push)' };
  }
  if (/tecnica|complemento/.test(s)) {
    return { key: 'pull', label: 'Tracción / Técnica', cssVar: 'var(--cat-pull)' };
  }
  if (/core|abdomen|estabilidad|resistencia|metabolico|cardio|pierna|tren inferior|personal|antropometria/.test(s)) {
    return { key: 'core', label: 'Core / Base', cssVar: 'var(--cat-core)' };
  }
  if (/fuerza/.test(s)) {
    return { key: 'push', label: 'Empuje / Fuerza', cssVar: 'var(--cat-push)' };
  }
  return { key: 'push', label: 'Entrenamiento', cssVar: 'var(--cat-push)' };
}

export function splitExerciseSpec(rawText: string): { name: string; spec: string } {
  const raw = String(rawText || '').trim();
  const match = /^(.*?)\s*\(([^()]+)\)\s*$/.exec(raw);
  if (!match) return { name: raw, spec: '' };
  const candidateSpec = match[2].trim();
  if (/\d/.test(candidateSpec)) {
    return { name: match[1].trim(), spec: candidateSpec };
  }
  return { name: raw, spec: '' };
}

export interface AuditRowLike {
  base?: string;
  s2?: string;
  s4?: string;
  s6?: string;
  s8?: string;
  s10?: string;
  meta?: string;
}

export interface AuditVisualStatus {
  tone: 'ok' | 'warn' | 'idle';
  label: string;
  latestLabel: string;
  latestValue: string;
  filledCount: number;
}

export function summarizeAuditRow(row: AuditRowLike): AuditVisualStatus {
  const checkpoints: Array<[string, string]> = [
    ['Sem 10', String(row.s10 || '').trim()],
    ['Sem 8', String(row.s8 || '').trim()],
    ['Sem 6', String(row.s6 || '').trim()],
    ['Sem 4', String(row.s4 || '').trim()],
    ['Sem 2', String(row.s2 || '').trim()],
  ];
  const baseVal = String(row.base || '').trim();
  const filledCheckpoints = checkpoints.filter(([, v]) => v.length > 0);
  const latest = filledCheckpoints[0] || (baseVal ? ['Base', baseVal] : ['', '']);
  const filledCount = filledCheckpoints.length + (baseVal ? 1 : 0);

  if (filledCheckpoints.length >= 2) {
    return {
      tone: 'ok',
      label: 'En seguimiento',
      latestLabel: latest[0],
      latestValue: latest[1],
      filledCount,
    };
  }
  if (filledCount >= 1) {
    return {
      tone: 'warn',
      label: filledCheckpoints.length === 1 ? 'Primer registro' : 'Base fijada',
      latestLabel: latest[0],
      latestValue: latest[1],
      filledCount,
    };
  }
  return {
    tone: 'idle',
    label: 'Sin registrar',
    latestLabel: '',
    latestValue: '—',
    filledCount: 0,
  };
}

