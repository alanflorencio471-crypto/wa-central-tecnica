'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  AirVent,
  Calendar,
  Wrench,
  ExternalLink,
  UserCheck,
  Archive,
  LayoutList,
  Columns3,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { scheduleLabel } from '@/lib/agenda';

export type PortfolioStage =
  | 'lead'
  | 'orcamento'
  | 'aprovado_sem_agenda'
  | 'agendado'
  | 'em_campo'
  | 'concluido'
  | 'recusado';

export interface PortfolioItem {
  id: string;
  stage: PortfolioStage;
  origin?: 'site' | 'whatsapp' | 'erp';
  quoteNumber: string | null;
  orderNumber: string | null;
  customerName: string;
  city: string;
  address: string | null;
  equipment: string;
  total: number;
  scheduledFor: string | null;
  technicianName: string | null;
  waResponse: string | null;
  quoteToken: string | null;
  woToken: string | null;
  woStatus: string | null;
  createdAt: string;
}

const COLUMNS: {
  id: Exclude<PortfolioStage, 'recusado'>;
  title: string;
  subtitle: string;
  headerCls: string;
  badgeCls: string;
  actionLabel: string;
  actionHref: (it: PortfolioItem) => string;
}[] = [
  {
    id: 'lead',
    title: '1. Lead do Site',
    subtitle: 'Aguardando refino',
    headerCls: 'border-t-4 border-t-amber-500',
    badgeCls: 'bg-amber-100 text-amber-800',
    actionLabel: 'Refinar',
    actionHref: (it) => (it.quoteNumber ? `/orcamentos?refinar=${encodeURIComponent(it.quoteNumber)}` : '/orcamentos'),
  },
  {
    id: 'orcamento',
    title: '2. Orçamento / Negociação',
    subtitle: 'Aguardando resposta',
    headerCls: 'border-t-4 border-t-sky-500',
    badgeCls: 'bg-sky-100 text-sky-800',
    actionLabel: 'Abrir Orçamento',
    actionHref: (it) => (it.quoteNumber ? `/orcamentos?refinar=${encodeURIComponent(it.quoteNumber)}` : '/orcamentos'),
  },
  {
    id: 'aprovado_sem_agenda',
    title: '3. Aprovado (Sem Data)',
    subtitle: 'Falta definir agenda',
    headerCls: 'border-t-4 border-t-indigo-500',
    badgeCls: 'bg-indigo-100 text-indigo-800',
    actionLabel: 'Agendar',
    actionHref: (it) => (it.orderNumber ? `/agenda?os=${encodeURIComponent(it.orderNumber)}` : '/agenda'),
  },
  {
    id: 'agendado',
    title: '4. Agendado',
    subtitle: 'Na escala do técnico',
    headerCls: 'border-t-4 border-t-violet-500',
    badgeCls: 'bg-violet-100 text-violet-800',
    actionLabel: 'Ver Agenda',
    actionHref: (it) => (it.orderNumber ? `/agenda?os=${encodeURIComponent(it.orderNumber)}` : '/agenda'),
  },
  {
    id: 'em_campo',
    title: '5. Em Campo',
    subtitle: 'A caminho / Em execução',
    headerCls: 'border-t-4 border-t-blue-700',
    badgeCls: 'bg-blue-100 text-blue-900',
    actionLabel: 'Ver OS',
    actionHref: (it) => (it.orderNumber ? `/ordens-servico?os=${encodeURIComponent(it.orderNumber)}` : '/ordens-servico'),
  },
  {
    id: 'concluido',
    title: '6. Concluído',
    subtitle: 'Finalizado com laudo',
    headerCls: 'border-t-4 border-t-emerald-600',
    badgeCls: 'bg-emerald-100 text-emerald-800',
    actionLabel: 'Ver Laudo',
    actionHref: (it) => (it.woToken ? `/laudo?token=${it.woToken}` : '/ordens-servico'),
  },
];

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function PortfolioBoard({ items }: { items: PortfolioItem[] }) {
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [originFilter, setOriginFilter] = useState('all');
  const [techFilter, setTechFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState<'all' | PortfolioStage>('all');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | '7d' | 'month'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewMode, setViewMode] = useState<'monday' | 'kanban'>('monday');
  const [showRefused, setShowRefused] = useState(false);
  const [collapsedStages, setCollapsedStages] = useState<Record<string, boolean>>({});

  const cities = useMemo(
    () => Array.from(new Set(items.map((it) => it.city).filter(Boolean))).sort(),
    [items]
  );

  const technicians = useMemo(
    () => Array.from(new Set(items.map((it) => it.technicianName).filter(Boolean) as string[])).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    return items.filter((it) => {
      if (cityFilter !== 'all' && it.city !== cityFilter) return false;
      if (originFilter !== 'all' && (it.origin || 'erp') !== originFilter) return false;
      if (stageFilter !== 'all' && it.stage !== stageFilter) return false;
      if (techFilter === 'unassigned' && it.technicianName) return false;
      if (techFilter !== 'all' && techFilter !== 'unassigned' && it.technicianName !== techFilter) return false;

      const itemDate = (it.createdAt || '').slice(0, 10);
      if (datePreset === 'today' && itemDate !== todayStr) return false;
      if (datePreset === '7d' && itemDate < sevenDaysAgo) return false;
      if (datePreset === 'month' && itemDate < monthStart) return false;
      if (dateFrom && itemDate < dateFrom) return false;
      if (dateTo && itemDate > dateTo) return false;

      if (!term) return true;
      return (
        it.customerName.toLowerCase().includes(term) ||
        (it.quoteNumber || '').toLowerCase().includes(term) ||
        (it.orderNumber || '').toLowerCase().includes(term) ||
        it.city.toLowerCase().includes(term) ||
        it.equipment.toLowerCase().includes(term)
      );
    });
  }, [items, search, cityFilter, originFilter, techFilter, stageFilter, datePreset, dateFrom, dateTo]);

  const hasActiveFilter = Boolean(
    search.trim() ||
      cityFilter !== 'all' ||
      originFilter !== 'all' ||
      techFilter !== 'all' ||
      stageFilter !== 'all' ||
      datePreset !== 'all' ||
      dateFrom ||
      dateTo
  );

  const byStage = useMemo(() => {
    const map: Record<PortfolioStage, PortfolioItem[]> = {
      lead: [],
      orcamento: [],
      aprovado_sem_agenda: [],
      agendado: [],
      em_campo: [],
      concluido: [],
      recusado: [],
    };
    filtered.forEach((it) => map[it.stage].push(it));
    return map;
  }, [filtered]);

  const activeCount = filtered.length - byStage.recusado.length;
  const openValue = [...byStage.orcamento, ...byStage.aprovado_sem_agenda, ...byStage.agendado, ...byStage.em_campo].reduce(
    (s, it) => s + it.total,
    0
  );
  const doneValue = byStage.concluido.reduce((s, it) => s + it.total, 0);

  return (
    <div className="space-y-4">
      {/* Barra de resumo, busca e filtros */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0 xl:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, número (SITE/OS), cidade..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <span className="text-slate-500">Ativos: </span>
              <strong className="text-slate-900">{activeCount}</strong>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-xl px-2.5 py-1.5">
              <span className="text-sky-700">Aberto: </span>
              <strong className="text-sky-900">{brl(openValue)}</strong>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5">
              <span className="text-emerald-700">Concluídos: </span>
              <strong className="text-emerald-900">{brl(doneValue)}</strong>
            </div>
            <button
              type="button"
              onClick={() => setShowRefused((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border font-semibold transition ${
                showRefused
                  ? 'bg-rose-50 border-rose-300 text-rose-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              Recusados ({byStage.recusado.length})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filtrar por cidade"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todas as cidades</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            aria-label="Filtrar por origem"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todas as origens</option>
            <option value="site">Site / Simulador</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="erp">ERP Interno</option>
          </select>

          <select
            value={techFilter}
            onChange={(e) => setTechFilter(e.target.value)}
            aria-label="Filtrar por técnico"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todos os técnicos</option>
            <option value="unassigned">Sem técnico definido</option>
            {technicians.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'all' | PortfolioStage)}
            aria-label="Filtrar por etapa"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todas as etapas</option>
            {COLUMNS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
            <option value="recusado">Recusados</option>
          </select>

          <select
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as 'all' | 'today' | '7d' | 'month')}
            aria-label="Filtrar por período"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="all">Todas as datas</option>
            <option value="today">Hoje</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="month">Este mês</option>
          </select>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400">De:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Data inicial"
              className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-sky-500"
            />
            <span className="text-slate-400">Até:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Data final"
              className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="ml-auto flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setViewMode('monday')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition ${
                viewMode === 'monday' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" /> Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition ${
                viewMode === 'kanban' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCityFilter('all');
                setOriginFilter('all');
                setTechFilter('all');
                setStageFilter('all');
                setDatePreset('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="px-2.5 py-1.5 rounded-lg text-sky-700 hover:bg-sky-50 font-semibold transition"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* VISÃO LISTA ESTILO MONDAY.COM */}
      {viewMode === 'monday' ? (
        <div className="space-y-4">
          {COLUMNS.map((col) => {
            const list = byStage[col.id];
            if (list.length === 0 && stageFilter !== 'all' && stageFilter !== col.id) return null;
            if (list.length === 0) return null;
            const colTotal = list.reduce((s, it) => s + it.total, 0);
            const isCollapsed = Boolean(collapsedStages[col.id]);
            return (
              <div
                key={col.id}
                className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden ${col.headerCls}`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedStages((prev) => ({ ...prev, [col.id]: !isCollapsed }))
                  }
                  className="w-full px-4 py-3 bg-slate-50/80 hover:bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-left transition"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                    <h2 className="font-bold text-slate-900 text-sm">{col.title}</h2>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${col.badgeCls}`}>
                      {list.length} {list.length === 1 ? 'pedido' : 'pedidos'}
                    </span>
                    <span className="text-xs text-slate-400 hidden sm:inline">• {col.subtitle}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {colTotal > 0 && (
                      <span className="font-bold text-slate-700">Subtotal: {brl(colTotal)}</span>
                    )}
                    <span className="text-[11px] font-semibold text-sky-700">
                      {isCollapsed ? 'Maximizar' : 'Minimizar'}
                    </span>
                  </div>
                </button>

                {!isCollapsed && (
                  <>
                <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2 border-b border-slate-100 text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                  <div className="col-span-2">Pedido / Data</div>
                  <div className="col-span-3">Cliente / Cidade</div>
                  <div className="col-span-4">Equipamento & Técnico</div>
                  <div className="col-span-3 text-right">Valor & Ação</div>
                </div>

                <div className="divide-y divide-slate-100">
                  {list.map((it) => {
                    const sched = it.scheduledFor ? scheduleLabel(it.scheduledFor) : null;
                    const created = it.createdAt ? new Date(it.createdAt).toLocaleDateString('pt-BR') : '—';
                    return (
                      <div
                        key={it.id}
                        className="px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 md:gap-3 items-center hover:bg-slate-50/80 transition text-xs"
                      >
                        <div className="md:col-span-2 min-w-0">
                          <span className="font-bold text-slate-900 block whitespace-nowrap">
                            {it.orderNumber || it.quoteNumber}
                          </span>
                          <span className="text-[11px] text-slate-400 block">
                            {sched ? (
                              <span className="text-indigo-700 font-semibold capitalize">{sched}</span>
                            ) : (
                              created
                            )}
                          </span>
                        </div>

                        <div className="md:col-span-3 min-w-0">
                          <span className="font-semibold text-slate-800 block truncate">{it.customerName}</span>
                          <span className="text-[11px] text-slate-500 block truncate">{it.city}</span>
                        </div>

                        <div className="md:col-span-4 min-w-0 space-y-1">
                          <span className="text-slate-700 block truncate">{it.equipment || 'Equipamento padrão'}</span>
                          {it.technicianName ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] font-semibold">
                              <UserCheck className="w-3 h-3" /> {it.technicianName}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">Sem técnico</span>
                          )}
                        </div>

                        <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-3">
                          <span className="font-bold text-slate-900 whitespace-nowrap">
                            {it.total > 0 ? brl(it.total) : '—'}
                          </span>
                          <Link
                            href={col.actionHref(it)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#102F59] text-white font-semibold whitespace-nowrap transition"
                          >
                            {col.actionLabel}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : (
      /* Funil Visual (Kanban responsivo) */
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
        {COLUMNS.map((col) => {
          const list = byStage[col.id];
          const colTotal = list.reduce((s, it) => s + it.total, 0);
          return (
            <div
              key={col.id}
              className={`bg-slate-50/90 rounded-2xl border border-slate-200 ${col.headerCls} flex flex-col max-h-[75vh]`}
            >
              <div className="p-3.5 bg-white rounded-t-xl border-b border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-bold text-slate-900 text-xs uppercase tracking-wide">{col.title}</h2>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${col.badgeCls}`}>
                    {list.length}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-[11px] text-slate-500">
                  <span>{col.subtitle}</span>
                  {colTotal > 0 && <strong className="text-slate-700">{brl(colTotal)}</strong>}
                </div>
              </div>

              <div className="p-2.5 space-y-2.5 overflow-y-auto">
                {list.length === 0 ? (
                  <p className="text-center text-xs text-slate-400 py-8">Nenhum pedido aqui</p>
                ) : (
                  list.map((it) => {
                    const sched = it.scheduledFor ? scheduleLabel(it.scheduledFor) : null;
                    return (
                      <div
                        key={it.id}
                        className="bg-white rounded-xl border border-slate-200 p-3 shadow-sm hover:border-sky-300 transition space-y-2"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px]">
                          <span className="font-black text-slate-900">
                            {it.orderNumber || it.quoteNumber}
                            {it.orderNumber && it.quoteNumber ? (
                              <span className="font-normal text-slate-400 ml-1">({it.quoteNumber})</span>
                            ) : null}
                          </span>
                          <span className="font-bold text-slate-800">{it.total > 0 ? brl(it.total) : 'R$ 0,00'}</span>
                        </div>

                        <div>
                          <p className="font-bold text-slate-800 text-xs truncate">{it.customerName}</p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                            {it.city}
                            {it.address ? ` • ${it.address}` : ''}
                          </p>
                          {it.equipment && (
                            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                              <AirVent className="w-3 h-3 text-sky-600 shrink-0" />
                              {it.equipment}
                            </p>
                          )}
                        </div>

                        {it.waResponse && (
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            {it.waResponse}
                          </span>
                        )}

                        {sched && (
                          <p className="text-[10px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded px-2 py-1 flex items-center gap-1 capitalize">
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span className="truncate">{sched}</span>
                          </p>
                        )}

                        {it.technicianName && (
                          <p className="text-[10px] font-semibold text-slate-600 flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-sky-600 shrink-0" />
                            {it.technicianName}
                          </p>
                        )}

                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-[10px] text-slate-400">
                            {new Date(it.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                          <Link
                            href={col.actionHref(it)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900"
                          >
                            <Wrench className="w-3 h-3" /> {col.actionLabel} <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Recusados / Cancelados (opcional) */}
      {showRefused && (
        <div className="bg-white rounded-2xl border border-rose-200 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800">
            Pedidos Recusados / Adiados / Cancelados ({byStage.recusado.length})
          </h3>
          {byStage.recusado.length === 0 ? (
            <p className="text-xs text-slate-400">Nenhum pedido recusado.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {byStage.recusado.map((it) => (
                <div key={it.id} className="rounded-xl border border-rose-100 bg-rose-50/40 p-3 text-xs">
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>{it.quoteNumber || it.orderNumber}</span>
                    <span>{brl(it.total)}</span>
                  </div>
                  <p className="text-slate-700 font-semibold mt-1">{it.customerName}</p>
                  <p className="text-slate-500 text-[11px]">{it.city}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
