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
