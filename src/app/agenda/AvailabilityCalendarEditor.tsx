'use client';

import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Loader2,
  Save,
  RotateCcw,
  Calendar as CalendarIcon,
} from 'lucide-react';
import {
  AgendaAvailabilityConfig,
  DayOverride,
  EXACT_TIME_SLOTS,
  PERIODS,
  PeriodId,
  periodFromTime,
  buildDefaultWeeklySchedule,
  capacityForDatePeriod,
  formatDateLong,
  fromScheduledIso,
  periodsForDate,
  todayIso,
} from '@/lib/agenda';
import { useTenant } from '@/components/tenant/TenantProvider';

const WEEKDAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toIsoDate(year: number, month0: number, day: number) {
  return `${year}-${pad2(month0 + 1)}-${pad2(day)}`;
}

export default function AvailabilityCalendarEditor({
  initialConfig,
  orders = [],
  onRequestBook,
  onSaved,
}: {
  initialConfig: AgendaAvailabilityConfig;
  orders?: Array<{
    id: string;
    customer_name: string;
    scheduled_for?: string | null;
    status: string;
  }>;
  onRequestBook?: (date: string) => void;
  onSaved?: (nextConfig: AgendaAvailabilityConfig) => void;
}) {
  const { tenant } = useTenant();
  const isExactTimeSegment =
    tenant?.segment === 'educacao' || tenant?.segment === 'saude_estetica';
  const today = todayIso();
  const [initY, initM] = today.split('-').map(Number);

  const [cfg, setCfg] = useState<AgendaAvailabilityConfig>(initialConfig);
  const [viewYear, setViewYear] = useState<number>(initY);
  const [viewMonth, setViewMonth] = useState<number>(initM - 1); // 0-indexed
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const d = new Date(`${today}T12:00:00-03:00`);
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [showWeeklyDefaults, setShowWeeklyDefaults] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const monthCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1, 12)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0, 12)).getUTCDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(toIsoDate(viewYear, viewMonth, d));
    return cells;
  }, [viewYear, viewMonth]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function getDayEffective(date: string) {
    const periods = periodsForDate(date, cfg);
    const closed = periods.length === 0;
    const isCustom = Boolean(cfg.dateOverrides?.[date]);
    const totalSlots = periods.reduce((sum, pid) => sum + capacityForDatePeriod(date, pid, cfg), 0);
    const blockedTimes = cfg.dateOverrides?.[date]?.blockedTimes || [];
    const freeHoursCount = closed
      ? 0
      : EXACT_TIME_SLOTS.filter((t) => {
          if (!periods.includes(periodFromTime(t))) return false;
          if (blockedTimes.includes(t)) return false;
          return !orders.some((o) => {
            if (!o.scheduled_for || o.status === 'cancelada') return false;
            const s = fromScheduledIso(o.scheduled_for);
            return s?.date === date && s?.time === t;
          });
        }).length;
    return { periods, closed, isCustom, totalSlots, blockedTimes, freeHoursCount };
  }

  function updateSelectedDay(updater: (current: DayOverride) => DayOverride) {
    setSavedMsg(null);
    setCfg((prev) => {
      const existing = prev.dateOverrides?.[selectedDate];
      const basePeriods = periodsForDate(selectedDate, prev);
      const current: DayOverride = existing || {
        closed: basePeriods.length === 0,
        periods: {
          manha: { enabled: basePeriods.includes('manha'), capacity: capacityForDatePeriod(selectedDate, 'manha', prev) },
          tarde: { enabled: basePeriods.includes('tarde'), capacity: capacityForDatePeriod(selectedDate, 'tarde', prev) },
          noite: { enabled: basePeriods.includes('noite'), capacity: capacityForDatePeriod(selectedDate, 'noite', prev) },
        },
      };
      const nextOv = updater(current);
      return {
        ...prev,
        blockedDates: prev.blockedDates.filter((d) => d !== selectedDate),
        dateOverrides: {
          ...(prev.dateOverrides || {}),
          [selectedDate]: nextOv,
        },
      };
    });
  }

  function resetSelectedDayToDefault() {
    setSavedMsg(null);
    setCfg((prev) => {
      const copy = { ...(prev.dateOverrides || {}) };
      delete copy[selectedDate];
      return {
        ...prev,
        blockedDates: prev.blockedDates.filter((d) => d !== selectedDate),
        dateOverrides: copy,
      };
    });
  }

  async function handleSave() {
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch('/api/agenda-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: cfg }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar calendário.');
      setCfg(json.config);
      onSaved?.(json.config);
      setSavedMsg('Calendário de disponibilidade salvo e sincronizado com a agenda!');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  }

  const selEffective = getDayEffective(selectedDate);

  return (
    <div className="space-y-4">
      {savedMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {savedMsg}
        </div>
      )}

      {/* CALENDÁRIO MENSAL + EDITOR DO DIA SELECIONADO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Calendário Mensal Visual (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={prevMonth}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
              title="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-center">
              <h2 className="text-base font-black text-slate-900">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h2>
              <p className="text-[11px] text-slate-400">Clique em qualquer dia para definir horários e vagas</p>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
              title="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Cabeçalho Dom..Sáb */}
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-slate-400 uppercase">
            {WEEKDAY_HEADERS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          {/* Dias do Mês */}
          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((dateStr, idx) => {
              if (!dateStr) return <div key={`empty-${idx}`} className="h-14 rounded-xl" />;
              const dayNum = Number(dateStr.slice(8, 10));
              const isPast = dateStr < today;
              const isToday = dateStr === today;
              const isSelected = dateStr === selectedDate;
              const info = getDayEffective(dateStr);

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`h-14 rounded-xl border p-1.5 flex flex-col items-center justify-between text-xs transition ${
                    isSelected
                      ? 'bg-[#0B2545] text-white border-[#0B2545] shadow-md ring-2 ring-sky-400/50'
                      : info.closed
                      ? 'bg-rose-50/70 text-rose-400 border-rose-200/80 hover:border-rose-300'
                      : info.isCustom
                      ? 'bg-sky-50 text-sky-900 border-sky-300 hover:border-sky-500'
                      : 'bg-emerald-50/50 text-slate-800 border-emerald-200/80 hover:border-emerald-400'
                  } ${isPast && !isSelected ? 'opacity-50' : ''}`}
                >
                  <span className="font-bold leading-none flex items-center gap-0.5">
                    {dayNum}
                    {isToday && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block" title="Hoje" />}
                  </span>
                  <span
                    className={`text-[10px] font-semibold leading-none ${
                      isSelected
                        ? 'text-sky-200'
                        : info.closed
                        ? 'text-rose-500'
                        : info.isCustom
                        ? 'text-sky-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    {info.closed
                      ? 'Fechado'
                      : isExactTimeSegment
                      ? `${info.freeHoursCount} livres`
                      : `${info.totalSlots} vagas`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Legenda */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300" /> Padrão aberto
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-sky-100 border border-sky-300" /> Personalizado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-rose-100 border border-rose-300" /> Fechado
            </span>
          </div>
        </div>

        {/* Editor do Dia Selecionado (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 flex items-center gap-1">
                <CalendarIcon className="w-3.5 h-3.5" /> Dia Selecionado
              </span>
              <h3 className="text-base font-black text-slate-900 capitalize mt-0.5">
                {formatDateLong(selectedDate)}
              </h3>
            </div>
            {selEffective.isCustom && (
              <button
                type="button"
                onClick={resetSelectedDayToDefault}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition"
                title="Voltar este dia para a regra padrão da semana"
              >
                <RotateCcw className="w-3 h-3" /> Padrão
              </button>
            )}
          </div>

          {/* Abrir / Fechar Dia */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updateSelectedDay((cur) => ({ ...cur, closed: false }))}
              className={`py-2 rounded-xl text-xs font-bold border transition ${
                !selEffective.closed
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Dia Aberto
            </button>
            <button
              type="button"
              onClick={() => updateSelectedDay((cur) => ({ ...cur, closed: true }))}
              className={`py-2 rounded-xl text-xs font-bold border transition ${
                selEffective.closed
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Dia Fechado / Folga
            </button>
          </div>

          {/* Horários e Vagas deste Dia */}
          {!selEffective.closed && (
            isExactTimeSegment ? (
              <div className="space-y-2.5">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-amber-900 leading-snug">
                    <strong>Modo Bloqueio:</strong> clique em um horário abaixo apenas para bloquear ou liberar a vaga.
                  </p>
                  {onRequestBook && (
                    <button
                      type="button"
                      onClick={() => onRequestBook(selectedDate)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold shrink-0 transition"
                    >
                      + {tenant?.segment === 'educacao' ? 'Marcar Aula neste dia' : 'Marcar Sessão neste dia'}
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Bloquear / Liberar Horários
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    {selEffective.freeHoursCount} livres
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-72 overflow-y-auto pr-1">
                  {EXACT_TIME_SLOTS.filter((t) => selEffective.periods.includes(periodFromTime(t))).map((t) => {
                    const bookedOrder = orders.find((o) => {
                      if (!o.scheduled_for || o.status === 'cancelada') return false;
                      const s = fromScheduledIso(o.scheduled_for);
                      return s?.date === selectedDate && s?.time === t;
                    });
                    const isBlocked = selEffective.blockedTimes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={Boolean(bookedOrder)}
                        onClick={() => {
                          updateSelectedDay((cur) => {
                            const prevBlocked = cur.blockedTimes || [];
                            const nextBlocked = prevBlocked.includes(t)
                              ? prevBlocked.filter((x) => x !== t)
                              : [...prevBlocked, t];
                            return { ...cur, closed: false, blockedTimes: nextBlocked };
                          });
                        }}
                        className={`rounded-xl border p-2 text-left transition ${
                          bookedOrder
                            ? 'bg-amber-50 border-amber-300 cursor-default'
                            : isBlocked
                            ? 'bg-slate-100 border-slate-200 opacity-65 hover:opacity-100'
                            : 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-extrabold text-slate-900 tabular-nums">{t}</span>
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              bookedOrder
                                ? 'bg-amber-200/80 text-amber-900'
                                : isBlocked
                                ? 'bg-slate-200 text-slate-600'
                                : 'bg-emerald-200/70 text-emerald-800'
                            }`}
                          >
                            {bookedOrder ? 'Ocupado' : isBlocked ? 'Bloq.' : 'Livre'}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 truncate mt-1">
                          {bookedOrder ? bookedOrder.customer_name : isBlocked ? 'Indisponível' : 'Disponível'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Horários e Vagas neste Dia
              </span>
              {PERIODS.map((p) => {
                const enabled = selEffective.periods.includes(p.id);
                const cap = capacityForDatePeriod(selectedDate, p.id, cfg);
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-3 flex items-center justify-between gap-3 transition ${
                      enabled ? 'bg-sky-50/40 border-sky-200' : 'bg-slate-50 border-slate-200 opacity-70'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateSelectedDay((cur) => ({
                            ...cur,
                            closed: false,
                            periods: {
                              ...(cur.periods || {}),
                              [p.id]: { enabled: checked, capacity: cap },
                            },
                          }));
                        }}
                        className="w-4 h-4 accent-sky-600"
                      />
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">{p.label}</span>
                        <span className="text-[11px] text-slate-500">{p.hours}</span>
                      </div>
                    </label>
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-slate-500">Vagas:</span>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        disabled={!enabled}
                        value={cap}
                        onChange={(e) => {
                          const val = Math.max(1, Number(e.target.value) || 1);
                          updateSelectedDay((cur) => ({
                            ...cur,
                            closed: false,
                            periods: {
                              ...(cur.periods || {}),
                              [p.id]: { enabled: true, capacity: val },
                            },
                          }));
                        }}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-300 bg-white text-center font-bold text-slate-900"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            )
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Salvar Calendário</span>
          </button>
        </div>
      </div>

      {/* REGRA PADRÃO SEMANAL (MINIMIZÁVEL) */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowWeeklyDefaults((v) => !v)}
          className="w-full px-5 py-3.5 bg-slate-50/80 hover:bg-slate-100/70 flex items-center justify-between text-left transition"
        >
          <div className="flex items-center gap-2">
            {showWeeklyDefaults ? (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500" />
            )}
            <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Regra Padrão da Semana (Aplicada aos dias sem ajuste manual)
            </span>
          </div>
          <span className="text-[11px] font-semibold text-sky-700">
            {showWeeklyDefaults ? 'Minimizar' : 'Configurar padrão'}
          </span>
        </button>

        {showWeeklyDefaults && (
          <div className="p-4 sm:p-5 space-y-4 border-t border-slate-100 text-xs">
            <p className="text-slate-500">
              Defina turnos e vagas diferentes para cada dia da semana (ex.: <strong>Seg–Sex só Noite após 18h</strong>, <strong>Sábado o dia todo</strong>, <strong>Domingo só Manhã</strong>). O calendário acima se atualiza na hora.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] text-slate-400 uppercase">
                    <th className="py-2 pr-3 font-semibold">Dia da Semana</th>
                    {PERIODS.map((p) => (
                      <th key={p.id} className="py-2 px-2 font-semibold text-center">
                        {p.label} <span className="font-normal normal-case text-slate-400">({p.hours})</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[
                    { id: 1, label: 'Segunda-feira' },
                    { id: 2, label: 'Terça-feira' },
                    { id: 3, label: 'Quarta-feira' },
                    { id: 4, label: 'Quinta-feira' },
                    { id: 5, label: 'Sexta-feira' },
                    { id: 6, label: 'Sábado' },
                    { id: 0, label: 'Domingo' },
                  ].map((day) => {
                    const ws = cfg.weeklySchedule || buildDefaultWeeklySchedule(cfg.enabledWeekdays, cfg.enabledPeriods, cfg.capacityPerPeriod, cfg.saturdayNight);
                    const row = ws[day.id] || { manha: 0, tarde: 0, noite: 0 };
                    return (
                      <tr key={day.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 pr-3 font-bold text-slate-800 whitespace-nowrap">{day.label}</td>
                        {PERIODS.map((p) => {
                          const slots = row[p.id] || 0;
                          const enabled = slots > 0;
                          const setSlots = (nextVal: number) => {
                            setSavedMsg(null);
                            setCfg((prev) => {
                              const base = prev.weeklySchedule || buildDefaultWeeklySchedule(prev.enabledWeekdays, prev.enabledPeriods, prev.capacityPerPeriod, prev.saturdayNight);
                              return {
                                ...prev,
                                weeklySchedule: {
                                  ...base,
                                  [day.id]: {
                                    ...(base[day.id] || { manha: 0, tarde: 0, noite: 0 }),
                                    [p.id]: Math.max(0, Math.min(20, nextVal)),
                                  },
                                },
                              };
                            });
                          };
                          return (
                            <td key={p.id} className="py-2 px-2 text-center">
                              <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                                <input
                                  type="checkbox"
                                  checked={enabled}
                                  onChange={(e) => setSlots(e.target.checked ? 2 : 0)}
                                  className="w-3.5 h-3.5 accent-sky-600 cursor-pointer"
                                />
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  disabled={!enabled}
                                  value={slots}
                                  onChange={(e) => setSlots(Number(e.target.value) || 0)}
                                  className="w-11 px-1 py-0.5 rounded border border-slate-300 bg-white text-center font-bold text-slate-900 disabled:opacity-40"
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="inline-flex items-center gap-2 text-slate-700 font-medium">
                <span>Mostrar próximos</span>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={cfg.daysAhead}
                  onChange={(e) => {
                    setSavedMsg(null);
                    setCfg((prev) => ({ ...prev, daysAhead: Math.max(3, Math.min(30, Number(e.target.value) || 10)) }));
                  }}
                  className="w-14 px-2 py-1 rounded-lg border border-slate-300 text-center font-bold"
                />
                <span>dias disponíveis para o cliente</span>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold shadow-sm transition"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Salvar Grade & Calendário</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
