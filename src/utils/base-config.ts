/**
 * Privacy-safe Base Configuration ("Configuración Base") for Grimorio.
 * Contains strictly generic, customizable templates with zero personal routines,
 * personal library entries, personal biometrics, or private tables.
 */

export const BASE_SEED = {
  libros: [] as Array<Record<string, unknown>>,
  gen: [
    { n: 'Productividad', k: 'No ficción', e: 'Sistemas de trabajo, enfoque y hábitos' },
    { n: 'Ciencia y tecnología', k: 'No ficción', e: 'Fundamentos técnicos y divulgación' },
    { n: 'Filosofía', k: 'No ficción', e: 'Criterio, pensamiento crítico y ética' },
    { n: 'Psicología', k: 'No ficción', e: 'Conducta, aprendizaje y toma de decisiones' },
    { n: 'Finanzas personales', k: 'No ficción', e: 'Ahorro, presupuesto e inversión' },
    { n: 'Ficción', k: 'Literatura', e: 'Novela, relato y narrativa creativa' },
  ],
  mes: {
    cfg: {
      trim: ['Q1 Enfoque', 'Q2 Consolidación', 'Q3 Expansión', 'Q4 Cierre'],
      ctx: [
        { k: 'mes-y-ano', l: 'Mes y Año', h: 'Ej. Diciembre 2026' },
        { k: 'meta-anual-y-plan-financiero', l: 'Meta anual y prioridad principal', h: 'Define tu objetivo clave del año' },
        { k: 'semestre-vigente-cimiento-y-mantenimiento', l: 'Enfoque del semestre', h: 'Salud, estudio o proyecto principal' },
        { k: 'trimestre-vigente-enfoque-fijo', l: 'Trimestre vigente', h: 'Regla o fricción a eliminar este trimestre' },
        { k: 'fase-o-subtema-del-mes', l: 'Tema del mes', h: 'Enfoque específico de aprendizaje o ejecución' },
        { k: 'fechas-clave-del-mes', l: 'Fechas clave', h: 'Entregas, eventos o hitos del mes' },
      ],
      bloques: [
        {
          id: 'b1',
          n: 'Hábitos y Regla',
          q: 'Hábitos clave y regla del periodo',
          t: 'Enfoque y Hábitos',
          f: [
            { k: 'subtema-o-fase-del-mes', l: 'Tema principal del mes', max: 1, pool: 'subtema-o-fase-del-mes' },
            { k: 'habitos-del-mes', l: 'Hábitos prioritarios', max: 2, src: 'hab' },
            { k: 'regla-o-bloqueo-trimestral', l: 'Regla activa del trimestre', max: 1, pool: 'regla-o-bloqueo-trimestral' },
          ],
        },
        {
          id: 'b2',
          n: 'Estudio y Biblioteca',
          q: 'Lectura, cursos y contenido seleccionado',
          t: 'Conocimiento',
          f: [
            { k: 'libros-del-mes', l: 'Libros del mes', max: 2, src: 'libros' },
            { k: 'audiolibro-del-mes', l: 'Audiolibro del mes', max: 1, src: 'audiolibros' },
            { k: 'curso-del-mes', l: 'Curso prioritario', max: 1, pool: 'curso', tb: 'cursos' },
          ],
        },
        {
          id: 'b3',
          n: 'Proyectos y Criterio',
          q: 'Entregables y criterio de ejecución',
          t: 'Ejecución',
          f: [
            { k: 'proyecto-del-mes', l: 'Proyecto prioritario', max: 2, pool: 'proyectos', tb: 'proyectos' },
            { k: 'habilidad-clave', l: 'Habilidad en desarrollo', max: 2, pool: 'habilidad-dura', tb: 'habilidades' },
          ],
        },
      ],
      cierre: [
        { k: 'cumplimiento-operativo', l: 'Cumplimiento operativo (% de objetivos completados)' },
        { k: 'nivel-de-avance-frente-al-objetivo-del-trimestre', l: 'Nivel de avance frente al objetivo del trimestre (1–10)' },
        { k: 'tareas-aplazadas-repetidamente', l: 'Pendientes que pasaron al siguiente mes' },
        { k: 'ajuste-principal-para-la-seleccion-del-proximo-mes', l: 'Ajuste principal para el próximo mes' },
      ],
    },
    fechas: [
      { m: 'Q1', q: 'Trimestre 1', f: 'Revisión de metas iniciales', u: 'Definir prioridades y base de hábitos' },
      { m: 'Q2', q: 'Trimestre 2', f: 'Auditoría intermedia', u: 'Ajustar proyectos y progreso semestral' },
      { m: 'Q3', q: 'Trimestre 3', f: 'Evaluación de avance', u: 'Consolidar entregas principales' },
      { m: 'Q4', q: 'Trimestre 4', f: 'Cierre anual', u: 'Balance del año y diseño del siguiente ciclo' },
    ],
    plan: {},
    pool: {},
  },
};

export const BASE_SEED2 = {
  ord: ['proyectos', 'cursos', 'habilidades', 'habitos', 'criterios'],
  tb: {
    proyectos: {
      n: 'Proyectos y Metas',
      g: 'Proyectos',
      h: 'nombre',
      s: 'estado',
      cols: [
        { k: 'nombre', l: 'Proyecto', t: 't' },
        { k: 'area', l: 'Área', t: 't' },
        { k: 'estado', l: 'Estado', t: 's', o: ['Por Empezar', 'Activo', 'En espera', 'Completado', 'Pausado'] },
        { k: 'prioridad', l: 'Prioridad', t: 's', o: ['N1 · Bajo', 'N2 · Medio', 'N3 · Alto', 'N4 · Crítico'] },
        { k: 'avance', l: 'Avance %', t: 'p' },
        { k: 'notas', l: 'Notas', t: 't' },
      ],
      rows: [],
    },
    cursos: {
      n: 'Cursos y Formación',
      g: 'Cursos',
      h: 'curso',
      s: 'estado',
      cols: [
        { k: 'curso', l: 'Curso', t: 't' },
        { k: 'plataforma', l: 'Plataforma', t: 't' },
        { k: 'estado', l: 'Estado', t: 's', o: ['Por Empezar', 'Activo', 'Completado', 'Pausado'] },
        { k: 'duracion_h', l: 'Duración (h)', t: 'n' },
        { k: 'hechas_h', l: 'Hechas (h)', t: 'n' },
        { k: 'avance', l: 'Avance %', t: 'n', f: ['div', 'hechas_h', 'duracion_h', 100] },
        { k: 'notas', l: 'Notas', t: 't' },
      ],
      rows: [],
    },
    habilidades: {
      n: 'Habilidades',
      g: 'Habilidades',
      h: 'habilidad',
      s: 'estado',
      cols: [
        { k: 'habilidad', l: 'Habilidad', t: 't' },
        { k: 'tipo', l: 'Tipo', t: 's', o: ['Dura', 'Blanda'] },
        { k: 'estado', l: 'Estado', t: 's', o: ['Por Empezar', 'En entrenamiento', 'Consolidada', 'Pausada'] },
        { k: 'nivel', l: 'Nivel actual', t: 't' },
        { k: 'notas', l: 'Notas', t: 't' },
      ],
      rows: [],
    },
    habitos: {
      n: 'Registro de Hábitos',
      g: 'Hábitos',
      h: 'habito',
      s: 'estado',
      cols: [
        { k: 'habito', l: 'Hábito', t: 't' },
        { k: 'frecuencia', l: 'Frecuencia', t: 't' },
        { k: 'estado', l: 'Estado', t: 's', o: ['Activo', 'En prueba', 'Consolidado', 'Pausado'] },
        { k: 'disparador', l: 'Disparador / horario', t: 't' },
      ],
      rows: [],
    },
    criterios: {
      n: 'Criterios del Periodo',
      g: 'Criterios',
      h: 'criterio',
      s: 'estado',
      cols: [
        { k: 'criterio', l: 'Criterio', t: 't' },
        { k: 'regla_de_juicio', l: 'Regla de juicio', t: 't' },
        { k: 'estado', l: 'Estado', t: 's', o: ['Activo', 'En reserva', 'Validado', 'Pausado'] },
        { k: 'progreso', l: 'Progreso %', t: 'p' },
      ],
      rows: [],
    },
  },
};

export const BASE_SEED3 = { tb: {} as Record<string, unknown> };
export const BASE_SEED4 = {
  tb: {} as Record<string, unknown>,
  med: { series: [] as unknown[], mangas: [] as unknown[] },
};
export const BASE_SEED5 = {
  tb: {} as Record<string, unknown>,
  med: { audiolibros: [] as unknown[], anime: [] as unknown[] },
  cu: {
    audiolibros: ['Activo (Base: 1)', 'En reserva (2x)', 'En banco', 'Completado', 'Pausado', 'Abandonado'],
    anime: ['Activo (Base: 1)', 'En reserva (2x)', 'En banco', 'Completado', 'Al día', 'Pausado', 'Abandonado'],
  },
};

export function createBaseSeedsPayload() {
  return {
    SEED: BASE_SEED,
    SEED2: BASE_SEED2,
    SEED3: BASE_SEED3,
    SEED4: BASE_SEED4,
    SEED5: BASE_SEED5,
  };
}
