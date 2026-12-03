'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export interface DashboardQuoteItem {
  id: string;
  quote_number: string;
  customer_name: string;
  customer_city?: string | null;
  equipment_brand?: string | null;
  equipment_btus?: string | null;
  total: number;
  status: string;
  notes?: string | null;
}

type FollowUpKey =
  | 'sem_preco'
  | 'nr'
  | 'visita'
  | 'duvida'
  | 'wait_equip'
  | 'nr_sent'
  | 'wait_obra'
  | 'wait_approval'
  | 'enviada';

interface ParsedStage {
  key: FollowUpKey;
  group: 'acao' | 'followup' | 'outros';
  label: string;
  badgeCls: string;
  rowCls: string;
}

function parseQuoteStage(q: DashboardQuoteItem): ParsedStage {
  const n = q.notes || '';
  const hasPrice = Number(q.total) > 0;

  if (!hasPrice && q.status === 'Pendente') {
    return {
      key: 'sem_preco',
      group: 'acao',
      label: 'Sem preço',
      badgeCls: 'bg-amber-100 text-amber-900 border-amber-300 font-semibold',
      rowCls: 'border-l-4 border-l-amber-500 bg-amber-50/35 hover:bg-amber-50/60',
    };
  }
  if (n.includes('[WA:WAIT_EQUIP]')) {
    return {
      key: 'wait_equip',
      group: 'followup',
      label: 'Aguardando máquina',
      badgeCls: 'bg-violet-50 text-violet-800 border-violet-200 font-medium',
      rowCls: 'border-l-4 border-l-violet-500 bg-violet-50/20 hover:bg-violet-50/40',
    };
  }
  if (n.includes('[WA:WAIT_OBRA]')) {
    return {
      key: 'wait_obra',
      group: 'followup',
      label: 'Aguardando obra / elétrica',
      badgeCls: 'bg-violet-50 text-violet-800 border-violet-200 font-medium',
      rowCls: 'border-l-4 border-l-violet-500 bg-violet-50/20 hover:bg-violet-50/40',
    };
  }
  if (n.includes('[WA:WAIT_APPROVAL]')) {
    return {
      key: 'wait_approval',
      group: 'followup',
      label: 'Aguardando aprovação',
      badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200 font-medium',
      rowCls: 'border-l-4 border-l-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/40',
    };
  }
  if (n.includes('[WA:NR_SENT]')) {
    return {
      key: 'nr_sent',
      group: 'followup',
      label: 'Docs NR enviados',
      badgeCls: 'bg-indigo-50 text-indigo-800 border-indigo-200 font-medium',
      rowCls: 'border-l-4 border-l-indigo-500 bg-indigo-50/20 hover:bg-indigo-50/40',
    };
  }
  if (n.includes('[WA:NR]')) {
    return {
      key: 'nr',
      group: 'acao',
      label: 'Enviar Docs NR',
      badgeCls: 'bg-amber-100 text-amber-900 border-amber-300 font-semibold',
      rowCls: 'border-l-4 border-l-amber-500 bg-amber-50/35 hover:bg-amber-50/60',
    };
  }
  if (n.includes('[WA:4]')) {
    return {
      key: 'visita',
      group: 'acao',
      label: 'Agendar visita técnica',
      badgeCls: 'bg-amber-100 text-amber-900 border-amber-300 font-semibold',
      rowCls: 'border-l-4 border-l-amber-500 bg-amber-50/35 hover:bg-amber-50/60',
    };
  }
  if (n.includes('[WA:2]') || n.includes('[WA:3]') || n.includes('DÚVIDA')) {
    return {
      key: 'duvida',
      group: 'acao',
      label: 'Em negociação / dúvida',
      badgeCls: 'bg-amber-50 text-amber-800 border-amber-200 font-medium',
      rowCls: 'border-l-4 border-l-amber-400 bg-amber-50/20 hover:bg-amber-50/40',
    };
  }
  return {
    key: 'enviada',
    group: 'outros',
    label: 'Proposta enviada',
    badgeCls: 'bg-sky-50 text-sky-800 border-sky-200 font-medium',
    rowCls: 'border-l-4 border-l-sky-400 hover:bg-slate-50/80',
  };
}

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function DashboardCommercialCard({ quotes }: { quotes: DashboardQuoteItem[] }) {
  const [groupFilter, setGroupFilter] = useState<'todos' | 'acao' | 'followup'>('todos');
  const [stageFilter, setStageFilter] = useState<'all' | FollowUpKey>('all');

  const enriched = useMemo(
    () =>
      quotes.map((q) => ({
        quote: q,
        stage: parseQuoteStage(q),
      })),
    [quotes]
  );

  const counts = useMemo(
    () => ({
      todos: enriched.length,
      acao: enriched.filter((e) => e.stage.group === 'acao').length,
      followup: enriched.filter((e) => e.stage.group === 'followup').length,
    }),
    [enriched]
  );

  const presentStages = useMemo(() => {
    const map = new Map<FollowUpKey, string>();
    enriched.forEach((e) => {
      if (!map.has(e.stage.key)) map.set(e.stage.key, e.stage.label);
    });
    return Array.from(map.entries());
  }, [enriched]);

  const visible = useMemo(() => {
    return enriched
      .filter((e) => {
        if (groupFilter !== 'todos' && e.stage.group !== groupFilter) return false;
        if (stageFilter !== 'all' && e.stage.key !== stageFilter) return false;
        return true;
      })
      .slice(0, 8);
  }, [enriched, groupFilter, stageFilter]);

  const visibleTotal = visible.reduce((s, e) => s + (Number(e.quote.total) || 0), 0);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {/* Cabeçalho */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
              Comercial · Ação & Follow-up
            </h2>
            {visibleTotal > 0 && (
              <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                ({brl(visibleTotal)})
              </span>
            )}
          </div>
          <Link
            href="/orcamentos"
            className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Ver todos <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Filtros rápidos de status */}
        {enriched.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setGroupFilter('todos');
                  setStageFilter('all');
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  groupFilter === 'todos' && stageFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Todos ({counts.todos})
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupFilter('acao');
                  setStageFilter('all');
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  groupFilter === 'acao'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white border border-amber-200 text-amber-800 hover:bg-amber-50'
                }`}
              >
                Ação nossa ({counts.acao})
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupFilter('followup');
                  setStageFilter('all');
                }}
                className={`px-2.5 py-1 rounded-md font-medium transition ${
                  groupFilter === 'followup'
                    ? 'bg-violet-600 text-white'
                    : 'bg-white border border-violet-200 text-violet-800 hover:bg-violet-50'
                }`}
              >
                Follow-up ({counts.followup})
              </button>
            </div>

            {presentStages.length > 1 && (
              <select
                value={stageFilter}
                onChange={(e) => {
                  setStageFilter(e.target.value as 'all' | FollowUpKey);
                  setGroupFilter('todos');
                }}
                aria-label="Filtrar por status específico"
                className="h-7 px-2 rounded-md border border-slate-200 bg-white text-slate-700 text-[11px] focus:outline-none focus:border-sky-500 max-w-[165px]"
              >
                <option value="all">Todos os status</option>
                {presentStages.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="p-8 text-xs text-slate-500 text-center">
          Nenhum orçamento encontrado neste filtro.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {visible.map(({ quote: q, stage }) => {
            const isUrgent = stage.group === 'acao';
            return (
              <div
                key={q.id}
                className={`px-4 py-3 flex items-center justify-between gap-3 transition ${stage.rowCls}`}
              >
                {/* Esquerda: 2 linhas fixas e limpas */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {q.customer_name}
                    </p>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap shrink-0 ${stage.badgeCls}`}
                    >
                      {stage.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    <span className="font-mono">{q.quote_number}</span> · {q.customer_city || 'Indaiatuba'}
                    {q.equipment_brand ? ` · ${q.equipment_brand}` : ''}
                    {q.equipment_btus ? ` ${q.equipment_btus} BTUs` : ''}
                  </p>
                </div>

                {/* Direita: Valor sempre alinhado em coluna fixa + CTA */}
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-bold text-slate-900 tabular-nums text-right min-w-[78px]">
                    {Number(q.total) > 0 ? brl(q.total) : '—'}
                  </span>
                  <Link
                    href={`/orcamentos?refinar=${encodeURIComponent(q.quote_number)}`}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition ${
                      isUrgent
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {stage.key === 'sem_preco' ? 'Precificar' : 'Abrir'}
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
