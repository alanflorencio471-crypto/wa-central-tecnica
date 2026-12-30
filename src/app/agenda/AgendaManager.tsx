'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar,
  Clock,
  MessageSquare,
  Wrench,
  CheckCircle2,
  Loader2,
  Send,
  Search,
  SlidersHorizontal,
  FileText,
  ArrowRight,
  CalendarClock,
  CalendarPlus,
  DollarSign,
} from 'lucide-react';
import AvailabilityCalendarEditor from './AvailabilityCalendarEditor';
import { QuickBookClassModal } from '@/components/agenda/QuickBookClassModal';
import { PatientPaymentModal } from '@/components/agenda/PatientPaymentModal';
import { EducationCalendarViews } from '@/components/agenda/EducationCalendarViews';
import {
  AgendaAvailabilityConfig,
  DEFAULT_AGENDA_CONFIG,
  PERIODS,
  EXACT_TIME_SLOTS,
  PeriodId,
  formatDateLong,
  fromScheduledIso,
  periodFromTime,
  periodInfo,
  publicOriginForTenant,
  relativeDayLabel,
  todayIso,
  waLinkToCustomer,
} from '@/lib/agenda';
import { msgConfirmation, msgSchedulingLink, msgTechFieldDispatch, waLinkToTech } from '@/lib/whatsapp-messages';
import { ModalShell } from '@/components/ui/ModalShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useTenant } from '@/components/tenant/TenantProvider';
import { getBusinessSkill } from '@/lib/business-skills';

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
  const { tenant } = useTenant();
  const skill = getBusinessSkill(tenant?.segment, tenant?.slug);
  const isExactTimeSegment =
    tenant?.segment === 'educacao' || tenant?.segment === 'saude_estetica';
  const [orders, setOrders] = useState<AgendaOrder[]>(initialOrders);
  const [agendaConfig, setAgendaConfig] = useState<AgendaAvailabilityConfig>(initialAgendaConfig);
  const [view, setView] = useState<'escala' | 'concluidas' | 'disponibilidade'>('escala');
  const [eduCalSubView, setEduCalSubView] = useState<'dia' | 'lista' | 'mes'>('dia');
  const [generatingRecurring, setGeneratingRecurring] = useState(false);
  const [mobilePane, setMobilePane] = useState<'aguardando' | 'confirmados'>(() =>
    initialOrders.some((o) => !o.scheduled_for && o.status !== 'concluida') ? 'aguardando' : 'confirmados'
  );

  // Modal de agendamento (Data + Período/Horário Exato + Endereço + Técnico opcional)
  const [schedulingOrder, setSchedulingOrder] = useState<AgendaOrder | null>(null);
  const [pickDate, setPickDate] = useState<string>(todayIso());
  const [pickPeriod, setPickPeriod] = useState<PeriodId>('tarde');
  const [pickExactTime, setPickExactTime] = useState<string>('14:00');
  const [pickAddress, setPickAddress] = useState<string>('');
  const [pickTechId, setPickTechId] = useState<string>('');
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [quickBookOpen, setQuickBookOpen] = useState(false);
  const [quickBookDate, setQuickBookDate] = useState<string | undefined>(undefined);
  const [quickBookPrefill, setQuickBookPrefill] = useState<{
    name?: string;
    phone?: string;
    guardianName?: string;
    followupId?: string;
  } | null>(null);
  const [paymentCustomerName, setPaymentCustomerName] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [uiNotice, setUiNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  async function handleGenerateRecurringMonth() {
    setGeneratingRecurring(true);
    setUiNotice(null);
    try {
      const res = await fetch('/api/agenda/recurring-month', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) {
        setUiNotice({ type: 'error', text: json.error || 'Erro ao gerar aulas recorrentes.' });
      } else {
        if (Array.isArray(json.orders) && json.orders.length > 0) {
          setOrders((prev) => [...prev, ...json.orders]);
        }
        setUiNotice({
          type: 'success',
          text:
            json.createdCount > 0
              ? `${json.createdCount} horários recorrentes deste mês gerados na agenda!`
              : json.message || 'Todos os horários recorrentes deste mês já estavam na agenda.',
        });
      }
    } catch {
      setUiNotice({ type: 'error', text: 'Erro de conexão ao gerar recorrência mensal.' });
    } finally {
      setGeneratingRecurring(false);
    }
  }

  async function handleCompleteClass(o: AgendaOrder) {
    setBusyOrderId(o.id);
    setUiNotice(null);
    try {
      const res = await fetch('/api/agenda/book-class', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: o.id,
          summary: o.equipment_brand ? `Conteúdo trabalhado: ${o.equipment_brand}.` : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Erro ao registrar atendimento.');
      setOrders((prev) => prev.map((item) => (item.id === o.id ? { ...item, status: 'concluida' } : item)));
      const pkg = json?.activePackage;
      const pkgMsg =
        pkg && typeof pkg.total_sessions === 'number'
          ? ` Saldo do pacote: restam ${Math.max(0, pkg.total_sessions - pkg.used_sessions)} de ${pkg.total_sessions}.`
          : '';
      setUiNotice({
        type: 'success',
        text: `${tenant?.segment === 'educacao' ? 'Aula registrada' : 'Sessão registrada'} para ${o.customer_name}.${pkgMsg}`,
      });
    } catch (e: any) {
      setUiNotice({ type: 'error', text: e?.message || 'Erro ao concluir atendimento.' });
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleCancelOccurrence(o: AgendaOrder) {
    setBusyOrderId(o.id);
    setUiNotice(null);
    try {
      const res = await fetch(`/api/agenda/book-class?workOrderId=${encodeURIComponent(o.id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Erro ao cancelar horário.');
      setOrders((prev) => prev.filter((item) => item.id !== o.id));
      setUiNotice({
        type: 'success',
        text: `Horário de ${o.customer_name} cancelado e vaga liberada.`,
      });
    } catch (e: any) {
      setUiNotice({ type: 'error', text: e?.message || 'Erro ao cancelar.' });
    } finally {
      setBusyOrderId(null);
    }
  }

  // Filtros
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState<'all' | PeriodId>('all');
  const [techFilter, setTechFilter] = useState('all');

  const canManage =
    userRole === 'owner' || userRole === 'admin' || userRole === 'manager' || userRole === 'commercial';

  const cities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.customer_city).filter(Boolean) as string[])).sort(),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (cityFilter !== 'all' && (o.customer_city || '') !== cityFilter) return false;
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
  }, [orders, search, cityFilter, techFilter]);

  const unscheduled = useMemo(
    () => filteredOrders.filter((o) => !o.scheduled_for && o.status !== 'concluida'),
    [filteredOrders]
  );

  const scheduledActive = useMemo(
    () =>
      filteredOrders
        .filter((o) => {
          if (!o.scheduled_for || o.status === 'concluida') return false;
          if (periodFilter !== 'all') {
            const s = fromScheduledIso(o.scheduled_for);
            if (!s || s.period !== periodFilter) return false;
          }
          return true;
        })
        .sort((a, b) => (a.scheduled_for || '').localeCompare(b.scheduled_for || '')),
    [filteredOrders, periodFilter]
  );

  const completed = useMemo(() => filteredOrders.filter((o) => o.status === 'concluida'), [filteredOrders]);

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

  const hasActiveFilter = Boolean(
    search.trim() || cityFilter !== 'all' || periodFilter !== 'all' || techFilter !== 'all'
  );

  function openScheduleModal(o: AgendaOrder) {
    const existing = fromScheduledIso(o.scheduled_for);
    setSchedulingOrder(o);
    setPickDate(existing?.date || todayIso());
    setPickPeriod(existing?.period || 'tarde');
    setPickExactTime(existing?.time || '14:00');
    setPickAddress(o.customer_address || '');
    setPickTechId(o.technician_id || '');
    setUiNotice(null);
  }

  const bookedTimesOnPickDate = useMemo(() => {
    const set = new Set<string>();
    for (const o of orders) {
      if (!o.scheduled_for || o.status === 'cancelada' || o.id === schedulingOrder?.id) continue;
      const s = fromScheduledIso(o.scheduled_for);
      if (s && s.date === pickDate) set.add(s.time);
    }
    return set;
  }, [orders, pickDate, schedulingOrder?.id]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bookName = params.get('bookName');
    if (bookName) {
      setQuickBookPrefill({
        name: bookName,
        phone: params.get('bookPhone') || '',
        guardianName: params.get('bookGuardian') || '',
        followupId: params.get('followupId') || undefined,
      });
      setQuickBookOpen(true);
      return;
    }
    const targetOs = params.get('os');
    if (!targetOs) return;
    const match = initialOrders.find(
      (o) => o.order_number.toLowerCase() === targetOs.trim().toLowerCase()
    );
    if (match) {
      setSearch(match.order_number);
      if (match.status === 'concluida') {
        setView('concluidas');
      } else {
        setView('escala');
        if (!match.scheduled_for && canManage) {
          setMobilePane('aguardando');
          openScheduleModal(match);
        } else {
          setMobilePane('confirmados');
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAssignTech(orderId: string, techId: string) {
    const tech = technicians.find((t) => t.id === techId);
    setAssigningId(orderId);
    setUiNotice(null);
    try {
      const res = await fetch('/api/work-orders/assign', {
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
      setUiNotice({
        type: 'success',
        text: tech ? `Técnico ${tech.full_name} atribuído.` : 'Técnico removido do atendimento.',
      });
    } catch (e: any) {
      setUiNotice({ type: 'error', text: e.message || 'Erro ao atribuir técnico.' });
    } finally {
      setAssigningId(null);
    }
  }

  async function handleSaveSchedule() {
    if (!schedulingOrder) return;
    setSavingSchedule(true);
    setUiNotice(null);
    try {
      const isRescheduleExact = isExactTimeSegment;
      const res = await fetch(isRescheduleExact ? '/api/agenda/book-class' : '/api/public/agenda', {
        method: isRescheduleExact ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: schedulingOrder.id,
          date: pickDate,
          period: isExactTimeSegment ? periodFromTime(pickExactTime) : pickPeriod,
          exactTime: isExactTimeSegment ? pickExactTime : undefined,
          address: pickAddress,
          source: 'equipe',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar agendamento.');

      let nextTechId = schedulingOrder.technician_id || null;
      let nextTechName = schedulingOrder.technician_name || null;

      if (canManage && pickTechId !== (schedulingOrder.technician_id || '')) {
        const tech = technicians.find((t) => t.id === pickTechId);
        const assignRes = await fetch('/api/work-orders/assign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workOrderId: schedulingOrder.id,
            technicianId: tech ? tech.id : null,
            technicianName: tech ? tech.full_name : null,
          }),
        });
        if (assignRes.ok) {
          nextTechId = tech ? tech.id : null;
          nextTechName = tech ? tech.full_name : null;
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === schedulingOrder.id
            ? {
                ...o,
                scheduled_for: json.workOrder?.scheduled_for,
                customer_address: json.workOrder?.customer_address || pickAddress || o.customer_address,
                technician_id: nextTechId,
                technician_name: nextTechName,
              }
            : o
        )
      );
      setSchedulingOrder(null);
      setMobilePane('confirmados');
      setUiNotice({ type: 'success', text: `Atendimento ${schedulingOrder.order_number} agendado.` });
    } catch (e: any) {
      setUiNotice({ type: 'error', text: e.message || 'Erro ao agendar atendimento.' });
    } finally {
      setSavingSchedule(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Navegação de visão estilo Linear (wrap limpo no celular) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setView('escala')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition inline-flex items-center gap-1.5 ${
              view === 'escala'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            Escala ({unscheduled.length + scheduledActive.length})
          </button>

          <button
            type="button"
            onClick={() => setView('concluidas')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition inline-flex items-center gap-1.5 ${
              view === 'concluidas'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Concluídas ({completed.length})
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setView('disponibilidade')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition inline-flex items-center gap-1.5 ${
                view === 'disponibilidade'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              {isExactTimeSegment ? 'Horários & Vagas' : 'Disponibilidade'}
            </button>
          )}

          {canManage && (
            <button
              type="button"
              onClick={() => {
                setQuickBookDate(undefined);
                setQuickBookOpen(true);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap bg-sky-600 hover:bg-sky-700 text-white transition inline-flex items-center gap-1.5"
            >
              <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
              {tenant?.segment === 'educacao'
                ? 'Marcar Aula'
                : tenant?.segment === 'saude_estetica'
                ? 'Marcar Sessão'
                : 'Novo Agendamento'}
            </button>
          )}
        </div>

        {/* Filtros inline enxutos */}
        {view !== 'disponibilidade' && (
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isExactTimeSegment
                    ? 'Buscar aluno, paciente ou assunto...'
                    : 'Buscar cliente, OS, cidade...'
                }
                className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filtrar por cidade"
              className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-sky-500"
            >
              <option value="all">Cidades</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {view === 'escala' && (
              <select
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value as 'all' | PeriodId)}
                aria-label="Filtrar por período"
                className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-sky-500"
              >
                <option value="all">Períodos</option>
                {PERIODS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            )}

            {canManage && !isExactTimeSegment && (
              <select
                value={techFilter}
                onChange={(e) => setTechFilter(e.target.value)}
                aria-label="Filtrar por técnico"
                className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-sky-500"
              >
                <option value="all">Técnicos</option>
                <option value="unassigned">Sem técnico</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.full_name}>{t.full_name}</option>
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
                className="text-xs font-medium text-sky-700 hover:underline px-1"
              >
                Limpar
              </button>
            )}
          </div>
        )}
      </div>

      {uiNotice && (
        <InlineAlert variant={uiNotice.type} onDismiss={() => setUiNotice(null)}>
          {uiNotice.text}
        </InlineAlert>
      )}

      {/* VISÃO 1: ESCALA EM SPLIT VIEW (PENDENTES À ESQUERDA + LINHA DO TEMPO À DIREITA) */}
      {view === 'escala' && (
        <div className="space-y-4">
          {isExactTimeSegment && (
            <div className="bg-white border border-slate-200 rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setEduCalSubView('dia')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    eduCalSubView === 'dia' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  📅 Dia (Horários &amp; Vagas)
                </button>
                <button
                  type="button"
                  onClick={() => setEduCalSubView('mes')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    eduCalSubView === 'mes' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  🗓️ Mês (Calendário)
                </button>
                <button
                  type="button"
                  onClick={() => setEduCalSubView('lista')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    eduCalSubView === 'lista' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  📋 Lista &amp; Remarcação
                </button>
              </div>

              {canManage && (
                <button
                  type="button"
                  disabled={generatingRecurring}
                  onClick={handleGenerateRecurringMonth}
                  className="h-8 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {generatingRecurring && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  🔄 Gerar Mês dos Alunos Recorrentes
                </button>
              )}
            </div>
          )}

          {isExactTimeSegment && (eduCalSubView === 'dia' || eduCalSubView === 'mes') ? (
            <EducationCalendarViews
              mode={eduCalSubView}
              orders={orders}
              agendaConfig={agendaConfig}
              unitSingular={tenant?.segment === 'educacao' ? 'Aula' : 'Sessão'}
              onBookDate={(d) => {
                setQuickBookDate(d);
                setQuickBookOpen(true);
              }}
              onCompleteOrder={handleCompleteClass}
              onSelectDayMode={() => setEduCalSubView('dia')}
            />
          ) : (
            <>
          {/* Alternador Mobile */}
          <div className="lg:hidden grid grid-cols-2 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMobilePane('aguardando')}
              className={`py-1.5 rounded-md transition ${
                mobilePane === 'aguardando' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Sem data ({unscheduled.length})
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('confirmados')}
              className={`py-1.5 rounded-md transition ${
                mobilePane === 'confirmados' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Agendados ({scheduledActive.length})
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* COLUNA ESQUERDA: FILA AGUARDANDO DATA */}
            <aside
              className={`lg:col-span-4 space-y-2.5 ${
                mobilePane === 'confirmados' ? 'hidden lg:block' : 'block'
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${unscheduled.length > 0 ? 'bg-amber-500' : 'bg-slate-300'}`} />
                  Aguardando data ({unscheduled.length})
                </h2>
              </div>

              {unscheduled.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                  Todos os atendimentos aprovados já têm data definida.
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                  {unscheduled.map((o) => {
                    const quoteToken = o.quotes?.share_token;
                    const quoteNum = o.quotes?.quote_number || o.order_number;
                    const waLink = quoteToken
                      ? waLinkToCustomer(
                          o.customer_phone,
                          msgSchedulingLink({
                            customerName: o.customer_name,
                            quoteNumber: quoteNum,
                            quoteToken,
                            baseUrl: publicOriginForTenant(tenant),
                          })
                        )
                      : null;

                    return (
                      <div key={o.id} className="p-3.5 space-y-2 border-l-4 border-l-amber-500 bg-amber-50/30 hover:bg-amber-50/55 transition">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-900 truncate">
                              {o.customer_name}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {o.order_number} · {o.customer_city || 'Indaiatuba'}
                            </p>
                          </div>
                          {canManage && Number(o.total_service) > 0 && (
                            <span className="text-xs font-semibold text-slate-700 shrink-0">
                              {brl(o.total_service)}
                            </span>
                          )}
                        </div>

                        {(o.equipment_brand || o.equipment_model) && (
                          <p className="text-[11px] text-slate-500 truncate">
                            {o.equipment_brand} {o.equipment_model ? `• ${o.equipment_model}` : ''}
                          </p>
                        )}

                        <div className="flex items-center gap-1.5 pt-1">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => openScheduleModal(o)}
                              className="flex-1 h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 transition"
                            >
                              Definir data <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Enviar link de agendamento no WhatsApp"
                              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-emerald-700 text-xs font-medium inline-flex items-center gap-1 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* COLUNA DIREITA: LINHA DO TEMPO POR DIA (SEM CARD DENTRO DE CARD) */}
            <section
              className={`lg:col-span-8 space-y-5 ${
                mobilePane === 'aguardando' ? 'hidden lg:block' : 'block'
              }`}
            >
              {groupedByDay.length === 0 ? (
                <EmptyState
                  icon={<Calendar className="w-5 h-5" />}
                  title={
                    tenant?.segment === 'educacao'
                      ? 'Nenhuma aula agendada'
                      : tenant?.segment === 'saude_estetica'
                      ? 'Nenhuma sessão agendada'
                      : 'Nenhum atendimento agendado'
                  }
                  description={
                    isExactTimeSegment
                      ? 'Clique em "Marcar Aula" acima para selecionar um aluno/paciente e escolher um horário livre.'
                      : 'Defina a data nos pedidos aguardando à esquerda ou envie o link de agenda ao cliente.'
                  }
                  action={
                    canManage ? (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickBookDate(undefined);
                          setQuickBookOpen(true);
                        }}
                        className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        {tenant?.segment === 'educacao'
                          ? 'Agendar Primeira Aula'
                          : tenant?.segment === 'saude_estetica'
                          ? 'Agendar Primeira Sessão'
                          : 'Novo Agendamento'}
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                groupedByDay.map(([dayKey, list]) => {
                  const rel = relativeDayLabel(dayKey);
                  return (
                    <div key={dayKey} className="space-y-2">
                      {/* Cabeçalho leve da data (direto no canvas) */}
                      <div className="flex items-center justify-between px-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 capitalize">
                            {formatDateLong(dayKey)}
                          </h3>
                          {rel && <StatusBadge label={rel} tone="info" dot={false} />}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {list.length} {list.length === 1 ? 'atendimento' : 'atendimentos'}
                        </span>
                      </div>

                      {/* 1 única tabela/lista limpa por dia */}
                      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                        {list.map((o) => {
                          const slot = fromScheduledIso(o.scheduled_for);
                          const period = slot ? periodInfo(slot.period) : null;
                          const waConfirmUrl =
                            o.scheduled_for && o.share_token
                              ? waLinkToCustomer(
                                  o.customer_phone,
                                  msgConfirmation({
                                    customerName: o.customer_name,
                                    scheduledFor: o.scheduled_for,
                                    technicianName: o.technician_name || tenant?.company_name || skill.labels.professional,
                                    address: o.customer_address || o.customer_city || undefined,
                                    workOrderToken: o.share_token,
                                    baseUrl: publicOriginForTenant(tenant),
                                  })
                                )
                              : null;

                          const tech = technicians.find((t) => t.id === o.technician_id);
                          const techPhone = (tech?.phone || '').replace(/\D/g, '');
                          const techDispatchUrl =
                            canManage && (o.share_token || o.technician_id)
                              ? waLinkToTech(
                                  techPhone,
                                  msgTechFieldDispatch({
                                    orderNumber: o.order_number,
                                    customerName: o.customer_name,
                                    customerCity: o.customer_city,
                                    customerAddress: o.customer_address,
                                    scheduledFor: o.scheduled_for,
                                    equipmentBrand: o.equipment_brand,
                                    equipmentModel: o.equipment_model,
                                    technicianName: o.technician_name || tech?.full_name,
                                    workOrderToken: o.share_token,
                                    baseUrl: publicOriginForTenant(tenant),
                                  })
                                )
                              : null;

                          return (
                            <div
                              key={o.id}
                              className={`p-3.5 sm:px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                                !o.technician_id
                                  ? 'border-l-4 border-l-amber-400 bg-amber-50/20 hover:bg-amber-50/40'
                                  : 'border-l-4 border-l-sky-500 hover:bg-slate-50/70'
                              }`}
                            >
                              {/* Esquerda: Período ou Horário Exato + Dados essenciais */}
                              <div className="flex items-start gap-3 min-w-0 flex-1">
                                <div className="w-16 shrink-0 pt-0.5">
                                  {isExactTimeSegment && slot?.time ? (
                                    <>
                                      <span className="text-sm font-bold text-slate-900 block tabular-nums">
                                        {slot.time}
                                      </span>
                                      <span className="text-[10px] text-slate-400 block">
                                        {period?.label || 'Marcado'}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="text-xs font-semibold text-slate-900 block">
                                        {period?.label || 'Horário'}
                                      </span>
                                      <span className="text-[10px] text-slate-400 block">
                                        {period?.hours || 'A combinar'}
                                      </span>
                                    </>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-semibold text-slate-900 truncate">
                                      {o.customer_name}
                                    </span>
                                    <span className="text-[11px] font-mono text-slate-400">
                                      {o.order_number}
                                    </span>
                                    {o.status === 'em_deslocamento' && (
                                      <StatusBadge label="A Caminho" tone="info" />
                                    )}
                                    {o.status === 'em_andamento' && (
                                      <StatusBadge label="Em Execução" tone="warning" />
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                    {o.customer_address
                                      ? `${o.customer_address} · ${o.customer_city || 'Indaiatuba'}`
                                      : o.customer_city || 'Indaiatuba'}
                                    {o.equipment_brand ? ` · ${o.equipment_brand}` : ''}
                                  </p>
                                </div>
                              </div>

                              {/* Direita: Técnico inline (apenas Serviços) + Ações limpas */}
                              <div className="flex flex-wrap items-center gap-1.5 sm:justify-end shrink-0">
                                {!isExactTimeSegment && (
                                  canManage ? (
                                    <select
                                      value={o.technician_id || ''}
                                      disabled={assigningId === o.id}
                                      onChange={(e) => handleAssignTech(o.id, e.target.value)}
                                      aria-label="Técnico responsável"
                                      className={`h-8 px-2 text-xs rounded-lg border focus:outline-none focus:border-sky-500 max-w-[145px] ${
                                        !o.technician_id
                                          ? 'border-amber-300 bg-amber-50 text-amber-900 font-semibold'
                                          : 'border-slate-200 bg-white text-slate-700'
                                      }`}
                                    >
                                      <option value="">Sem técnico</option>
                                      {technicians.map((t) => (
                                        <option key={t.id} value={t.id}>{t.full_name}</option>
                                      ))}
                                    </select>
                                  ) : (
                                    o.technician_name && (
                                      <span className="text-[11px] text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                                        {o.technician_name}
                                      </span>
                                    )
                                  )
                                )}

                                {!isExactTimeSegment && techDispatchUrl && (
                                  <a
                                    href={techDispatchUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Enviar link de campo (sem login) p/ técnico no WhatsApp"
                                    className="h-8 px-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium inline-flex items-center justify-center gap-1 transition whitespace-nowrap"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Link Técnico</span>
                                  </a>
                                )}

                                {waConfirmUrl && (
                                  <a
                                    href={waConfirmUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Confirmar presença/horário no WhatsApp"
                                    className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium inline-flex items-center justify-center gap-1 transition whitespace-nowrap"
                                  >
                                    <MessageSquare className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">Confirmar</span>
                                  </a>
                                )}

                                {canManage && (
                                  <button
                                    type="button"
                                    onClick={() => openScheduleModal(o)}
                                    title="Remarcar este horário"
                                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1 transition"
                                  >
                                    <CalendarClock className="w-3.5 h-3.5" />
                                    {isExactTimeSegment && <span>Remarcar</span>}
                                  </button>
                                )}

                                {isExactTimeSegment && canManage ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setPaymentCustomerName(o.customer_name)}
                                      title="Registrar ou consultar pagamentos sem abrir prontuário"
                                      className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium inline-flex items-center gap-1 transition"
                                    >
                                      <DollarSign className="w-3.5 h-3.5" />
                                      <span>Pagamento</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyOrderId === o.id}
                                      onClick={() => handleCompleteClass(o)}
                                      className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition disabled:opacity-50"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>{tenant?.segment === 'educacao' ? 'Registrar Aula' : 'Registrar Sessão'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyOrderId === o.id}
                                      onClick={() => handleCancelOccurrence(o)}
                                      title="Cancelar esta ocorrência e liberar horário"
                                      className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center transition disabled:opacity-50"
                                    >
                                      Cancelar
                                    </button>
                                  </>
                                ) : (
                                  <Link
                                    href={`/ordens-servico?os=${encodeURIComponent(o.order_number)}`}
                                    className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1 transition"
                                  >
                                    <Wrench className="w-3 h-3" /> OS
                                  </Link>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          </div>
            </>
          )}
        </div>
      )}

      {/* VISÃO 2: CONCLUÍDAS */}
      {view === 'concluidas' && (
        completed.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="Nenhum atendimento concluído"
            description="Os atendimentos finalizados aparecerão aqui com acesso direto ao laudo PDF."
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {completed.map((o) => (
              <div
                key={o.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70 transition text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 truncate">{o.customer_name}</span>
                    <span className="font-mono text-[11px] text-slate-400">{o.order_number}</span>
                    <StatusBadge label="Concluída" tone="success" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {o.customer_city || 'Indaiatuba'}
                    {o.technician_name ? ` · Téc: ${o.technician_name}` : ''}
                    {o.equipment_brand ? ` · ${o.equipment_brand}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {o.share_token && (
                    <Link
                      href={`/laudo?token=${o.share_token}`}
                      target="_blank"
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" /> Laudo PDF
                    </Link>
                  )}
                  <Link
                    href={`/ordens-servico?os=${encodeURIComponent(o.order_number)}`}
                    className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center gap-1 transition"
                  >
                    Abrir OS
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* VISÃO 3: DISPONIBILIDADE */}
      {view === 'disponibilidade' && canManage && (
        <AvailabilityCalendarEditor
          initialConfig={agendaConfig}
          orders={orders}
          onSaved={(nextCfg) => setAgendaConfig(nextCfg)}
          onRequestBook={(d) => {
            setQuickBookDate(d);
            setQuickBookOpen(true);
          }}
        />
      )}

      <PatientPaymentModal
        customerName={paymentCustomerName}
        onClose={() => setPaymentCustomerName(null)}
      />

      <QuickBookClassModal
        open={quickBookOpen}
        onClose={() => {
          setQuickBookOpen(false);
          setQuickBookPrefill(null);
        }}
        segment={tenant?.segment}
        initialDate={quickBookDate}
        initialNewCustomer={quickBookPrefill}
        onBooked={(newOrders) => {
          const list = Array.isArray(newOrders) ? newOrders.filter(Boolean) : [];
          if (list.length > 0) {
            setOrders((prev) => [...list, ...prev]);
            setView('escala');
            setMobilePane('confirmados');
            setUiNotice({
              type: 'success',
              text:
                list.length > 1
                  ? `${list.length} horários semanais confirmados para ${list[0].customer_name}.`
                  : `Horário confirmado para ${list[0].customer_name}.`,
            });
          }
        }}
      />

      {/* MODAL DE AGENDAMENTO LIMPO (COM TÉCNICO OPCIONAL) */}
      <ModalShell
        open={Boolean(schedulingOrder)}
        onClose={() => {
          if (!savingSchedule) setSchedulingOrder(null);
        }}
        title={schedulingOrder ? `Agendar ${schedulingOrder.order_number}` : 'Agendar'}
        subtitle={schedulingOrder ? `${schedulingOrder.customer_name} · ${schedulingOrder.customer_city || 'Indaiatuba'}` : undefined}
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSchedulingOrder(null)}
              disabled={savingSchedule}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSaveSchedule}
              disabled={savingSchedule || !pickDate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium disabled:opacity-50"
            >
              {savingSchedule ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
              {savingSchedule ? 'Salvando...' : 'Confirmar Agendamento'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label htmlFor="ag-date" className="block font-medium text-slate-700 mb-1">
              Data do atendimento <span className="text-rose-500">*</span>
            </label>
            <input
              id="ag-date"
              type="date"
              value={pickDate}
              onChange={(e) => setPickDate(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>

          {isExactTimeSegment ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="block font-medium text-slate-700">
                  Horário exato <span className="text-rose-500">*</span>
                </span>
                <input
                  type="time"
                  value={pickExactTime}
                  onChange={(e) => setPickExactTime(e.target.value)}
                  className="h-7 px-2 rounded-md border border-slate-200 text-xs font-semibold text-slate-800"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {EXACT_TIME_SLOTS.map((t) => {
                  const occupied = bookedTimesOnPickDate.has(t);
                  const active = pickExactTime === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setPickExactTime(t)}
                      className={`py-2 px-1.5 rounded-lg border text-center transition ${
                        active
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : occupied
                          ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                      title={occupied ? 'Já existe atendimento neste horário' : 'Horário livre'}
                    >
                      <span className="block font-semibold text-xs tabular-nums">{t}</span>
                      <span className={`block text-[9px] ${active ? 'text-slate-300' : occupied ? 'text-amber-700' : 'text-emerald-600'}`}>
                        {occupied ? 'Ocupado' : 'Livre'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <span className="block font-medium text-slate-700 mb-1.5">
                Período <span className="text-rose-500">*</span>
              </span>
              <div className="grid grid-cols-3 gap-2">
                {PERIODS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPickPeriod(p.id)}
                    className={`py-2.5 px-2 rounded-lg border text-center transition ${
                      pickPeriod === p.id
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="block font-semibold text-xs">{p.label}</span>
                    <span className={`block text-[10px] mt-0.5 ${pickPeriod === p.id ? 'text-slate-300' : 'text-slate-400'}`}>
                      {p.hours}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {canManage && (
            <div>
              <label htmlFor="ag-tech" className="block font-medium text-slate-700 mb-1">
                Técnico responsável (opcional)
              </label>
              <select
                id="ag-tech"
                value={pickTechId}
                onChange={(e) => setPickTechId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-sky-500"
              >
                <option value="">Definir depois</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="ag-addr" className="block font-medium text-slate-700 mb-1">
              Endereço do local
            </label>
            <input
              id="ag-addr"
              type="text"
              value={pickAddress}
              onChange={(e) => setPickAddress(e.target.value)}
              placeholder="Rua, número, bairro, condomínio..."
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
