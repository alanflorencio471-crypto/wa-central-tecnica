// Regras de agenda compartilhadas entre o site do cliente, o ERP e as APIs.
// Mantido sem dependências de servidor para poder ser usado em componentes client.

export type PeriodId = 'manha' | 'tarde' | 'noite';

export const PERIODS: { id: PeriodId; label: string; hours: string; startTime: string }[] = [
  { id: 'manha', label: 'Manhã', hours: '8h30 às 12h', startTime: '09:00:00' },
  { id: 'tarde', label: 'Tarde', hours: '13h às 17h30', startTime: '14:00:00' },
  { id: 'noite', label: 'Noite', hours: 'após 18h', startTime: '18:30:00' },
];

/** Quantidade de atendimentos aceitos por período (equipe atual). */
export const SLOT_CAPACITY = 2;

/** Quantos dias à frente o cliente pode escolher. */
export const BOOKING_DAYS_AHEAD = 10;

export const PUBLIC_BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL || 'https://www.sfsolution.com.br'
).replace(/\/$/, '');

export const WA_PUBLIC_DOMAIN_ORIGIN = 'https://waarcondicionado.com.br';
export const WA_TENANT_ID = '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

/**
 * Retorna a origem pública correta para links enviados a clientes/técnicos (WhatsApp, PDFs, etc.).
 * Para W.A. Climatização sempre usa https://waarcondicionado.com.br (mesmo quando o painel administrativo
 * foi aberto por https://www.sfsolution.com.br). Para demais empresas usa o domínio atual ou PUBLIC_BASE_URL.
 */
export function publicOriginForTenant(
  tenant?: { id?: string | null; slug?: string | null; website?: string | null } | null
): string {
  if (
    tenant?.slug === 'wa-climatizacao' ||
    tenant?.id === WA_TENANT_ID ||
    (tenant?.website && tenant.website.includes('waarcondicionado.com.br'))
  ) {
    return WA_PUBLIC_DOMAIN_ORIGIN;
  }
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin.replace(/\/$/, '');
  }
  return PUBLIC_BASE_URL;
}

const TZ = 'America/Sao_Paulo';

export function periodInfo(id: string | null | undefined) {
  return PERIODS.find((p) => p.id === id) || PERIODS[1];
}

export const EXACT_TIME_SLOTS = [
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export function periodFromTime(time: string): PeriodId {
  const hour = parseInt(String(time || '14:00').split(':')[0], 10);
  if (hour >= 18) return 'noite';
  if (hour >= 12) return 'tarde';
  return 'manha';
}

/** Converte data (YYYY-MM-DD) + período (ou horário exato HH:MM) em ISO no fuso de Brasília. */
export function toScheduledIso(date: string, period: PeriodId, exactTime?: string | null): string {
  const cleanTime = exactTime && /^\d{2}:\d{2}$/.test(exactTime.trim()) ? `${exactTime.trim()}:00` : null;
  return new Date(`${date}T${cleanTime || periodInfo(period).startTime}-03:00`).toISOString();
}

/** Extrai data (YYYY-MM-DD), período e horário (HH:MM) de um scheduled_for salvo. */
export function fromScheduledIso(
  iso: string | null | undefined
): { date: string; period: PeriodId; time: string } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  const hourNum = parseInt(get('hour'), 10) % 24;
  const hourStr = String(hourNum).padStart(2, '0');
  const minStr = get('minute') || '00';
  const period: PeriodId = hourNum >= 18 ? 'noite' : hourNum >= 13 ? 'tarde' : 'manha';
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    period,
    time: `${hourStr}:${minStr}`,
  };
}

/** Hoje (YYYY-MM-DD) no fuso de Brasília. */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00-03:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
}

function weekdayIndex(date: string): number {
  return new Date(`${date}T12:00:00-03:00`).getUTCDay();
}

/** "terça-feira, 02/12" */
export function formatDateLong(date: string): string {
  return new Date(`${date}T12:00:00-03:00`).toLocaleDateString('pt-BR', {
    timeZone: TZ,
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  });
}

/** "Ter" e "02/12" separados para os cartões de dia. */
export function formatDateShort(date: string): { weekday: string; dayMonth: string } {
  const d = new Date(`${date}T12:00:00-03:00`);
  const weekday = d
    .toLocaleDateString('pt-BR', { timeZone: TZ, weekday: 'short' })
    .replace('.', '');
  const dayMonth = d.toLocaleDateString('pt-BR', { timeZone: TZ, day: '2-digit', month: '2-digit' });
  return { weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1), dayMonth };
}

export function relativeDayLabel(date: string): string | null {
  const today = todayIso();
  if (date === today) return 'Hoje';
  if (date === addDays(today, 1)) return 'Amanhã';
  return null;
}

export type WeekdaySchedule = Record<number, Record<PeriodId, number>>;

export interface DayOverride {
  closed?: boolean;
  periods?: Partial<Record<PeriodId, { enabled: boolean; capacity: number }>>;
  blockedTimes?: string[];
}

export interface AgendaAvailabilityConfig {
  /** Dias da semana habilitados (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb) */
  enabledWeekdays: number[];
  /** Períodos habilitados para agendamento */
  enabledPeriods: Record<PeriodId, boolean>;
  /** Se sábado permite o período da noite */
  saturdayNight: boolean;
  /** Quantidade máxima de atendimentos por período */
  capacityPerPeriod: Record<PeriodId, number>;
  /** Grade semanal detalhada por dia da semana (0=Dom..6=Sáb) -> vagas por período (0 = fechado) */
  weeklySchedule?: WeekdaySchedule;
  /** Quantos dias disponíveis mostrar para o cliente */
  daysAhead: number;
  /** Datas bloqueadas (feriados, folgas, agenda fechada) no formato YYYY-MM-DD */
  blockedDates: string[];
  /** Configurações personalizadas por data específica (YYYY-MM-DD) */
  dateOverrides?: Record<string, DayOverride>;
}

export function buildDefaultWeeklySchedule(
  enabledWeekdays: number[] = [1, 2, 3, 4, 5, 6],
  enabledPeriods: Record<PeriodId, boolean> = { manha: true, tarde: true, noite: true },
  capacityPerPeriod: Record<PeriodId, number> = { manha: SLOT_CAPACITY, tarde: SLOT_CAPACITY, noite: SLOT_CAPACITY },
  saturdayNight = false
): WeekdaySchedule {
  const ws: WeekdaySchedule = {};
  for (let d = 0; d <= 6; d++) {
    const active = enabledWeekdays.includes(d);
    ws[d] = {
      manha: active && enabledPeriods.manha ? capacityPerPeriod.manha : 0,
      tarde: active && enabledPeriods.tarde ? capacityPerPeriod.tarde : 0,
      noite: active && enabledPeriods.noite && (d !== 6 || saturdayNight) ? capacityPerPeriod.noite : 0,
    };
  }
  return ws;
}

export const DEFAULT_AGENDA_CONFIG: AgendaAvailabilityConfig = {
  enabledWeekdays: [1, 2, 3, 4, 5, 6],
  enabledPeriods: { manha: true, tarde: true, noite: true },
  saturdayNight: false,
  capacityPerPeriod: { manha: SLOT_CAPACITY, tarde: SLOT_CAPACITY, noite: SLOT_CAPACITY },
  weeklySchedule: buildDefaultWeeklySchedule(),
  daysAhead: BOOKING_DAYS_AHEAD,
  blockedDates: [],
  dateOverrides: {},
};

export function mergeAgendaConfig(raw: any): AgendaAvailabilityConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AGENDA_CONFIG };
  const enabledWeekdays = Array.isArray(raw.enabledWeekdays)
    ? Array.from(new Set(raw.enabledWeekdays.map(Number).filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 6)))
    : DEFAULT_AGENDA_CONFIG.enabledWeekdays;
  const enabledPeriods: Record<PeriodId, boolean> = {
    manha: raw.enabledPeriods?.manha !== undefined ? Boolean(raw.enabledPeriods.manha) : true,
    tarde: raw.enabledPeriods?.tarde !== undefined ? Boolean(raw.enabledPeriods.tarde) : true,
    noite: raw.enabledPeriods?.noite !== undefined ? Boolean(raw.enabledPeriods.noite) : true,
  };
  const cap = (v: any) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 1 && n <= 20 ? Math.floor(n) : SLOT_CAPACITY;
  };
  const capacityPerPeriod: Record<PeriodId, number> = {
    manha: cap(raw.capacityPerPeriod?.manha),
    tarde: cap(raw.capacityPerPeriod?.tarde),
    noite: cap(raw.capacityPerPeriod?.noite),
  };
  const daysRaw = Number(raw.daysAhead);
  const daysAhead = Number.isFinite(daysRaw) && daysRaw >= 3 && daysRaw <= 30 ? Math.floor(daysRaw) : BOOKING_DAYS_AHEAD;
  const blockedDates = Array.isArray(raw.blockedDates)
    ? Array.from(
        new Set(
          raw.blockedDates
            .map((d: any) => String(d || '').trim())
            .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d))
        )
      ).sort()
    : [];

  const dateOverrides: Record<string, DayOverride> = {};
  if (raw.dateOverrides && typeof raw.dateOverrides === 'object') {
    for (const [k, v] of Object.entries(raw.dateOverrides as Record<string, any>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== 'object') continue;
      const ov: DayOverride = { closed: Boolean(v.closed) };
      if (Array.isArray(v.blockedTimes)) {
        const cleanTimes = Array.from(
          new Set(
            v.blockedTimes
              .map((t: any) => String(t || '').trim())
              .filter((t: string) => /^\d{2}:\d{2}$/.test(t))
          )
        ).sort() as string[];
        if (cleanTimes.length > 0) {
          ov.blockedTimes = cleanTimes;
        }
      }
      if (v.periods && typeof v.periods === 'object') {
        ov.periods = {};
        for (const pid of ['manha', 'tarde', 'noite'] as PeriodId[]) {
          if (v.periods[pid] && typeof v.periods[pid] === 'object') {
            ov.periods[pid] = {
              enabled: Boolean(v.periods[pid].enabled),
              capacity: cap(v.periods[pid].capacity),
            };
          }
        }
      }
      dateOverrides[k] = ov;
    }
  }

  const fallbackWeekly = buildDefaultWeeklySchedule(
    enabledWeekdays as number[],
    enabledPeriods,
    capacityPerPeriod,
    Boolean(raw.saturdayNight)
  );
  const weeklySchedule: WeekdaySchedule = {};
  for (let d = 0; d <= 6; d++) {
    const rawDay = raw.weeklySchedule?.[d] ?? raw.weeklySchedule?.[String(d)];
    if (rawDay && typeof rawDay === 'object') {
      const capOrZero = (v: any) => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 20 ? Math.floor(n) : 0;
      };
      weeklySchedule[d] = {
        manha: capOrZero(rawDay.manha),
        tarde: capOrZero(rawDay.tarde),
        noite: capOrZero(rawDay.noite),
      };
    } else {
      weeklySchedule[d] = fallbackWeekly[d];
    }
  }

  return {
    enabledWeekdays: enabledWeekdays as number[],
    enabledPeriods,
    saturdayNight: Boolean(raw.saturdayNight),
    capacityPerPeriod,
    weeklySchedule,
    daysAhead,
    blockedDates: blockedDates as string[],
    dateOverrides,
  };
}

/** Capacidade efetiva de um dia/período, considerando override da data e grade semanal. */
export function capacityForDatePeriod(
  date: string,
  period: PeriodId,
  cfg: AgendaAvailabilityConfig = DEFAULT_AGENDA_CONFIG
): number {
  const ov = cfg.dateOverrides?.[date];
  if (ov?.periods?.[period]) {
    return ov.periods[period]!.enabled ? ov.periods[period]!.capacity : 0;
  }
  const wd = weekdayIndex(date);
  if (cfg.weeklySchedule?.[wd]) {
    return cfg.weeklySchedule[wd][period] || 0;
  }
  return cfg.capacityPerPeriod[period] || SLOT_CAPACITY;
}

/** Períodos atendidos em cada dia, respeitando override da data e grade semanal por dia. */
export function periodsForDate(date: string, cfg: AgendaAvailabilityConfig = DEFAULT_AGENDA_CONFIG): PeriodId[] {
  const ov = cfg.dateOverrides?.[date];
  if (ov) {
    if (ov.closed) return [];
    const wd = weekdayIndex(date);
    const list: PeriodId[] = [];
    for (const pid of ['manha', 'tarde', 'noite'] as PeriodId[]) {
      const pOv = ov.periods?.[pid];
      if (pOv !== undefined) {
        if (pOv.enabled && pOv.capacity > 0) list.push(pid);
      } else if ((cfg.weeklySchedule?.[wd]?.[pid] ?? (cfg.enabledPeriods[pid] ? 1 : 0)) > 0) {
        list.push(pid);
      }
    }
    return list;
  }
  if (cfg.blockedDates.includes(date)) return [];
  const wd = weekdayIndex(date);
  if (cfg.weeklySchedule?.[wd]) {
    const dayCfg = cfg.weeklySchedule[wd];
    return (['manha', 'tarde', 'noite'] as PeriodId[]).filter((pid) => (dayCfg[pid] || 0) > 0);
  }
  if (!cfg.enabledWeekdays.includes(wd)) return [];
  const list: PeriodId[] = [];
  if (cfg.enabledPeriods.manha) list.push('manha');
  if (cfg.enabledPeriods.tarde) list.push('tarde');
  if (cfg.enabledPeriods.noite && (wd !== 6 || cfg.saturdayNight)) list.push('noite');
  return list;
}

export interface DaySlots {
  date: string;
  periods: { id: PeriodId; booked: number; available: boolean }[];
}

/**
 * Monta os próximos dias disponíveis a partir de amanhã.
 * bookedCounts: mapa "YYYY-MM-DD|periodo" -> quantidade já agendada.
 */
export function buildSlots(
  bookedCounts: Record<string, number>,
  days?: number,
  cfg: AgendaAvailabilityConfig = DEFAULT_AGENDA_CONFIG
): DaySlots[] {
  const targetDays = days || cfg.daysAhead || BOOKING_DAYS_AHEAD;
  const result: DaySlots[] = [];
  let cursor = addDays(todayIso(), 1);
  let guard = 0;
  while (result.length < targetDays && guard < 60) {
    const periods = periodsForDate(cursor, cfg);
    if (periods.length) {
      result.push({
        date: cursor,
        periods: periods.map((id) => {
          const booked = bookedCounts[`${cursor}|${id}`] || 0;
          const cap = capacityForDatePeriod(cursor, id, cfg);
          return { id, booked, available: booked < cap };
        }),
      });
    }
    cursor = addDays(cursor, 1);
    guard++;
  }
  return result;
}

export function scheduleLabel(iso: string | null | undefined, exactTimeMode = false): string | null {
  const s = fromScheduledIso(iso);
  if (!s) return null;
  const isDefaultPeriodStart = ['09:00', '14:00', '18:30'].includes(s.time);
  if (exactTimeMode || !isDefaultPeriodStart) {
    return `${formatDateLong(s.date)} • ${s.time}`;
  }
  const p = periodInfo(s.period);
  return `${formatDateLong(s.date)} • ${p.label} (${p.hours})`;
}

export function onlyDigits(v: string | null | undefined): string {
  return (v || '').replace(/\D/g, '');
}

/** Link wa.me para o telefone do cliente (adiciona 55 se necessário). */
export function waLinkToCustomer(phone: string | null | undefined, text: string): string | null {
  const digits = onlyDigits(phone);
  if (digits.length < 10) return null;
  const full = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function firstName(name: string | null | undefined): string {
  return (name || '').trim().split(/\s+/)[0] || 'cliente';
}
