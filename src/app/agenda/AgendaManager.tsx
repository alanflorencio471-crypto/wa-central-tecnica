'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MapPin,
  AirVent,
  UserCheck,
  MessageSquare,
  Wrench,
  CheckCircle2,
  X,
  Loader2,
  Send,
  Search,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import AvailabilityCalendarEditor from './AvailabilityCalendarEditor';
import {
  AgendaAvailabilityConfig,
  DEFAULT_AGENDA_CONFIG,
  PERIODS,
  PeriodId,
  formatDateLong,
  fromScheduledIso,
  periodInfo,
  relativeDayLabel,
  todayIso,
  waLinkToCustomer,
} from '@/lib/agenda';
import { msgConfirmation, msgSchedulingLink } from '@/lib/whatsapp-messages';

interface Technician {
  id: string;
  full_name: string;
  role: string;
  phone?: string | null;
}

interface AgendaOrder {
  id: string;
  order_number: string;
  quote_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  customer_city?: string;
  technician_id?: string | null;
  technician_name?: string | null;
  equipment_brand?: string;
  equipment_model?: string;
  status: string;
  scheduled_for?: string | null;
  total_service?: number;
  share_token?: string | null;
  created_at: string;
  quotes?: { quote_number?: string; share_token?: string } | null;
}

function brl(v: number | undefined) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function AgendaManager({
  initialOrders,
  technicians,
  userRole,
  initialAgendaConfig = DEFAULT_AGENDA_CONFIG,
}: {
  initialOrders: AgendaOrder[];
  technicians: Technician[];
  userRole: string;
  initialAgendaConfig?: AgendaAvailabilityConfig;
}) {
  const [orders, setOrders] = useState<AgendaOrder[]>(initialOrders);
  const [tab, setTab] = useState<'aguardando' | 'agenda' | 'concluidas' | 'disponibilidade'>(() => {
    const hasUnscheduled = initialOrders.some((o) => !o.scheduled_for && o.status !== 'concluida');
    return hasUnscheduled ? 'aguardando' : 'agenda';
  });

  // Modal de agendamento manual pela equipe
  const [schedulingOrder, setSchedulingOrder] = useState<AgendaOrder | null>(null);
  const [pickDate, setPickDate] = useState<string>(todayIso());
  const [pickPeriod, setPickPeriod] = useState<PeriodId>('tarde');
  const [pickAddress, setPickAddress] = useState<string>('');
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);

  // Filtros
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | PeriodId>('all');
  const [techFilter, setTechFilter] = useState('all');
  const [collapsedDays, setCollapsedDays] = useState<Record<string, boolean>>({});

  const canManage = userRole === 'admin' || userRole === 'commercial';

  const cities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.customer_city).filter(Boolean) as string[])).sort(),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (cityFilter !== 'all' && (o.customer_city || '') !== cityFilter) return false;
      if (periodFilter !== 'all') {
        const s = fromScheduledIso(o.scheduled_for);
        if (!s || s.period !== periodFilter) return false;
      }
      if (techFilter === 'unassigned' && o.technician_name) return false;
      if (techFilter !== 'all' && techFilter !== 'unassigned' && o.technician_name !== techFilter) return false;
      if (!term) return true;
      return (
        o.customer_name.toLowerCase().includes(term) ||
        o.order_number.toLowerCase().includes(term) ||
        (o.quotes?.quote_number || '').toLowerCase().includes(term) ||
        (o.customer_city || '').toLowerCase().includes(term) ||
        (o.equipment_brand || '').toLowerCase().includes(term)
      );
    });
  }, [orders, search, cityFilter, periodFilter, techFilter]);

  const hasActiveFilter = Boolean(
    search.trim() || cityFilter !== 'all' || periodFilter !== 'all' || techFilter !== 'all'
  );

  const unscheduled = useMemo(
    () => filteredOrders.filter((o) => !o.scheduled_for && o.status !== 'concluida'),
    [filteredOrders]
  );

  const scheduledActive = useMemo(
    () =>
      filteredOrders
        .filter((o) => !!o.scheduled_for && o.status !== 'concluida')
        .sort((a, b) => (a.scheduled_for || '').localeCompare(b.scheduled_for || '')),
    [filteredOrders]
  );

  const completed = useMemo(() => filteredOrders.filter((o) => o.status === 'concluida'), [filteredOrders]);

  // Agrupa a agenda confirmada por dia (YYYY-MM-DD)
  const groupedByDay = useMemo(() => {
    const map = new Map<string, AgendaOrder[]>();
    scheduledActive.forEach((o) => {
      const s = fromScheduledIso(o.scheduled_for);
      const dayKey = s?.date || todayIso();
      if (!map.has(dayKey)) map.set(dayKey, []);
      map.get(dayKey)!.push(o);
    });
    return Array.from(map.entries());
  }, [scheduledActive]);

  function openScheduleModal(o: AgendaOrder) {
    const existing = fromScheduledIso(o.scheduled_for);
    setSchedulingOrder(o);
    setPickDate(existing?.date || todayIso());
    setPickPeriod(existing?.period || 'tarde');
    setPickAddress(o.customer_address || '');
  }

  // Abre automaticamente a OS específica quando vier via link direto (?os=OS-xxx)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetOs = params.get('os');
    if (!targetOs) return;
    const match = initialOrders.find(
      (o) => o.order_number.toLowerCase() === targetOs.trim().toLowerCase()
    );
    if (match) {
      setSearch(match.order_number);
      if (match.status === 'concluida') {
        setTab('concluidas');
      } else if (!match.scheduled_for) {
        setTab('aguardando');
        if (canManage) openScheduleModal(match);
      } else {
        setTab('agenda');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSaveSchedule() {
    if (!schedulingOrder) return;
    setSavingSchedule(true);
    try {
      const res = await fetch('/manual/api/public/agenda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: schedulingOrder.id,
          date: pickDate,
          period: pickPeriod,
          address: pickAddress,
          source: 'equipe',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar agendamento.');

      setOrders((prev) =>
        prev.map((o) =>
          o.id === schedulingOrder.id
            ? {
                ...o,
                scheduled_for: json.workOrder?.scheduled_for,
                customer_address: json.workOrder?.customer_address || pickAddress || o.customer_address,
              }
            : o
        )
      );
      setSchedulingOrder(null);
      setTab('agenda');
    } catch (e: any) {
      alert(e.message);
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleAssignTech(orderId: string, techId: string) {
    const tech = technicians.find((t) => t.id === techId);
    setAssigningId(orderId);
    try {
      const res = await fetch('/manual/api/work-orders/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: orderId,
          technicianId: tech ? tech.id : null,
          technicianName: tech ? tech.full_name : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao atribuir técnico.');

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                technician_id: tech ? tech.id : null,
                technician_name: tech ? tech.full_name : null,
              }
            : o
        )
      );
    } catch (e: any) {
      alert(e.message);
    } finally {
      setAssigningId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Abas principais */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
        <button
          type="button"
          onClick={() => setTab('aguardando')}
          className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-medium transition flex items-center justify-center gap-2 ${
            tab === 'aguardando'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Aguardando</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[11px] ${
              tab === 'aguardando' ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-800'
            }`}
          >
            {unscheduled.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('agenda')}
          className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-medium transition flex items-center justify-center gap-2 ${
            tab === 'agenda'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Agenda Confirmada</span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[11px] ${
              tab === 'agenda' ? 'bg-white/20 text-white' : 'bg-sky-50 text-sky-800'
            }`}
          >
            {scheduledActive.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('concluidas')}
          className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-medium transition flex items-center justify-center gap-2 ${
            tab === 'concluidas'
              ? 'bg-slate-900 text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Concluídas ({completed.length})</span>
        </button>

        {canManage && (
          <button
            type="button"
            onClick={() => setTab('disponibilidade')}
            className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-medium transition flex items-center justify-center gap-2 sm:ml-auto ${
              tab === 'disponibilidade'
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Disponibilidade</span>
          </button>
        )}
      </div>

      {/* Barra de Filtros */}
      {tab !== 'disponibilidade' && (
      <div className="bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cliente, OS, cidade ou aparelho..."
            className="w-full h-8 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          aria-label="Filtrar por cidade"
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:border-sky-500"
        >
          <option value="all">Todas as cidades</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        {tab !== 'aguardando' && (
          <select
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as 'all' | PeriodId)}
            aria-label="Filtrar por período"
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todos os períodos</option>
            {PERIODS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label} ({p.hours})
              </option>
            ))}
          </select>
        )}

        {canManage && (
          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            aria-label="Filtrar por técnico"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todos os técnicos</option>
            <option value="unassigned">Sem técnico definido</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.full_name}>
                {t.full_name}
              </option>
            ))}
          </select>
        )}

        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCityFilter('all');
              setPeriodFilter('all');
              setTechFilter('all');
            }}
            className="px-2.5 py-1.5 rounded-lg text-sky-700 hover:bg-sky-50 font-semibold transition"
          >
            Limpar filtros
          </button>
        )}
      </div>
      )}

      {/* ABA 1: AGUARDANDO AGENDAMENTO */}
      {tab === 'aguardando' && (
        <div className="space-y-3">
          {unscheduled.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Nenhum atendimento aprovado aguardando data no momento.
            </div>
          ) : (
            unscheduled.map((o) => {
              const quoteToken = o.quotes?.share_token;
              const quoteNum = o.quotes?.quote_number || o.order_number;
              const waScheduleUrl = quoteToken
                ? waLinkToCustomer(
                    o.customer_phone,
                    msgSchedulingLink({
                      customerName: o.customer_name,
                      quoteNumber: quoteNum,
                      quoteToken,
                    })
                  )
                : null;

              return (
                <div
                  key={o.id}
                  className="bg-white rounded-2xl border border-amber-200 p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-black text-slate-900 text-sm">{o.order_number}</span>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        Sem data definida
                      </span>
                      {canManage && (
                        <span className="text-xs font-semibold text-slate-700">{brl(o.total_service)}</span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-800">{o.customer_name}</p>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {o.customer_city || 'Indaiatuba'}
                        {o.customer_address ? ` • ${o.customer_address}` : ''}
                      </span>
                      {o.equipment_brand && (
                        <span className="inline-flex items-center gap-1">
                          <AirVent className="w-3.5 h-3.5 text-sky-600" />
                          {o.equipment_brand} {o.equipment_model ? `• ${o.equipment_model}` : ''}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openScheduleModal(o)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm transition"
                      >
                        <Calendar className="w-3.5 h-3.5" /> Definir Data & Técnico
                      </button>
                    )}

                    {waScheduleUrl && (
                      <a
                        href={waScheduleUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold text-xs transition"
                      >
                        <Send className="w-3.5 h-3.5" /> Enviar Link de Agenda
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ABA 2: AGENDA CONFIRMADA AGRUPADA POR DIA */}
      {tab === 'agenda' && (
        <div className="space-y-6">
          {groupedByDay.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Nenhum atendimento agendado para os próximos dias.
            </div>
          ) : (
            groupedByDay.map(([day, dayOrders]) => {
              const rel = relativeDayLabel(day);
              const isDayCollapsed = Boolean(collapsedDays[day]);
              return (
                <div key={day} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCollapsedDays((prev) => ({ ...prev, [day]: !isDayCollapsed }))}
                    className="w-full px-4 py-3 bg-slate-50/80 hover:bg-slate-100/70 border-b border-slate-100 flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="flex items-center gap-2">
                      {isDayCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-slate-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500" />
                      )}
                      <span className="text-sm font-black text-slate-900 capitalize">
                        {rel ? `${rel} — ${formatDateLong(day)}` : formatDateLong(day)}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                        {dayOrders.length} {dayOrders.length === 1 ? 'atendimento' : 'atendimentos'}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-sky-700">
                      {isDayCollapsed ? 'Maximizar' : 'Minimizar'}
                    </span>
                  </button>

                  {!isDayCollapsed && (
                  <div className="p-3 space-y-2.5">
                    {dayOrders.map((o) => {
                      const s = fromScheduledIso(o.scheduled_for);
                      const period = s ? periodInfo(s.period) : null;
                      const waConfirmUrl = o.scheduled_for
                        ? waLinkToCustomer(
                            o.customer_phone,
                            msgConfirmation({
                              customerName: o.customer_name,
                              scheduledFor: o.scheduled_for,
                              technicianName: o.technician_name,
                              address: o.customer_address || o.customer_city,
                              workOrderToken: o.share_token,
                            })
                          )
                        : null;

                      return (
                        <div
                          key={o.id}
                          className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              {period && (
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                                  {period.label} ({period.hours})
                                </span>
                              )}
                              <span className="font-black text-slate-900 text-sm">{o.order_number}</span>
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
                                {o.status.replace('_', ' ')}
                              </span>
                            </div>

                            <p className="text-sm font-bold text-slate-800">
                              {o.customer_name}
                              {canManage && (
                                <span className="text-xs font-normal text-slate-500">
                                  {' '}• {brl(o.total_service)}
                                </span>
                              )}
                            </p>

                            <p className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                {o.customer_city || 'Indaiatuba'}
                                {o.customer_address ? ` — ${o.customer_address}` : ''}
                              </span>
                              {o.equipment_brand && (
                                <span className="inline-flex items-center gap-1">
                                  <AirVent className="w-3.5 h-3.5 text-sky-600" />
                                  {o.equipment_brand} {o.equipment_model ? `• ${o.equipment_model}` : ''}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Atribuição de Técnico */}
                            {canManage ? (
                              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                                <UserCheck className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <select
                                  value={o.technician_id || ''}
                                  disabled={assigningId === o.id}
                                  onChange={(e) => handleAssignTech(o.id, e.target.value)}
                                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
                                >
                                  <option value="">Sem técnico</option>
                                  {technicians.map((t) => (
                                    <option key={t.id} value={t.id}>
                                      {t.full_name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              o.technician_name && (
                                <span className="text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl">
                                  Técnico: {o.technician_name}
                                </span>
                              )
                            )}

                            {canManage && o.technician_id && (() => {
                              const tech = technicians.find((t) => t.id === o.technician_id);
                              const techPhone = (tech?.phone || '').replace(/\D/g, '');
                              const techMsg = [
                                `🔧 *Nova OS Escalada — ${o.order_number}*`,
                                `👤 Cliente: ${o.customer_name}`,
                                `📍 Local: ${o.customer_city || 'Indaiatuba'}${o.customer_address ? ` — ${o.customer_address}` : ''}`,
                                o.scheduled_for ? `📅 Agenda: ${formatDateLong(fromScheduledIso(o.scheduled_for)?.date || '')} (${period?.label || ''})` : '',
                                o.equipment_brand ? `❄️ Equipamento: ${o.equipment_brand}${o.equipment_model ? ` • ${o.equipment_model}` : ''}` : '',
                                `📲 Abrir OS e Fotos: https://wa-central-tecnica.vercel.app/manual/ordens-servico?os=${encodeURIComponent(o.order_number)}`,
                              ]
                                .filter(Boolean)
                                .join('\n');
                              const dispatchUrl = techPhone.length >= 10
                                ? `https://wa.me/${techPhone.startsWith('55') ? techPhone : `55${techPhone}`}?text=${encodeURIComponent(techMsg)}`
                                : `https://api.whatsapp.com/send?text=${encodeURIComponent(techMsg)}`;
                              return (
                                <a
                                  href={dispatchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Enviar detalhes da OS no WhatsApp do técnico"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-semibold text-xs transition"
                                >
                                  <Send className="w-3.5 h-3.5" /> Notificar Técnico
                                </a>
                              );
                            })()}

                            {canManage && (
                              <button
                                type="button"
                                onClick={() => openScheduleModal(o)}
                                className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                              >
                                Reagendar
                              </button>
                            )}

                            {waConfirmUrl && (
                              <a
                                href={waConfirmUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition"
                                title="Enviar confirmação com dia, período e link de rastreio"
                              >
                                <MessageSquare className="w-3.5 h-3.5" /> Confirmar WhatsApp
                              </a>
                            )}

                            <Link
                              href={`/ordens-servico?os=${encodeURIComponent(o.order_number)}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                            >
                              <Wrench className="w-3.5 h-3.5" /> Abrir OS
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* ABA 3: CONCLUÍDAS */}
      {tab === 'concluidas' && (
        <div className="space-y-2.5">
          {completed.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500 text-sm">
              Nenhum atendimento concluído ainda.
            </div>
          ) : (
            completed.map((o) => (
              <div
                key={o.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <span className="font-bold text-slate-900 text-sm">{o.order_number}</span>
                  <span className="text-sm text-slate-700 ml-2">{o.customer_name}</span>
                  <span className="text-xs text-slate-400 block">
                    {o.customer_city} {o.technician_name ? `• Técnico: ${o.technician_name}` : ''}
                  </span>
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  Concluída{canManage ? ` • ${brl(o.total_service)}` : ''}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {/* ABA 4: CALENDÁRIO VISUAL DE DISPONIBILIDADE (MESES, DIAS, HORÁRIOS E VAGAS) */}
      {tab === 'disponibilidade' && canManage && (
        <AvailabilityCalendarEditor initialConfig={initialAgendaConfig} />
      )}

      {/* MODAL DE AGENDAMENTO PELA EQUIPE */}
      {schedulingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-sky-600 uppercase">Agendar Atendimento</span>
                <h3 className="text-base font-black text-slate-900">
                  {schedulingOrder.order_number} — {schedulingOrder.customer_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Data do Atendimento</label>
                <input
                  type="date"
                  value={pickDate}
                  min={todayIso()}
                  onChange={(e) => setPickDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Período</label>
                <div className="grid grid-cols-3 gap-2">
                  {PERIODS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPickPeriod(p.id)}
                      className={`py-2 px-2 rounded-xl border text-xs font-bold transition ${
                        pickPeriod === p.id
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                      <span className="block text-[10px] font-normal opacity-80">{p.hours}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Endereço / Acesso</label>
                <input
                  type="text"
                  value={pickAddress}
                  onChange={(e) => setPickAddress(e.target.value)}
                  placeholder="Rua, número, bairro, ponto de referência..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSchedulingOrder(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveSchedule}
                disabled={savingSchedule || !pickDate}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs"
              >
                {savingSchedule ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calendar className="w-4 h-4" />}
                Salvar na Agenda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
