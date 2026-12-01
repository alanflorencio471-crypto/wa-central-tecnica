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
    actionHref: () => '/orcamentos',
  },
  {
    id: 'orcamento',
    title: '2. Orçamento / Negociação',
    subtitle: 'Aguardando resposta',
    headerCls: 'border-t-4 border-t-sky-500',
    badgeCls: 'bg-sky-100 text-sky-800',
    actionLabel: 'Abrir Orçamento',
    actionHref: () => '/orcamentos',
  },
  {
    id: 'aprovado_sem_agenda',
    title: '3. Aprovado (Sem Data)',
    subtitle: 'Falta definir agenda',
    headerCls: 'border-t-4 border-t-indigo-500',
    badgeCls: 'bg-indigo-100 text-indigo-800',
    actionLabel: 'Agendar',
    actionHref: () => '/agenda',
  },
  {
    id: 'agendado',
    title: '4. Agendado',
    subtitle: 'Na escala do técnico',
    headerCls: 'border-t-4 border-t-violet-500',
    badgeCls: 'bg-violet-100 text-violet-800',
    actionLabel: 'Ver Agenda',
    actionHref: () => '/agenda',
  },
  {
    id: 'em_campo',
    title: '5. Em Campo',
    subtitle: 'A caminho / Em execução',
    headerCls: 'border-t-4 border-t-blue-700',
    badgeCls: 'bg-blue-100 text-blue-900',
    actionLabel: 'Ver OS',
    actionHref: () => '/ordens-servico',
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
  const [showRefused, setShowRefused] = useState(false);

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
    return items.filter((it) => {
      if (cityFilter !== 'all' && it.city !== cityFilter) return false;
      if (originFilter !== 'all' && (it.origin || 'erp') !== originFilter) return false;
      if (techFilter === 'unassigned' && it.technicianName) return false;
      if (techFilter !== 'all' && techFilter !== 'unassigned' && it.technicianName !== techFilter) return false;
      if (!term) return true;
      return (
        it.customerName.toLowerCase().includes(term) ||
        (it.quoteNumber || '').toLowerCase().includes(term) ||
        (it.orderNumber || '').toLowerCase().includes(term) ||
        it.city.toLowerCase().includes(term) ||
        it.equipment.toLowerCase().includes(term)
      );
    });
  }, [items, search, cityFilter, originFilter, techFilter]);

  const hasActiveFilter = Boolean(
    search.trim() || cityFilter !== 'all' || originFilter !== 'all' || techFilter !== 'all'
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
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar por cliente, número (SITE/OS), cidade ou aparelho..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="text-slate-500">Pedidos ativos: </span>
              <strong className="text-slate-900">{activeCount}</strong>
            </div>
            <div className="bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
              <span className="text-sky-700">Em aberto/escala: </span>
              <strong className="text-sky-900">{brl(openValue)}</strong>
            </div>
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              <span className="text-emerald-700">Concluídos: </span>
              <strong className="text-emerald-900">{brl(doneValue)}</strong>
            </div>
            <button
              type="button"
              onClick={() => setShowRefused((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-semibold transition ${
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

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCityFilter('all');
                setOriginFilter('all');
                setTechFilter('all');
              }}
              className="px-2.5 py-1.5 rounded-lg text-sky-700 hover:bg-sky-50 font-semibold transition"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Funil Visual (Kanban horizontal rolável em telas médias) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4 items-start">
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
