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

export const PUBLIC_BASE_URL = 'https://waarcondicionado.com.br/manual';

const TZ = 'America/Sao_Paulo';

export function periodInfo(id: string | null | undefined) {
  return PERIODS.find((p) => p.id === id) || PERIODS[1];
}

/** Converte data (YYYY-MM-DD) + período em ISO no fuso de Brasília. */
export function toScheduledIso(date: string, period: PeriodId): string {
  return new Date(`${date}T${periodInfo(period).startTime}-03:00`).toISOString();
}

/** Extrai data (YYYY-MM-DD) e período de um scheduled_for salvo. */
export function fromScheduledIso(iso: string | null | undefined): { date: string; period: PeriodId } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  const hour = parseInt(get('hour'), 10) % 24;
  const period: PeriodId = hour >= 18 ? 'noite' : hour >= 13 ? 'tarde' : 'manha';
  return { date: `${get('year')}-${get('month')}-${get('day')}`, period };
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

export interface AgendaAvailabilityConfig {
  /** Dias da semana habilitados (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb) */
  enabledWeekdays: number[];
  /** Períodos habilitados para agendamento */
  enabledPeriods: Record<PeriodId, boolean>;
  /** Se sábado permite o período da noite */
  saturdayNight: boolean;
  /** Quantidade máxima de atendimentos por período */
  capacityPerPeriod: Record<PeriodId, number>;
  /** Quantos dias disponíveis mostrar para o cliente */
  daysAhead: number;
  /** Datas bloqueadas (feriados, folgas, agenda fechada) no formato YYYY-MM-DD */
  blockedDates: string[];
}

export const DEFAULT_AGENDA_CONFIG: AgendaAvailabilityConfig = {
  enabledWeekdays: [1, 2, 3, 4, 5, 6],
  enabledPeriods: { manha: true, tarde: true, noite: true },
  saturdayNight: false,
  capacityPerPeriod: { manha: SLOT_CAPACITY, tarde: SLOT_CAPACITY, noite: SLOT_CAPACITY },
  daysAhead: BOOKING_DAYS_AHEAD,
  blockedDates: [],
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

  return {
    enabledWeekdays: enabledWeekdays as number[],
    enabledPeriods,
    saturdayNight: Boolean(raw.saturdayNight),
    capacityPerPeriod,
    daysAhead,
    blockedDates: blockedDates as string[],
  };
}

/** Períodos atendidos em cada dia, respeitando a configuração da equipe. */
export function periodsForDate(date: string, cfg: AgendaAvailabilityConfig = DEFAULT_AGENDA_CONFIG): PeriodId[] {
  if (cfg.blockedDates.includes(date)) return [];
  const wd = weekdayIndex(date);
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
          const cap = cfg.capacityPerPeriod[id] || SLOT_CAPACITY;
          return { id, booked, available: booked < cap };
        }),
      });
    }
    cursor = addDays(cursor, 1);
    guard++;
  }
  return result;
}

export function scheduleLabel(iso: string | null | undefined): string | null {
  const s = fromScheduledIso(iso);
  if (!s) return null;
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
