'use client';

import { useEffect, useState } from 'react';
import { Loader2, Users, CheckCircle2, Plus } from 'lucide-react';

interface ProfessionalSummary {
  professional: string;
  workOrdersCount: number;
  workOrdersRevenue: number;
  sessionsCount: number;
}

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function RepasseEquipePanel({
  month,
  onExpenseCreated,
}: {
  month: string;
  onExpenseCreated?: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ProfessionalSummary[]>([]);
  const [mode, setMode] = useState<'percent' | 'fixed'>('percent');
  const [percentRate, setPercentRate] = useState('50');
  const [fixedPerUnit, setFixedPerUnit] = useState('60');
  const [launching, setLaunching] = useState<string | null>(null);
  const [launchedMap, setLaunchedMap] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFeedback(null);
    fetch(`/manual/api/financial/commissions?month=${encodeURIComponent(month)}`, {
      cache: 'no-store',
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setItems(d.professionals || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [month]);

  function calcPayout(item: ProfessionalSummary): number {
    if (mode === 'percent') {
      const pct = Math.max(0, Math.min(100, Number(percentRate) || 0));
      return (item.workOrdersRevenue * pct) / 100;
    }
    const unitVal = Math.max(0, Number(fixedPerUnit.replace(',', '.')) || 0);
    const totalUnits = item.workOrdersCount + item.sessionsCount;
    return totalUnits * unitVal;
  }

  async function handleLaunchExpense(item: ProfessionalSummary) {
    const amount = calcPayout(item);
    if (amount <= 0) return;
    setLaunching(item.professional);
    setFeedback(null);
    try {
      const res = await fetch('/manual/api/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry_type: 'despesa',
          category: 'Comissão / Repasse',
          description: `Repasse ${month} — ${item.professional} (${item.workOrdersCount} OS/atend., ${item.sessionsCount} aulas/sessões)`,
          counterparty: item.professional,
          amount: Number(amount.toFixed(2)),
          due_date: `${month}-28`,
          payment_method: 'PIX',
          status: 'pendente',
          reference_month: month,
        }),
      });
      if (res.ok) {
        setLaunchedMap((prev) => ({ ...prev, [item.professional]: true }));
        setFeedback(`Despesa de repasse (${brl(amount)}) lançada para ${item.professional}!`);
        onExpenseCreated?.();
      } else {
        setFeedback('Não foi possível lançar a despesa de repasse.');
      }
    } finally {
      setLaunching(null);
    }
  }

  const totalPayout = items.reduce((s, it) => s + calcPayout(it), 0);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-sky-600" />
            Repasse & Comissões da Equipe ({month})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Calcule automaticamente o valor a pagar por percentual sobre faturamento ou valor fixo por aula/sessão/atendimento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode('percent')}
              className={`px-2.5 py-1 rounded-md transition ${
                mode === 'percent' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              % Faturamento
            </button>
            <button
              type="button"
              onClick={() => setMode('fixed')}
              className={`px-2.5 py-1 rounded-md transition ${
                mode === 'fixed' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              R$ por Aula/Sessão
            </button>
          </div>

          {mode === 'percent' ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Taxa:</span>
              <input
                type="number"
                min={0}
                max={100}
                value={percentRate}
                onChange={(e) => setPercentRate(e.target.value)}
                className="w-16 h-8 px-2 rounded-lg border border-slate-200 text-center font-semibold"
              />
              <span className="text-slate-500">%</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-medium">Valor/un:</span>
              <input
                type="number"
                min={0}
                step="0.01"
                value={fixedPerUnit}
                onChange={(e) => setFixedPerUnit(e.target.value)}
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 text-center font-semibold"
              />
              <span className="text-slate-500">R$</span>
            </div>
          )}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-800 font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          Calculando atendimentos e aulas do mês...
        </div>
      ) : items.length === 0 ? (
        <div className="py-10 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
          Nenhum atendimento concluído ou aula/sessão registrada em <strong>{month}</strong>.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-3">Profissional</th>
                  <th className="py-2.5 px-3 text-center">Atendimentos / OS</th>
                  <th className="py-2.5 px-3 text-center">Aulas / Sessões</th>
                  <th className="py-2.5 px-3 text-right">Faturamento</th>
                  <th className="py-2.5 px-3 text-right">Repasse Estimado</th>
                  <th className="py-2.5 pl-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => {
                  const payout = calcPayout(item);
                  const isLaunched = Boolean(launchedMap[item.professional]);
                  return (
                    <tr key={item.professional} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-3 font-semibold text-slate-900">
                        {item.professional}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-600">
                        {item.workOrdersCount}
                      </td>
                      <td className="py-3 px-3 text-center text-slate-600">
                        {item.sessionsCount}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-slate-700">
                        {brl(item.workOrdersRevenue)}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-indigo-700">
                        {brl(payout)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          disabled={payout <= 0 || launching === item.professional || isLaunched}
                          onClick={() => handleLaunchExpense(item)}
                          className={`h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition ${
                            isLaunched
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-900 hover:bg-slate-800 text-white disabled:opacity-40'
                          }`}
                        >
                          {launching === item.professional ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isLaunched ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Plus className="w-3 h-3" />
                          )}
                          {isLaunched ? 'Lançado' : 'Lançar Despesa'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
            <span className="text-slate-500">Total de repasses no mês ({month}):</span>
            <span className="text-sm font-extrabold text-indigo-700">{brl(totalPayout)}</span>
          </div>
        </>
      )}
    </div>
  );
}
