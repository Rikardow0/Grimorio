export type StarterPreset = 'blank' | 'strength' | 'calisthenics' | 'endurance' | 'mobility';

export interface CustomPlanInput {
  name: string;
  subtitle?: string;
  preset: StarterPreset;
  startDate: string;
  weeks: number;
  activeDays: number[]; // 0=Dom, 1=Lun ... 6=Sab
  useMorning: boolean;
  morningSlot?: string;
  useNight: boolean;
  nightSlot?: string;
  useSleep: boolean;
  sleepSlot?: string;
  weightKg?: number;
  heightM?: number;
  targetKg?: number;
  dailyKcal?: number;
}

export interface BuiltProtocolItem {
  id: string;
  n: string;
  rx: string;
  rest: string;
  cue: string;
  media?: string;
}

export interface BuiltProtocol {
  id: string;
  cat: string;
  title: string;
  meta: string;
  zones: string;
  media?: string;
  items: BuiltProtocolItem[];
}

export interface BuiltTrainingCycle {
  id: string;
  name: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  weeks: number;
  manualWeek: number;
  customBuilt: boolean;
  profile: {
    heightM: number;
    weightKg: number;
    annualTargetKg: number;
    cycleGainTarget: string;
    morningSlot: string;
    nightSlot: string;
    equipment: string;
    restRule: string;
  };
  goals: Array<{
    id: string;
    cat: string;
    title: string;
    dir: 'up' | 'down';
    base: number;
    cur: number;
    target: number;
    unit: string;
    horizon: string;
    status: string;
    notes: string;
  }>;
  weekPlan: Array<{
    d: number;
    morning: string;
    night: string;
    sleep: string;
    nutType: string;
    mProts: string[];
    nProts: string[];
    sProts: string[];
    rest?: boolean;
  }>;
  macro: Array<{
    id: string;
    sem: string;
    dates: string;
    hs: string;
    acro: string;
    camp: string;
    legs: string;
  }>;
  protocols: BuiltProtocol[];
  nutritionDays: Array<{
    id: string;
    type: string;
    label: string;
    sub: string;
    kcal: number;
    p: number;
    c: number;
    g: number;
    strat: string;
  }>;
  calorieLadder: Array<{
    id: string;
    kg: number;
    tag: string;
    kcal: number;
    p: number;
    c: number;
    g: number;
    fase: string;
  }>;
  audit: Array<{
    id: string;
    ind: string;
    base: string;
    s2: string;
    s4: string;
    s6: string;
    s8: string;
    s10: string;
    meta: string;
  }>;
}

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function addWeeksIso(startIso: string, weeks: number): string {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(startIso) ? startIso : '2026-12-08';
  const d = new Date(`${base}T12:00:00`);
  if (Number.isNaN(d.getTime())) return base;
  d.setDate(d.getDate() + weeks * 7);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function isLibraryItemCompleted(status: string | undefined): boolean {
  const s = String(status || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
  return s === 'completado' || s === 'terminado' || s === 'finalizado';
}

export function filterVisibleLibraryItems<T extends { x?: { s?: string } }>(
  items: T[],
  hideCompleted: boolean
): { visible: T[]; hiddenCount: number } {
  if (!hideCompleted) return { visible: items, hiddenCount: 0 };
  const visible: T[] = [];
  let hiddenCount = 0;
  for (const item of items) {
    if (isLibraryItemCompleted(item.x?.s)) {
      hiddenCount++;
    } else {
      visible.push(item);
    }
  }
  return { visible, hiddenCount };
}

function presetProtocols(preset: StarterPreset, useMorning: boolean, useNight: boolean, useSleep: boolean): {
  protocols: BuiltProtocol[];
  mIds: string[];
  nIds: string[];
  sIds: string[];
  morningLabel: string;
  nightLabel: string;
  sleepLabel: string;
} {
  const protocols: BuiltProtocol[] = [];
  const mIds: string[] = [];
  const nIds: string[] = [];
  const sIds: string[] = [];

  if (preset === 'blank') {
    if (useMorning) {
      protocols.push({
        id: 'p_morning',
        cat: 'Bloque Mañana',
        title: 'Mi bloque de mañana',
        meta: 'Configurable desde cero',
        zones: 'Añade tus ejercicios y referencias visuales.',
        items: [],
      });
      mIds.push('p_morning');
    }
    if (useNight) {
      protocols.push({
        id: 'p_night',
        cat: 'Bloque Principal',
        title: 'Mi bloque de tarde / noche',
        meta: 'Configurable desde cero',
        zones: 'Añade tus ejercicios y referencias visuales.',
        items: [],
      });
      nIds.push('p_night');
    }
    if (useSleep) {
      protocols.push({
        id: 'p_close',
        cat: 'Movilidad',
        title: 'Mi cierre y estiramiento',
        meta: 'Configurable desde cero',
        zones: 'Añade ejercicios de recuperación o movilidad.',
        items: [],
      });
      sIds.push('p_close');
    }
    if (!protocols.length) {
      protocols.push({
        id: 'p_main',
        cat: 'General',
        title: 'Mi rutina principal',
        meta: 'Configurable desde cero',
        zones: 'Añade tus propios ejercicios.',
        items: [],
      });
      mIds.push('p_main');
    }
    return {
      protocols,
      mIds,
      nIds,
      sIds,
      morningLabel: useMorning ? 'Bloque personalizado (añade tus ejercicios)' : 'Libre',
      nightLabel: useNight ? 'Sesión principal (añade tus ejercicios)' : 'Libre',
      sleepLabel: useSleep ? 'Movilidad / cierre (opcional)' : '',
    };
  }

  const starterMap: Record<Exclude<StarterPreset, 'blank'>, { m: BuiltProtocol; n: BuiltProtocol; s: BuiltProtocol }> = {
    strength: {
      m: {
        id: 'p_str_m',
        cat: 'Empuje / Fuerza',
        title: 'Fuerza Base',
        meta: 'Sesión principal',
        zones: 'Compuestos multiarticulares con sobrecarga progresiva.',
        items: [
          { id: 'sm1', n: 'Calentamiento articular de hombros', rx: '3 min', rest: '—', cue: 'Círculos amplios y activación escapular.', media: './assets/motion/shoulder-scapula.svg' },
          { id: 'sm2', n: 'Press o empuje principal', rx: '4 x 8-10', rest: '90 s', cue: 'Bajada controlada y empuje estable.', media: './assets/motion/planche-pushup.svg' },
          { id: 'sm3', n: 'Tracción o remo controlado', rx: '4 x 8-12', rest: '90 s', cue: 'Pausa breve retrayendo escápulas.', media: './assets/motion/inverted-row.svg' },
        ],
      },
      n: {
        id: 'p_str_n',
        cat: 'Piernas y Core',
        title: 'Tren Inferior y Core',
        meta: 'Complemento',
        zones: 'Estabilidad unilateral y zona media.',
        items: [
          { id: 'sn1', n: 'Sentadilla controlada', rx: '4 x 10', rest: '75 s', cue: 'Profundidad cómoda y rodillas alineadas.', media: './assets/motion/lower-squat.svg' },
          { id: 'sn2', n: 'Plancha hueca isométrica', rx: '3 x 35 s', rest: '45 s', cue: 'Zona lumbar estable y respiración fluida.', media: './assets/motion/hollow-core.svg' },
        ],
      },
      s: {
        id: 'p_str_s',
        cat: 'Movilidad',
        title: 'Descarga y Movilidad',
        meta: '5 min',
        zones: 'Cadera, espalda y respiración.',
        items: [
          { id: 'ss1', n: 'Estiramiento y apertura suave', rx: '5 min', rest: '—', cue: 'Exhalaciones lentas sin rebotes.', media: './assets/motion/split-flex.svg' },
        ],
      },
    },
    calisthenics: {
      m: {
        id: 'p_cal_m',
        cat: 'Empuje / Fuerza',
        title: 'Calistenia y Control Corporal',
        meta: 'Peso corporal',
        zones: 'Muñecas, empuje vertical y tracción.',
        items: [
          { id: 'cm1', n: 'Movilidad de muñecas y escápulas', rx: '2 min', rest: '—', cue: 'Balanceos suaves preparando apoyos.', media: './assets/motion/wrist-mobility.svg' },
          { id: 'cm2', n: 'Pike Push-ups progresivos', rx: '4 x 6-10', rest: '75 s', cue: 'Cadera alta y control en la bajada.', media: './assets/motion/pike-pushup.svg' },
          { id: 'cm3', n: 'Fondos controlados en soporte', rx: '3 x 10', rest: '60 s', cue: 'Bloqueo completo arriba.', media: './assets/motion/chair-dips.svg' },
        ],
      },
      n: {
        id: 'p_cal_n',
        cat: 'Técnica',
        title: 'Equilibrio y Core',
        meta: 'Técnica',
        zones: 'Línea corporal y control isométrico.',
        items: [
          { id: 'cn1', n: 'Equilibrio invertido asistido', rx: '4 x 25 s', rest: '60 s', cue: 'Empuje activo desde los hombros.', media: './assets/motion/wall-handstand.svg' },
          { id: 'cn2', n: 'Compresión en V controlada', rx: '3 x 12', rest: '45 s', cue: 'Elevación limpia sin balanceo.', media: './assets/motion/v-up-core.svg' },
        ],
      },
      s: {
        id: 'p_cal_s',
        cat: 'Movilidad',
        title: 'Flexibilidad de Cierre',
        meta: '5 min',
        zones: 'Aductores e isquiotibiales.',
        items: [
          { id: 'cs1', n: 'Apertura progresiva con respiración', rx: '5 min', rest: '—', cue: 'Relajar tensión en cada exhalación.', media: './assets/motion/split-flex.svg' },
        ],
      },
    },
    endurance: {
      m: {
        id: 'p_end_m',
        cat: 'Activación',
        title: 'Activación y Zancada',
        meta: 'Cardio base',
        zones: 'Tobillos, cadera y economía de carrera.',
        items: [
          { id: 'em1', n: 'Movilidad de tobillos y rodillas', rx: '2 min', rest: '—', cue: 'Empujes suaves sobre la punta del pie.', media: './assets/motion/ankle-knee.svg' },
          { id: 'em2', n: 'Rebotes elásticos ligeros', rx: '3 x 20', rest: '45 s', cue: 'Contacto breve y postura alta.', media: './assets/motion/plyo-pogo.svg' },
        ],
      },
      n: {
        id: 'p_end_n',
        cat: 'Resistencia',
        title: 'Sesión Aeróbica Continua',
        meta: '30-45 min',
        zones: 'Capacidad aeróbica y ritmo constante.',
        items: [
          { id: 'en1', n: 'Rodaje continuo / Ciclismo Zona 2', rx: '35 min', rest: '—', cue: 'Ritmo sostenible que permita hablar.', media: './assets/motion/cycling-cardio.svg' },
          { id: 'en2', n: 'Puente de glúteo preventivo', rx: '3 x 15', rest: '40 s', cue: 'Pausa de 2 s arriba.', media: './assets/motion/glute-bridge.svg' },
        ],
      },
      s: {
        id: 'p_end_s',
        cat: 'Movilidad',
        title: 'Descarga de Piernas',
        meta: '5 min',
        zones: 'Gemelos, cadera e isquiotibiales.',
        items: [
          { id: 'es1', n: 'Balanceos y apertura suave de cadera', rx: '5 min', rest: '—', cue: 'Soltar tensión post-sesión.', media: './assets/motion/hip-mobility.svg' },
        ],
      },
    },
    mobility: {
      m: {
        id: 'p_mob_m',
        cat: 'Movilidad',
        title: 'Movilidad Articular Diaria',
        meta: '15 min',
        zones: 'Columna, hombros y cadera.',
        items: [
          { id: 'mm1', n: 'Círculos escapulares y hombros', rx: '3 min', rest: '—', cue: 'Rango amplio sin dolor.', media: './assets/motion/shoulder-scapula.svg' },
          { id: 'mm2', n: 'Cadera y balanceos controlados', rx: '4 min', rest: '—', cue: 'Fluidez en todos los planos.', media: './assets/motion/hip-mobility.svg' },
        ],
      },
      n: {
        id: 'p_mob_n',
        cat: 'Core',
        title: 'Estabilidad Suave',
        meta: '10 min',
        zones: 'Core profundo y postura.',
        items: [
          { id: 'mn1', n: 'Control de zona media', rx: '3 x 30 s', rest: '40 s', cue: 'Respiración abdominal constante.', media: './assets/motion/hollow-core.svg' },
        ],
      },
      s: {
        id: 'p_mob_s',
        cat: 'Movilidad',
        title: 'Relajación y Flexibilidad',
        meta: '8 min',
        zones: 'Descarga general antes de dormir.',
        items: [
          { id: 'ms1', n: 'Estiramiento pasivo guiado', rx: '8 min', rest: '—', cue: 'Inhala 4 s, exhala 6-8 s.', media: './assets/motion/split-flex.svg' },
        ],
      },
    },
  };

  const chosen = starterMap[preset];
  if (useMorning) {
    protocols.push(chosen.m);
    mIds.push(chosen.m.id);
  }
  if (useNight) {
    protocols.push(chosen.n);
    nIds.push(chosen.n.id);
  }
  if (useSleep) {
    protocols.push(chosen.s);
    sIds.push(chosen.s.id);
  }
  if (!protocols.length) {
    protocols.push(chosen.m);
    mIds.push(chosen.m.id);
  }

  return {
    protocols,
    mIds,
    nIds,
    sIds,
    morningLabel: useMorning ? chosen.m.title : 'Libre',
    nightLabel: useNight ? chosen.n.title : 'Libre',
    sleepLabel: useSleep ? chosen.s.title : '',
  };
}

export function buildCustomTrainingCycle(
  input: CustomPlanInput,
  idSuffix = 'custom'
): BuiltTrainingCycle {
  const weeks = Math.max(1, Math.min(52, Math.round(Number(input.weeks) || 8)));
  const startDate = /^\d{4}-\d{2}-\d{2}$/.test(input.startDate || '')
    ? input.startDate
    : '2026-12-08';
  const endDate = addWeeksIso(startDate, weeks);
  const name = (input.name || '').trim() || 'Mi Plan de Entrenamiento';
  const subtitle = (input.subtitle || '').trim() || `Plan personal configurable (${weeks} semanas)`;
  const activeSet = new Set(
    Array.isArray(input.activeDays) && input.activeDays.length ? input.activeDays : [1, 3, 5]
  );

  const useMorning = Boolean(input.useMorning || (!input.useNight && !input.useSleep));
  const useNight = Boolean(input.useNight);
  const useSleep = Boolean(input.useSleep);

  const built = presetProtocols(input.preset || 'blank', useMorning, useNight, useSleep);

  const weightKg = Number(input.weightKg) > 20 ? Number(input.weightKg) : 70;
  const heightM = Number(input.heightM) > 1 && Number(input.heightM) < 2.5 ? Number(input.heightM) : 1.72;
  const targetKg = Number(input.targetKg) > 20 ? Number(input.targetKg) : weightKg;
  const dailyKcal = Number(input.dailyKcal) >= 1000 ? Math.round(Number(input.dailyKcal)) : 2200;
  const protG = Math.round(weightKg * 1.8);
  const fatG = Math.round((dailyKcal * 0.27) / 9);
  const carbG = Math.max(80, Math.round((dailyKcal - protG * 4 - fatG * 9) / 4));

  const weekPlan = DAY_ORDER.map((d) => {
    const active = activeSet.has(d);
    if (!active) {
      return {
        d,
        morning: 'Descanso y recuperación',
        night: '',
        sleep: useSleep ? built.sleepLabel : '',
        nutType: 'descanso',
        mProts: [],
        nProts: [],
        sProts: useSleep ? built.sIds.slice() : [],
        rest: true,
      };
    }
    return {
      d,
      morning: built.morningLabel,
      night: built.nightLabel,
      sleep: built.sleepLabel,
      nutType: useMorning && useNight ? 'doble' : 'unica',
      mProts: built.mIds.slice(),
      nProts: built.nIds.slice(),
      sProts: built.sIds.slice(),
      rest: false,
    };
  });

  const blockSpan = Math.max(1, Math.ceil(weeks / 3));
  const macro = [
    { id: `mc1_${idSuffix}`, sem: `Sem 1 – ${Math.min(weeks, blockSpan)}`, dates: 'Fase 1', hs: 'Adaptación', acro: 'Técnica base', camp: 'Consistencia', legs: 'Progresión inicial' },
    { id: `mc2_${idSuffix}`, sem: `Sem ${Math.min(weeks, blockSpan + 1)} – ${Math.min(weeks, blockSpan * 2)}`, dates: 'Fase 2', hs: 'Volumen / carga', acro: 'Control', camp: 'Subir marcas', legs: 'Consolidación' },
    { id: `mc3_${idSuffix}`, sem: `Sem ${Math.min(weeks, blockSpan * 2 + 1)} – ${weeks}`, dates: 'Fase 3', hs: 'Pico y cierre', acro: 'Fluidez', camp: 'Meta del ciclo', legs: 'Evaluación final' },
  ];

  return {
    id: `plan-${idSuffix}`,
    name,
    subtitle,
    startDate,
    endDate,
    weeks,
    manualWeek: 0,
    customBuilt: true,
    profile: {
      heightM,
      weightKg,
      annualTargetKg: targetKg,
      cycleGainTarget: targetKg === weightKg ? 'Mantenimiento / recomposición' : `Meta: ${targetKg} kg`,
      morningSlot: (input.morningSlot || '').trim() || 'Mañana (configurable)',
      nightSlot: (input.nightSlot || '').trim() || 'Tarde / Noche (configurable)',
      equipment: 'Configurable según tu espacio y material disponible.',
      restRule: 'Días sin marcar en tu calendario semanal quedan como recuperación.',
    },
    goals: [],
    weekPlan,
    macro,
    protocols: built.protocols,
    nutritionDays: [
      { id: `nd1_${idSuffix}`, type: 'doble', label: 'Día de alta demanda', sub: 'Doble sesión', kcal: dailyKcal + 200, p: protG, c: carbG + 50, g: fatG, strat: 'Prioriza carbohidratos alrededor del entrenamiento.' },
      { id: `nd2_${idSuffix}`, type: 'unica', label: 'Día de entrenamiento', sub: 'Sesión principal', kcal: dailyKcal, p: protG, c: carbG, g: fatG, strat: 'Proteína repartida y buena hidratación.' },
      { id: `nd3_${idSuffix}`, type: 'descanso', label: 'Día de recuperación', sub: 'Descanso activo', kcal: Math.max(1400, dailyKcal - 150), p: protG, c: Math.max(80, carbG - 35), g: fatG, strat: 'Mantén proteína alta para recuperar.' },
    ],
    calorieLadder: [
      { id: `cl1_${idSuffix}`, kg: weightKg, tag: 'Inicio', kcal: dailyKcal, p: protG, c: carbG, g: fatG, fase: 'Fase inicial' },
    ],
    audit: [
      { id: `au1_${idSuffix}`, ind: 'Adherencia semanal (%)', base: '0%', s2: '', s4: '', s6: '', s8: '', s10: '', meta: '85%+' },
    ],
  };
}
