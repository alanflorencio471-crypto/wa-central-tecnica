'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  AgendaAvailabilityConfig,
  EXACT_TIME_SLOTS,
  capacityForDatePeriod,
  formatDateLong,
  fromScheduledIso,
  periodFromTime,
  periodsForDate,
  todayIso,
} from '@/lib/agenda';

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

export function EducationCalendarViews({
  mode,
  orders,
  agendaConfig,
  unitSingular = 'Aula',
  onBookDate,
  onCompleteOrder,
  onSelectDayMode,
}: {
  mode: 'dia' | 'mes';
  orders: Array<{
    id: string;
    customer_name: string;
    scheduled_for?: string | null;
    status: string;
    total_service?: number;
  }>;
  agendaConfig: AgendaAvailabilityConfig;
  unitSingular?: string;
  onBookDate: (dateIso: string) => void;
  onCompleteOrder: (order: any) => void;
  onSelectDayMode: (dateIso: string) => void;
}) {
  const today = todayIso();
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [initY, initM] = today.split('-').map(Number);
  const [viewYear, setViewYear] = useState<number>(initY);
  const [viewMonth, setViewMonth] = useState<number>(initM - 1);

  function shiftDay(delta: number) {
    const d = new Date(`${selectedDay}T12:00:00-03:00`);
    d.setUTCDate(d.getUTCDate() + delta);
    setSelectedDay(d.toISOString().slice(0, 10));
  }

  // Mapa de aulas por data
  const ordersByDate = useMemo(() => {
    const map = new Map<string, Array<{ order: any; time: string }>>();
    for (const o of orders) {
      if (!o.scheduled_for || o.status === 'cancelada') continue;
      const parsed = fromScheduledIso(o.scheduled_for);
      if (!parsed) continue;
      const list = map.get(parsed.date) || [];
      list.push({ order: o, time: parsed.time || '14:00' });
      map.set(parsed.date, list);
    }
    return map;
  }, [orders]);

  // ==================== VISÃO DO DIA (HORÁRIOS & VAGAS) ====================
  if (mode === 'dia') {
    const dayOverride = agendaConfig?.dateOverrides?.[selectedDay];
    const isClosed = Boolean(dayOverride?.closed);
    const blockedTimes = Array.isArray(dayOverride?.blockedTimes) ? dayOverride.blockedTimes : [];
    const activePeriods = periodsForDate(selectedDay, agendaConfig);
    const dayItems = ordersByDate.get(selectedDay) || [];

    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftDay(-1)}
              className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDay}
              onChange={(e) => e.target.value && setSelectedDay(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold"
            />
            <button
              type="button"
              onClick={() => shiftDay(1)}
              className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDay(today)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold"
            >
              Hoje
            </button>
          </div>
          <div className="text-xs font-bold text-slate-800">{formatDateLong(selectedDay)}</div>
        </div>

        {isClosed || activePeriods.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/70">
            Dia sem expediente configurado. Ajuste na aba <strong>Dias, Horários &amp; Vagas</strong> se quiser abrir vagas neste dia.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {Array.from(new Set([...EXACT_TIME_SLOTS, ...dayItems.map((x) => x.time)]))
              .sort()
              .filter((slotTime) => {
                const pId = periodFromTime(slotTime);
                const periodOpen = activePeriods.includes(pId);
                const hasOrder = dayItems.some((x) => x.time === slotTime);
                return periodOpen || hasOrder;
              })
              .map((slotTime) => {
              const pId = periodFromTime(slotTime);
              const periodOpen = activePeriods.includes(pId);
              const atSlot = dayItems.filter((x) => x.time === slotTime);
              const isBlocked = (!periodOpen && atSlot.length === 0) || blockedTimes.includes(slotTime);
              const freeVagas = !periodOpen || isBlocked ? 0 : Math.max(0, 1 - atSlot.length);

              return (
                <div
                  key={slotTime}
                  className={`py-2.5 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isBlocked && atSlot.length === 0 ? 'opacity-55 bg-slate-50/70' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" /> {slotTime}
                    </span>

                    {atSlot.length > 0 ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-sky-50 text-sky-900 border-sky-200">
                        Ocupado
                      </span>
                    ) : isBlocked ? (
                      <span className="text-[11px] font-semibold text-slate-400">Horário bloqueado</span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-emerald-50 text-emerald-800 border-emerald-200">
                        Livre
                      </span>
                    )}

                    {atSlot.map(({ order }) => {
                      const isFixed = order.service_type === 'compromisso_fixo';
                      return (
                        <div
                          key={order.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs ${
                            isFixed
                              ? 'bg-slate-100 border-slate-200 text-slate-700'
                              : 'bg-sky-50 border-sky-200'
                          }`}
                        >
                          <strong className="text-slate-900">{order.customer_name}</strong>
                          {!isFixed && order.technician_name && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white/80 border border-slate-200 text-slate-600">
                              👩‍🏫 {order.technician_name.split(' ')[0]}
                            </span>
                          )}
                          {!isFixed && (
                            <>
                              {order.status === 'concluida' ? (
                                <span className="text-[10px] font-bold text-emerald-700">✓ Concluída</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onCompleteOrder(order)}
                                  className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-700 text-white hover:bg-emerald-800"
                                  title={`Marcar ${unitSingular.toLowerCase()} como realizada`}
                                >
                                  ✓ Presença
                                </button>
                              )}
                              <Link
                                href="/trilhas"
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white border border-sky-200 text-sky-900 hover:bg-sky-100 inline-flex items-center gap-0.5"
                              >
                                <Sparkles className="w-2.5 h-2.5" /> Trilha
                              </Link>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {!isBlocked && freeVagas > 0 && (
                    <button
                      type="button"
                      onClick={() => onBookDate(selectedDay)}
                      className="h-7 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 self-start sm:self-center"
                    >
                      <Plus className="w-3 h-3" /> Marcar {unitSingular}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ==================== VISÃO MENSAL (CALENDÁRIO COMPLETO) ====================
  const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1, 12)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0, 12)).getUTCDate();
  const cells: (string | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-emerald-700" />
          <h3 className="text-sm font-bold text-slate-900">
            {MONTH_NAMES[viewMonth]} de {viewYear}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (viewMonth === 0) {
                setViewYear((y) => y - 1);
                setViewMonth(11);
              } else setViewMonth((m) => m - 1);
            }}
            className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (viewMonth === 11) {
                setViewYear((y) => y + 1);
                setViewMonth(0);
              } else setViewMonth((m) => m + 1);
            }}
            className="h-8 w-8 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase text-slate-400">
        {WEEKDAY_HEADERS.map((h) => (
          <div key={h} className="py-1">
            {h}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((dateIso, idx) => {
          if (!dateIso) {
            return <div key={`empty-${idx}`} className="min-h-[82px] rounded-xl bg-slate-50/40" />;
          }
          const dayNum = Number(dateIso.slice(8, 10));
          const items = (ordersByDate.get(dateIso) || []).sort((a, b) => a.time.localeCompare(b.time));
          const activePeriods = periodsForDate(dateIso, agendaConfig);
          const dayOverride = agendaConfig?.dateOverrides?.[dateIso];
          const isClosed = Boolean(dayOverride?.closed) || activePeriods.length === 0;
          const isToday = dateIso === today;

          return (
            <button
              key={dateIso}
              type="button"
              onClick={() => {
                setSelectedDay(dateIso);
                onSelectDayMode(dateIso);
              }}
              className={`min-h-[58px] sm:min-h-[88px] p-1.5 sm:p-2 rounded-xl border text-left flex flex-col justify-between transition ${
                isToday
                  ? 'border-emerald-600 bg-emerald-50/30'
                  : isClosed
                  ? 'border-slate-100 bg-slate-50/60 opacity-60'
                  : 'border-slate-200 hover:border-slate-400 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-[11px] sm:text-xs font-bold ${isToday ? 'text-emerald-800' : 'text-slate-700'}`}>
                  {dayNum}
                </span>
                {items.length > 0 && (
                  <span className="hidden sm:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-900">
                    {items.length}
                  </span>
                )}
              </div>

              {/* Versão compacta para celular (<sm): só o número de aulas ou pontinho livre */}
              <div className="sm:hidden mt-1 flex items-center justify-center">
                {items.length > 0 ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-700 text-white text-[10px] font-bold flex items-center justify-center">
                    {items.length}
                  </span>
                ) : !isClosed ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                ) : null}
              </div>

              {/* Versão desktop (sm+): lista de horários e nomes */}
              <div className="hidden sm:block space-y-0.5 mt-1 overflow-hidden">
                {items.slice(0, 3).map(({ order, time }) => (
                  <div
                    key={order.id}
                    className="text-[10px] truncate px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 font-medium"
                  >
                    <span className="font-mono text-slate-500">{time}</span> {order.customer_name.split(' ')[0]}
                  </div>
                ))}
                {items.length > 3 && (
                  <div className="text-[9px] font-bold text-slate-500 pl-1">+{items.length - 3} mais</div>
                )}
                {items.length === 0 && !isClosed && (
                  <span className="text-[9px] text-emerald-700 font-medium">Com vagas</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
