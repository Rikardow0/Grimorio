export type NotifChannel = 'rutinas' | 'entrenamiento' | 'habitos' | 'descanso' | 'custom';

export interface CustomReminder {
  id: string;
  title: string;
  body: string;
  time: string; // HH:MM
  days: number[]; // 0=Dom, 1=Lun .. 6=Sab
  tab: string; // 'hoy' | 'rut' | 'trn' | 'lib' | 'cal'
  enabled: boolean;
}

export interface NotifConfig {
  enabled: boolean;
  leadMinutes: number; // 0, 5, 10, 15, 30
  sound: boolean;
  vibrate: boolean;
  quietEnabled: boolean;
  quietStart: string; // HH:MM
  quietEnd: string; // HH:MM
  channels: {
    rutinas: boolean;
    entrenamiento: boolean;
    habitos: boolean;
    descanso: boolean;
  };
  trainMorning: string; // HH:MM
  trainNight: string; // HH:MM
  habitsTime: string; // HH:MM
  sleepTime: string; // HH:MM
  custom: CustomReminder[];
}

export interface NotifRoutineItem {
  id: string;
  n: string;
  t?: string;
  d?: number[];
}

export interface NotifContext {
  todayKey: string; // YYYY-MM-DD
  weekday: number; // 0=Dom, 1=Lun .. 6=Sab
  routines: NotifRoutineItem[];
  doneRoutineIds: Record<string, boolean>;
  training: {
    isRestDay: boolean;
    morningTitle?: string;
    nightTitle?: string;
    morningDone?: boolean;
    nightDone?: boolean;
    hasMorning?: boolean;
    hasNight?: boolean;
  };
  pendingHabitsCount: number;
  hasBedTime: boolean;
}

export interface DueNotification {
  key: string;
  channel: NotifChannel;
  title: string;
  body: string;
  time: string; // scheduled HH:MM
  triggerTime: string; // effective trigger HH:MM
  tab: string;
  tag: string;
}

export interface UpcomingNotification {
  key: string;
  channel: NotifChannel;
  title: string;
  body: string;
  time: string;
  triggerMinutes: number;
  tab: string;
  passed: boolean;
  silenced: boolean;
}

const ALL_DAYS = [1, 2, 3, 4, 5, 6, 0];

export function createDefaultNotifConfig(): NotifConfig {
  return {
    enabled: true,
    leadMinutes: 5,
    sound: true,
    vibrate: true,
    quietEnabled: false,
    quietStart: '23:00',
    quietEnd: '06:00',
    channels: {
      rutinas: true,
      entrenamiento: true,
      habitos: true,
      descanso: true,
    },
    trainMorning: '07:00',
    trainNight: '19:30',
    habitsTime: '19:00',
    sleepTime: '22:30',
    custom: [],
  };
}

export function isValidHm(hm: unknown): hm is string {
  if (typeof hm !== 'string') return false;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return false;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h >= 0 && h <= 23 && min >= 0 && min <= 59;
}

export function parseHmToMinutes(hm: unknown): number | null {
  if (!isValidHm(hm)) return null;
  const parts = hm.trim().split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

export function formatMinutesToHm(totalMinutes: number): string {
  const norm = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function normalizeNotifConfig(raw: unknown): NotifConfig {
  const def = createDefaultNotifConfig();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const ch = (r.channels && typeof r.channels === 'object'
    ? r.channels
    : {}) as Record<string, unknown>;

  const leadNum = Number(r.leadMinutes);
  const leadMinutes = [0, 5, 10, 15, 30].includes(leadNum) ? leadNum : def.leadMinutes;

  const rawCustom = Array.isArray(r.custom) ? r.custom : [];
  const custom: CustomReminder[] = [];
  for (const item of rawCustom) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Record<string, unknown>;
    const title = String(c.title || '').trim();
    const time = isValidHm(c.time) ? formatMinutesToHm(parseHmToMinutes(c.time)!) : '';
    if (!title || !time) continue;
    const days = Array.isArray(c.days)
      ? c.days.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [...ALL_DAYS];
    custom.push({
      id: String(c.id || `c_${custom.length + 1}`),
      title: title.slice(0, 80),
      body: String(c.body || '').trim().slice(0, 180),
      time,
      days: days.length ? Array.from(new Set(days)) : [...ALL_DAYS],
      tab: typeof c.tab === 'string' && c.tab ? c.tab : 'hoy',
      enabled: c.enabled !== false,
    });
  }

  return {
    enabled: r.enabled !== false,
    leadMinutes,
    sound: r.sound !== false,
    vibrate: r.vibrate !== false,
    quietEnabled: Boolean(r.quietEnabled),
    quietStart: isValidHm(r.quietStart) ? formatMinutesToHm(parseHmToMinutes(r.quietStart)!) : def.quietStart,
    quietEnd: isValidHm(r.quietEnd) ? formatMinutesToHm(parseHmToMinutes(r.quietEnd)!) : def.quietEnd,
    channels: {
      rutinas: ch.rutinas !== false,
      entrenamiento: ch.entrenamiento !== false,
      habitos: ch.habitos !== false,
      descanso: ch.descanso !== false,
    },
    trainMorning: isValidHm(r.trainMorning) ? formatMinutesToHm(parseHmToMinutes(r.trainMorning)!) : def.trainMorning,
    trainNight: isValidHm(r.trainNight) ? formatMinutesToHm(parseHmToMinutes(r.trainNight)!) : def.trainNight,
    habitsTime: isValidHm(r.habitsTime) ? formatMinutesToHm(parseHmToMinutes(r.habitsTime)!) : def.habitsTime,
    sleepTime: isValidHm(r.sleepTime) ? formatMinutesToHm(parseHmToMinutes(r.sleepTime)!) : def.sleepTime,
    custom,
  };
}

export function isInQuietHours(nowMin: number, startHm: string, endHm: string): boolean {
  const start = parseHmToMinutes(startHm);
  const end = parseHmToMinutes(endHm);
  if (start === null || end === null || start === end) return false;
  if (start < end) {
    return nowMin >= start && nowMin < end;
  }
  // Overnight wrap (e.g. 23:00 -> 06:00)
  return nowMin >= start || nowMin < end;
}

interface CandidateAlert {
  key: string;
  channel: NotifChannel;
  title: string;
  body: string;
  time: string;
  triggerMinutes: number;
  tab: string;
  tag: string;
}

function collectTodayCandidates(config: NotifConfig, ctx: NotifContext): CandidateAlert[] {
  const list: CandidateAlert[] = [];
  const lead = Math.max(0, config.leadMinutes || 0);

  if (config.channels.rutinas && Array.isArray(ctx.routines)) {
    for (const r of ctx.routines) {
      if (!r || !r.id || !r.n) continue;
      if (ctx.doneRoutineIds && ctx.doneRoutineIds[r.id]) continue;
      const days = Array.isArray(r.d) && r.d.length ? r.d : ALL_DAYS;
      if (!days.includes(ctx.weekday)) continue;
      const schedMin = parseHmToMinutes(r.t);
      if (schedMin === null) continue;
      const triggerMinutes = Math.max(0, schedMin - lead);
      const schedHm = formatMinutesToHm(schedMin);
      list.push({
        key: `${ctx.todayKey}|rut|${r.id}|${schedHm}`,
        channel: 'rutinas',
        title: `Rutina: ${r.n}`,
        body: lead > 0 ? `Programada a las ${schedHm} (aviso ${lead} min antes).` : `Es hora de iniciar tu rutina (${schedHm}).`,
        time: schedHm,
        triggerMinutes,
        tab: 'rut',
        tag: `grimorio-rut-${r.id}`,
      });
    }
  }

  if (config.channels.entrenamiento && ctx.training && !ctx.training.isRestDay) {
    if (ctx.training.hasMorning && !ctx.training.morningDone) {
      const mMin = parseHmToMinutes(config.trainMorning);
      if (mMin !== null) {
        const triggerMinutes = Math.max(0, mMin - lead);
        const hm = formatMinutesToHm(mMin);
        list.push({
          key: `${ctx.todayKey}|trn|am|${hm}`,
          channel: 'entrenamiento',
          title: 'Entrenamiento de mañana',
          body: ctx.training.morningTitle
            ? `${ctx.training.morningTitle} · Programado a las ${hm}.`
            : `Tu bloque matutino está listo (${hm}).`,
          time: hm,
          triggerMinutes,
          tab: 'trn',
          tag: 'grimorio-trn-am',
        });
      }
    }
    if (ctx.training.hasNight && !ctx.training.nightDone) {
      const nMin = parseHmToMinutes(config.trainNight);
      if (nMin !== null) {
        const triggerMinutes = Math.max(0, nMin - lead);
        const hm = formatMinutesToHm(nMin);
        list.push({
          key: `${ctx.todayKey}|trn|pm|${hm}`,
          channel: 'entrenamiento',
          title: 'Entrenamiento de tarde/noche',
          body: ctx.training.nightTitle
            ? `${ctx.training.nightTitle} · Programado a las ${hm}.`
            : `Tu bloque vespertino está listo (${hm}).`,
          time: hm,
          triggerMinutes,
          tab: 'trn',
          tag: 'grimorio-trn-pm',
        });
      }
    }
  }

  if (config.channels.habitos && ctx.pendingHabitsCount > 0) {
    const hMin = parseHmToMinutes(config.habitsTime);
    if (hMin !== null) {
      const hm = formatMinutesToHm(hMin);
      list.push({
        key: `${ctx.todayKey}|hab|${hm}`,
        channel: 'habitos',
        title: 'Hábitos pendientes de hoy',
        body:
          ctx.pendingHabitsCount === 1
            ? 'Te queda 1 hábito por completar antes de cerrar el día.'
            : `Te quedan ${ctx.pendingHabitsCount} hábitos por completar hoy.`,
        time: hm,
        triggerMinutes: hMin,
        tab: 'hoy',
        tag: 'grimorio-hab',
      });
    }
  }

  if (config.channels.descanso && !ctx.hasBedTime) {
    const sMin = parseHmToMinutes(config.sleepTime);
    if (sMin !== null) {
      const hm = formatMinutesToHm(sMin);
      list.push({
        key: `${ctx.todayKey}|slp|${hm}`,
        channel: 'descanso',
        title: 'Hora de descanso',
        body: 'Prepara tu cierre del día y registra "Me acuesto" en Grimorio.',
        time: hm,
        triggerMinutes: sMin,
        tab: 'hoy',
        tag: 'grimorio-sleep',
      });
    }
  }

  for (const c of config.custom) {
    if (!c.enabled) continue;
    if (!c.days.includes(ctx.weekday)) continue;
    const cMin = parseHmToMinutes(c.time);
    if (cMin === null) continue;
    const hm = formatMinutesToHm(cMin);
    list.push({
      key: `${ctx.todayKey}|cst|${c.id}|${hm}`,
      channel: 'custom',
      title: c.title,
      body: c.body || `Recordatorio programado para las ${hm}.`,
      time: hm,
      triggerMinutes: cMin,
      tab: c.tab || 'hoy',
      tag: `grimorio-custom-${c.id}`,
    });
  }

  return list.sort((a, b) => a.triggerMinutes - b.triggerMinutes);
}

export function evaluateDueNotifications(
  rawConfig: NotifConfig,
  ctx: NotifContext,
  nowDate: Date,
  firedKeys: Record<string, boolean>,
  windowMin = 2
): DueNotification[] {
  const config = normalizeNotifConfig(rawConfig);
  if (!config.enabled) return [];

  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  if (config.quietEnabled && isInQuietHours(nowMin, config.quietStart, config.quietEnd)) {
    return [];
  }

  const candidates = collectTodayCandidates(config, ctx);
  const due: DueNotification[] = [];

  for (const c of candidates) {
    if (firedKeys && firedKeys[c.key]) continue;
    const delta = nowMin - c.triggerMinutes;
    if (delta >= 0 && delta <= windowMin) {
      due.push({
        key: c.key,
        channel: c.channel,
        title: c.title,
        body: c.body,
        time: c.time,
        triggerTime: formatMinutesToHm(c.triggerMinutes),
        tab: c.tab,
        tag: c.tag,
      });
    }
  }

  return due;
}

export function getUpcomingNotifications(
  rawConfig: NotifConfig,
  ctx: NotifContext,
  nowDate: Date
): UpcomingNotification[] {
  const config = normalizeNotifConfig(rawConfig);
  if (!config.enabled) return [];

  const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
  return collectTodayCandidates(config, ctx).map((c) => ({
    key: c.key,
    channel: c.channel,
    title: c.title,
    body: c.body,
    time: formatMinutesToHm(c.triggerMinutes),
    triggerMinutes: c.triggerMinutes,
    tab: c.tab,
    passed: c.triggerMinutes < nowMin,
    silenced: config.quietEnabled && isInQuietHours(c.triggerMinutes, config.quietStart, config.quietEnd),
  }));
}
