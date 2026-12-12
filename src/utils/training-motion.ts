export interface MotionGuide {
  id: string;
  label: string;
  category: string;
  file: string;
  hint: string;
}

export interface ExerciseMediaItem {
  id?: string;
  n?: string;
  sub?: string;
  rx?: string;
  rxLbl?: string;
  rest?: string;
  restLbl?: string;
  cue?: string;
  media?: string;
  mediaDisabled?: boolean;
}

export interface ExerciseProtocolLike {
  id?: string;
  title?: string;
  cat?: string;
  items?: ExerciseMediaItem[];
}

export interface TrainingCycleLike {
  protocols?: ExerciseProtocolLike[];
}

export const MOTION_CATALOG: MotionGuide[] = [
  { id: 'wrist-mobility', label: 'Muñecas en cuatro apoyos', category: 'Calentamiento', file: './assets/motion/wrist-mobility.svg', hint: 'Balanceos y carga articular de muñeca' },
  { id: 'elbow-lean', label: 'Inclinación en plancha (Lean)', category: 'Empuje', file: './assets/motion/elbow-lean.svg', hint: 'Codos bloqueados e inclinación frontal' },
  { id: 'shoulder-scapula', label: 'Hombros y escápulas', category: 'Calentamiento', file: './assets/motion/shoulder-scapula.svg', hint: 'Rotaciones amplias y empuje escapular' },
  { id: 'hollow-core', label: 'Plancha hueca / Hollow', category: 'Core', file: './assets/motion/hollow-core.svg', hint: 'Tensión lumbar y balanceo controlado' },
  { id: 'ankle-knee', label: 'Tobillos y rodillas', category: 'Calentamiento', file: './assets/motion/ankle-knee.svg', hint: 'Dorsiflexión y empujes de rodilla' },
  { id: 'hip-mobility', label: 'Cadera y balanceos', category: 'Movilidad', file: './assets/motion/hip-mobility.svg', hint: 'Balanceos frontales/laterales y patadas' },
  { id: 'glute-bridge', label: 'Puente de glúteo / Posterior', category: 'Piernas', file: './assets/motion/glute-bridge.svg', hint: 'Extensión de cadera e isquiotibiales' },
  { id: 'plyo-pogo', label: 'Saltos pogo / Pliometría', category: 'Activación', file: './assets/motion/plyo-pogo.svg', hint: 'Rebote reactivo y activación elástica' },
  { id: 'pike-pushup', label: 'Pike Push-ups', category: 'Empuje', file: './assets/motion/pike-pushup.svg', hint: 'Empuje vertical de hombros elevado' },
  { id: 'inverted-row', label: 'Remos invertidos / Tracción', category: 'Tracción', file: './assets/motion/inverted-row.svg', hint: 'Tirón horizontal con retracción escapular' },
  { id: 'planche-pushup', label: 'Flexiones inclinadas', category: 'Empuje', file: './assets/motion/planche-pushup.svg', hint: 'Flexión con hombros adelantados' },
  { id: 'chair-dips', label: 'Fondos y compresión', category: 'Empuje', file: './assets/motion/chair-dips.svg', hint: 'Fondos en soporte + elevación en V' },
  { id: 'wall-handstand', label: 'Equilibrio invertido', category: 'Técnica', file: './assets/motion/wall-handstand.svg', hint: 'Línea vertical invertida en pared o libre' },
  { id: 'arm-balance', label: 'Balance isométrico en brazos', category: 'Técnica', file: './assets/motion/arm-balance.svg', hint: 'Sostén estático sobre brazos y costado' },
  { id: 'dynamic-sweep', label: 'Barrido y rotación dinámica', category: 'Técnica', file: './assets/motion/dynamic-sweep.svg', hint: 'Impulso circular amplio de piernas' },
  { id: 'acro-tuck', label: 'Salto y giro acrobático', category: 'Técnica', file: './assets/motion/acro-tuck.svg', hint: 'Despegue vertical y rotación aérea' },
  { id: 'acro-backflip', label: 'Mortal atrás estático', category: 'Acrobacia', file: './assets/motion/acro-backflip.svg', hint: 'Despegue vertical en el sitio y giro hacia atrás' },
  { id: 'acro-frontflip', label: 'Front flip corriendo', category: 'Acrobacia', file: './assets/motion/acro-frontflip.svg', hint: 'Carrera de impulso, rechazo y mortal hacia adelante' },
  { id: 'acro-sideflip', label: 'Sideflip lateral', category: 'Acrobacia', file: './assets/motion/acro-sideflip.svg', hint: 'Impulso lateral y rotación hombro sobre hombro' },
  { id: 'acro-triple-combo', label: 'Combo: Back + Front + Side', category: 'Acrobacia', file: './assets/motion/acro-triple-combo.svg', hint: 'Los tres ejes juntos: mortal atrás, front flip y sideflip' },
  { id: 'v-up-core', label: 'Compresión en V / Elevaciones', category: 'Core', file: './assets/motion/v-up-core.svg', hint: 'Cierre explosivo de torso y piernas' },
  { id: 'side-wipers', label: 'Rotación lateral (Oblicuos)', category: 'Core', file: './assets/motion/side-wipers.svg', hint: 'Control rotacional de piernas en piso' },
  { id: 'lower-squat', label: 'Sentadilla / Tren inferior', category: 'Piernas', file: './assets/motion/lower-squat.svg', hint: 'Sentadilla unilateral, búlgara o lateral' },
  { id: 'calf-raise', label: 'Gemelos y tibiales', category: 'Piernas', file: './assets/motion/calf-raise.svg', hint: 'Elevación de talón y control tibial' },
  { id: 'split-flex', label: 'Apertura y flexibilidad', category: 'Movilidad', file: './assets/motion/split-flex.svg', hint: 'Apertura lateral/frontal y respiración' },
  { id: 'cycling-cardio', label: 'Ciclismo / Cardio continuo', category: 'Resistencia', file: './assets/motion/cycling-cardio.svg', hint: 'Cadencia aeróbica continua' },
];

const MOTION_FILE_MAP: Record<string, string> = Object.fromEntries(
  MOTION_CATALOG.map((m) => [m.id, m.file])
);

function normText(value: string | undefined): string {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Matches any exercise (generic base plan or specialized calisthenics/strength/mobility routines)
 * to a crisp looping animated SVG guide using purely generic anatomical/training stems.
 */
export function suggestMotionForExercise(
  title: string,
  protocolTitle?: string,
  protocolCat?: string,
  cue?: string
): string {
  const main = normText(title);
  const full = normText(`${title} ${protocolTitle || ''} ${protocolCat || ''} ${cue || ''}`);

  const pick = (id: string) => MOTION_FILE_MAP[id] || './assets/motion/shoulder-scapula.svg';

  // Specific movement signatures first (order matters for high precision)
  if (/munec|palma|dorso/.test(main)) return pick('wrist-mobility');
  if (/pike\s*push|push-?up.*elevad|hombro.*silla/.test(main)) return pick('pike-pushup');
  if (/pseudo\s*planche|flexion(es)?\s*(de\s*pecho|en\s*piso|inclinad|pseudo)/.test(main)) return pick('planche-pushup');
  if (/planche\s*lean|codos\s*y\s*biceps|biceps.*codo/.test(main)) return pick('elbow-lean');
  if (/fondo|dip/.test(main)) return pick('chair-dips');
  if (/remo|dominad|traccion|pull-?up|espalda/.test(main)) return pick('inverted-row');
  if (/handstand|invertid|parada|paradismo|shrug|toe\s*pull/.test(main)) return pick('wall-handstand');
  if (/freeze|balance.*brazo|sosten.*isometr/.test(main)) return pick('arm-balance');
  if (/barrido|campana|flare|vueltas/.test(main)) return pick('dynamic-sweep');
  if (/combo.*(flip|mortal|acro)|3\s*ejes|4\s*ejes|back.*front.*side/.test(main)) return pick('acro-triple-combo');
  if (/back\s*flip|mortal\s*(hacia\s*)?atras/.test(main)) return pick('acro-backflip');
  if (/front\s*flip|mortal\s*(hacia\s*)?(adelante|frontal)/.test(main)) return pick('acro-frontflip');
  if (/side\s*flip|mortal\s*lateral/.test(main)) return pick('acro-sideflip');
  if (/mortal|flip|acrobac|giro\s*aereo|salto\s*mortal/.test(main)) return pick('acro-tuck');
  if (/limpiaparabrisas|wiper|oblicu/.test(main)) return pick('side-wipers');
  if (/dragon\s*flag|v-?up|compresion.*(straddle|en\s*v)|elevacion(es)?\s*en\s*v/.test(main)) return pick('v-up-core');
  if (/hollow|plancha\s*(hueca|frontal)|activacion\s*central|dead\s*bug/.test(main)) return pick('hollow-core');
  if (/puente\s*de\s*gluteo|isquio|gluteo|peso\s*muerto|posterior/.test(main)) return pick('glute-bridge');
  if (/gemelo|talon|tibial|escalon/.test(main)) return pick('calf-raise');
  if (/pogo|reactiva|pulso\s*y\s*temperatura|trote|cuerda|pliometr|drop\s*jump/.test(main)) return pick('plyo-pogo');
  if (/tobillo|rodilla/.test(main)) return pick('ankle-knee');
  if (/patada|balistic|balanceo.*pierna|cadera\s*y\s*aductor/.test(main)) return pick('hip-mobility');
  if (/sentadilla|bulgara|sissy|cossack|pistol|cuadriceps|zancada/.test(main)) return pick('lower-squat');
  if (/ciclismo|cicla|bici|cardio|ruta/.test(main)) return pick('cycling-cardio');
  if (/split|pancake|apertura|flexibilidad|estiramiento|rana|movilidad\s*articular/.test(main)) return pick('split-flex');
  if (/hombro|escapul|articulacion|calentamiento|activacion/.test(main)) return pick('shoulder-scapula');

  // Fallback by full protocol context
  if (/munec/.test(full)) return pick('wrist-mobility');
  if (/ciclismo|bici|cardio/.test(full)) return pick('cycling-cardio');
  if (/split|flexibilidad|movilidad|estiramiento|dormir/.test(full)) return pick('split-flex');
  if (/core|abdomen|oblicu|hollow/.test(full)) return pick('hollow-core');
  if (/pierna|inferior|sentadilla|cuadriceps/.test(full)) return pick('lower-squat');
  if (/traccion|espalda|remo|biceps/.test(full)) return pick('inverted-row');
  if (/empuje|hipertrofia|pecho|fuerza|principal\s*a/.test(full)) return pick('planche-pushup');
  if (/tecnica|principal\s*b|complemento/.test(full)) return pick('arm-balance');
  if (/calentamiento|activacion/.test(full)) return pick('shoulder-scapula');
  return pick('shoulder-scapula');
}

export function extractEmbeddedMotionId(raw: string): string {
  const m = String(raw || '')
    .trim()
    .match(/^(?:(?:https?:\/\/[^/]+)?(?:\.?\/)?(?:public\/)?assets\/motion\/|motion:)([a-z0-9-]+)(?:\.svg)?(?:[?#].*)?$/i);
  return m && m[1] ? m[1] : '';
}

export function resolveMediaSrc(
  media: string | undefined,
  localImgs?: Record<string, string>,
  embeddedMotion?: Record<string, string>
): string {
  const raw = String(media || '').trim();
  if (!raw) return '';
  if (raw.startsWith('local-img:')) {
    const key = raw.slice('local-img:'.length);
    return (localImgs && localImgs[key]) || '';
  }
  if (embeddedMotion) {
    const id = extractEmbeddedMotionId(raw);
    if (id && embeddedMotion[id]) return embeddedMotion[id];
  }
  if (
    raw.startsWith('./') ||
    raw.startsWith('/') ||
    raw.startsWith('https://') ||
    raw.startsWith('http://') ||
    raw.startsWith('data:image/')
  ) {
    return raw;
  }
  return '';
}

export function hydrateCycleMotionVisuals(cycle: TrainingCycleLike | null | undefined): {
  changed: number;
} {
  if (!cycle || !Array.isArray(cycle.protocols)) return { changed: 0 };
  let changed = 0;
  for (const pr of cycle.protocols) {
    if (!pr || !Array.isArray(pr.items)) continue;
    for (const it of pr.items) {
      if (!it || it.mediaDisabled) continue;
      if (it.media && String(it.media).trim()) continue;
      it.media = suggestMotionForExercise(it.n || '', pr.title, pr.cat, it.cue);
      changed++;
    }
  }
  return { changed };
}
