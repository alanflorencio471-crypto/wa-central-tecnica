'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Plus,
  Trash2,
  Wallet,
  FileSpreadsheet,
  Loader2,
  X,
  RotateCcw,
  Percent,
  Megaphone,
  CreditCard,
  FileText,
  Users,
} from 'lucide-react';
import { ChargeAndNfseModal } from '@/components/payments/ChargeAndNfseModal';
import { RepasseEquipePanel } from './RepasseEquipePanel';
import { FechamentoMensalEscolaPanel } from './FechamentoMensalEscolaPanel';
import { useTenant } from '@/components/tenant/TenantProvider';
import { getBusinessSkill } from '@/lib/business-skills';
import {
  DESPESA_CATEGORIES,
  PAYMENT_METHODS,
  RECEITA_CATEGORIES,
  currentFinancialMonth,
  effectiveEntryStatus,
  getEntryPaidAmount,
  stripPaidAmountTag,
  type FinancialEntry,
  type FinancialEntryType,
  type RecurringSourcePreview,
} from '@/lib/financial';

function brl(v: number): string {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDateBr(iso?: string | null): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function FinanceiroManager() {
  const { tenant } = useTenant();
  const skill = getBusinessSkill(tenant?.segment, tenant?.slug);
  const isEdu = tenant?.segment === 'educacao';
  const isHealth = tenant?.segment === 'saude_estetica';
  const receitaCats = skill.revenueCategories.length > 0 ? skill.revenueCategories : [...RECEITA_CATEGORIES];
  const despesaCats = skill.expenseCategories.length > 0 ? skill.expenseCategories : [...DESPESA_CATEGORIES];
  const [activeTab, setActiveTab] = useState<'fechamento_aulas' | 'fluxo' | 'repasse' | 'participacao'>(() =>
    tenant?.segment === 'educacao' ? 'fechamento_aulas' : 'fluxo'
  );
  const [month, setMonth] = useState(currentFinancialMonth());
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [commissionPct, setCommissionPct] = useState<number>(15);
  const [loading, setLoading] = useState(true);
  const [migrated, setMigrated] = useState(true);
  const [entries, setEntries] = useState<FinancialEntry[]>([]);
  const [sources, setSources] = useState<RecurringSourcePreview[]>([]);
  const [filter, setFilter] = useState<'todos' | 'receita' | 'despesa' | 'atrasado' | 'pago'>('todos');
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [chargeModal, setChargeModal] = useState<{ entry: FinancialEntry; mode: 'charge' | 'nfse' } | null>(null);

  const [form, setForm] = useState({
    entry_type: 'receita' as FinancialEntryType,
    category: receitaCats[0] as string,
    description: '',
    counterparty: '',
    amount: '',
    due_date: new Date().toISOString().slice(0, 10),
    payment_method: 'PIX',
    status: 'pendente' as 'pendente' | 'pago',
    notes: '',
  });

  async function loadData(targetMonth = month) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/financial?month=${encodeURIComponent(targetMonth)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao carregar dados financeiros.');
      } else {
        setMigrated(Boolean(data.migrated));
        setEntries(data.entries || []);
        setSources(data.sources || []);
      }
    } catch {
      setError('Erro de conexão ao carregar o módulo financeiro.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(month);
  }, [month]);

  const monthEntries = useMemo(() => {
    if (showAllMonths) return entries;
    return entries.filter((e) => {
      const ref = e.reference_month || e.due_date?.slice(0, 7);
      return ref === month;
    });
  }, [entries, month, showAllMonths]);

  // Métricas consolidadas (sempre no acumulado total para nunca perder comissões de meses anteriores!)
  const partnerMetrics = useMemo(() => {
    const pct = Math.max(0, Math.min(100, Number(commissionPct) || 0)) / 100;
    const revenueEntries = entries.filter(
      (e) => e.entry_type === 'receita' && e.status !== 'cancelado'
    );

    const grossPaid = revenueEntries.reduce((s, e) => s + getEntryPaidAmount(e), 0);
    const grossPending = revenueEntries.reduce(
      (s, e) => s + Math.max(0, (Number(e.amount) || 0) - getEntryPaidAmount(e)),
      0
    );
    const commissionEarned = grossPaid * pct;
    const commissionForecast = grossPending * pct;

    const commissionPayouts = entries.filter(
      (e) =>
        e.entry_type === 'despesa' &&
        e.category === 'Repasse de Participação / Comissão' &&
        e.status === 'pago'
    );
    const commissionPaidOut = commissionPayouts.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const commissionDueNow = Math.max(0, commissionEarned - commissionPaidOut);

    const adsEntries = entries.filter(
      (e) =>
        e.entry_type === 'despesa' &&
        (e.category === 'Tráfego Pago / Google & Meta Ads (Reembolso)' ||
          e.category === 'Marketing / Software')
    );
    const adsReimbursed = adsEntries
      .filter((e) => e.status === 'pago')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const adsPending = adsEntries
      .filter((e) => e.status !== 'pago' && e.status !== 'cancelado')
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const adsTotal = adsReimbursed + adsPending;
    const totalGross = grossPaid + grossPending;
    const roas = adsTotal > 0 ? totalGross / adsTotal : 0;

    return {
      revenueEntries,
      grossPaid,
      grossPending,
      commissionEarned,
      commissionForecast,
      commissionPaidOut,
      commissionDueNow,
      adsEntries,
      adsReimbursed,
      adsPending,
      adsTotal,
      roas,
      totalToSettleNow: commissionDueNow + adsPending,
    };
  }, [entries, commissionPct]);

  const kpis = useMemo(() => {
    let recebido = 0;
    let aReceber = 0;
    let despesasPagas = 0;
    let despesasPendentes = 0;
    let atrasados = 0;

    for (const e of monthEntries) {
      const st = effectiveEntryStatus(e);
      const val = Number(e.amount) || 0;
      const paidVal = getEntryPaidAmount(e);
      const remVal = Math.max(0, val - paidVal);
      if (e.entry_type === 'receita') {
        if (st !== 'cancelado') {
          recebido += paidVal;
          aReceber += remVal;
        }
      } else {
        if (st !== 'cancelado') {
          despesasPagas += paidVal;
          despesasPendentes += remVal;
        }
      }
      if (st === 'atrasado') atrasados += 1;
    }

    const unbilledContractsTotal = sources
      .filter((s) => !s.alreadyBilled && s.source_type !== 'work_order')
      .reduce((acc, s) => acc + (Number(s.amount) || 0), 0);

    return {
      recebido,
      aReceber,
      despesasTotal: despesasPagas + despesasPendentes,
      despesasPagas,
      saldoReal: recebido - despesasPagas,
      saldoPrevisto: recebido + aReceber + unbilledContractsTotal - (despesasPagas + despesasPendentes),
      atrasados,
      unbilledContractsTotal,
    };
  }, [monthEntries, sources]);

  const filteredEntries = useMemo(() => {
    return monthEntries.filter((e) => {
      const st = effectiveEntryStatus(e);
      if (filter === 'receita') return e.entry_type === 'receita';
      if (filter === 'despesa') return e.entry_type === 'despesa';
      if (filter === 'atrasado') return st === 'atrasado';
      if (filter === 'pago') return st === 'pago';
      return true;
    });
  }, [monthEntries, filter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          amount: Number(String(form.amount).replace(',', '.')),
          reference_month: form.due_date.slice(0, 7),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível salvar o lançamento.');
      } else {
        setModalOpen(false);
        setForm({
          entry_type: 'receita',
          category: receitaCats[0],
          description: '',
          counterparty: '',
          amount: '',
          due_date: `${month}-10`,
          payment_method: 'PIX',
          status: 'pendente',
          notes: '',
        });
        await loadData(month);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleBillSource(src: RecurringSourcePreview) {
    setBusyId(src.source_id);
    setError(null);
    try {
      const dueDate = `${month}-10`;
      const category =
        src.source_type === 'service_contract'
          ? 'Contrato Corporativo'
          : src.source_type === 'pmoc_contract'
          ? 'Contrato PMOC'
          : 'Serviços Técnicos / OS';
      const res = await fetch('/api/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entry_type: 'receita',
          category,
          description: `${src.code} — ${src.title}`,
          counterparty: src.counterparty,
          amount: src.amount,
          due_date: dueDate,
          payment_method: 'PIX',
          status: 'pendente',
          source_type: src.source_type,
          source_id: src.source_id,
          reference_month: month,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao faturar item.');
      } else {
        await loadData(month);
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleTogglePaid(entry: FinancialEntry) {
    setBusyId(entry.id);
    try {
      const nextStatus = entry.status === 'pago' ? 'pendente' : 'pago';
      await fetch('/api/financial', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: entry.id, status: nextStatus }),
      });
      await loadData(month);
    } finally {
      setBusyId(null);
    }
  }

  async function handlePartialPayment(entry: FinancialEntry) {
    const total = Number(entry.amount) || 0;
    const alreadyPaid = getEntryPaidAmount(entry);
    const remaining = Math.max(0, total - alreadyPaid);
    const suggested = (remaining / 2).toFixed(2);
    const raw = window.prompt(
      `Registrar pagamento parcial de "${entry.description}"\nTotal: ${brl(total)} | Já pago: ${brl(alreadyPaid)} | Falta: ${brl(remaining)}\n\nInforme o valor recebido agora (R$):`,
      suggested
    );
    if (raw === null) return;
    const val = Number(raw.replace(/\./g, '').replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      setError('Informe um valor parcial válido maior que zero.');
      return;
    }
    setBusyId(entry.id);
    setError(null);
    try {
      const res = await fetch('/api/financial', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: entry.id, addPartialAmount: val }),
      });
      const data = await res.json();
      if (!res.ok) setError(data?.error || 'Erro ao registrar pagamento parcial.');
      else await loadData(month);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir este lançamento financeiro?')) return;
    setBusyId(id);
    try {
      await fetch(`/api/financial?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await loadData(month);
    } finally {
      setBusyId(null);
    }
  }

  const unbilledSources = sources.filter((s) => !s.alreadyBilled);

  function handleExportCsv() {
    const csvEscape = (v: unknown) => {
      const s = String(v ?? '').replace(/\r?\n/g, ' ').replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = [
      'Tipo',
      'Data Vencimento',
      'Categoria',
      'Descrição',
      'Cliente / Fornecedor',
      'Forma Pagamento',
      'Status',
      'Valor (R$)',
      'Nota Fiscal',
    ];
    let totalRec = 0;
    let totalDesp = 0;
    const rows = entries.map((e) => {
      const val = Number(e.amount) || 0;
      if (e.entry_type === 'receita') totalRec += val;
      else totalDesp += val;
      const st = effectiveEntryStatus(e);
      return [
        e.entry_type === 'receita' ? 'Receita' : 'Despesa',
        formatDateBr(e.due_date),
        e.category || '',
        e.description || '',
        e.counterparty || '',
        e.payment_method || '',
        st,
        val.toFixed(2).replace('.', ','),
        (e as any).nfse_number || (e as any).nfse_status || '',
      ]
        .map(csvEscape)
        .join(';');
    });

    rows.push('');
    rows.push(['RESUMO', '', '', 'Total Receitas', '', '', '', totalRec.toFixed(2).replace('.', ','), ''].map(csvEscape).join(';'));
    rows.push(['RESUMO', '', '', 'Total Despesas', '', '', '', totalDesp.toFixed(2).replace('.', ','), ''].map(csvEscape).join(';'));
    rows.push(['RESUMO', '', '', 'Saldo Líquido', '', '', '', (totalRec - totalDesp).toFixed(2).replace('.', ','), ''].map(csvEscape).join(';'));

    const csv = '\uFEFF' + [header.map(csvEscape).join(';'), ...rows].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = tenant?.slug || 'empresa';
    a.download = `fechamento-financeiro-${slug}-${showAllMonths ? 'todos' : month}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Financeiro · Fluxo de Caixa
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Contas a receber, despesas operacionais e faturamento mensal de contratos e OS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 bg-white text-xs font-semibold">
            {(isEdu || isHealth) && (
              <button
                type="button"
                onClick={() => setActiveTab('fechamento_aulas')}
                className={`px-3 py-1.5 rounded-md transition ${
                  activeTab === 'fechamento_aulas'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isEdu ? 'Fechamento por Aulas & PIX' : 'Fechamento por Sessões & PIX'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('fluxo')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'fluxo' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fluxo de Caixa
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('repasse')}
              className={`px-3 py-1.5 rounded-md transition inline-flex items-center gap-1.5 ${
                activeTab === 'repasse'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Repasse Equipe
            </button>
            {!isEdu && !isHealth && (
              <button
                type="button"
                onClick={() => setActiveTab('participacao')}
                className={`px-3 py-1.5 rounded-md transition inline-flex items-center gap-1.5 ${
                  activeTab === 'participacao'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Percent className="w-3.5 h-3.5" />
                Participação ({commissionPct}%) & Ads
              </button>
            )}
          </div>

          {activeTab === 'fluxo' && (
            <>
              <button
                type="button"
                onClick={() => setShowAllMonths((v) => !v)}
                className={`h-9 px-3 rounded-lg border text-xs font-semibold transition ${
                  showAllMonths
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {showAllMonths ? 'Todos os meses' : 'Filtrar mês'}
              </button>
              {!showAllMonths && (
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                />
              )}
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={entries.length === 0}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                title="Baixar planilha CSV compatível com Excel para enviar ao contador"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                Exportar Excel
              </button>
            </>
          )}
          <button
            type="button"
            disabled={!migrated}
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                due_date: new Date().toISOString().slice(0, 10),
              }));
              setModalOpen(true);
            }}
            className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Novo Lançamento
          </button>
        </div>
      </div>

      {!migrated && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="block">Tabela financeira aguardando ativação no Supabase</strong>
            <span>
              Execute a migration <code className="font-mono">20261204_01_financial_entries.sql</code> no SQL Editor do Supabase para habilitar lançamentos manuais e baixas de pagamento. Enquanto isso, seus contratos e OS do mês já aparecem listados abaixo.
            </span>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'fechamento_aulas' ? (
        <FechamentoMensalEscolaPanel
          month={month}
          onChangeMonth={setMonth}
          unitLabel={isEdu ? 'aula' : 'sessão'}
          onOpenChargeOrNfse={(entry, mode) => setChargeModal({ entry, mode })}
          onEntriesChanged={() => loadData(month)}
        />
      ) : activeTab === 'repasse' ? (
        <RepasseEquipePanel month={month} onExpenseCreated={() => loadData(month)} />
      ) : activeTab === 'fluxo' ? (
        <>
          {/* 4 Cards Executivos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Recebido no mês</span>
            <ArrowUpCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-xl font-bold text-emerald-700 mt-1.5 tabular-nums">
            {brl(kpis.recebido)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Entradas baixadas como pagas</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>A Receber (Lançado)</span>
            <Clock className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {brl(kpis.aReceber)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {kpis.unbilledContractsTotal > 0
              ? `+ ${brl(kpis.unbilledContractsTotal)} em contratos a faturar`
              : kpis.atrasados > 0
              ? `${kpis.atrasados} vencido(s)`
              : 'Em dia'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Despesas do mês</span>
            <ArrowDownCircle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-xl font-bold text-rose-700 mt-1.5 tabular-nums">
            {brl(kpis.despesasTotal)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Pagas: {brl(kpis.despesasPagas)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Saldo Realizado</span>
            <Wallet className="w-4 h-4 text-slate-700" />
          </div>
          <p
            className={`text-xl font-bold mt-1.5 tabular-nums ${
              kpis.saldoReal >= 0 ? 'text-slate-900' : 'text-rose-700'
            }`}
          >
            {brl(kpis.saldoReal)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Previsto no mês: {brl(kpis.saldoPrevisto)}
          </p>
        </div>
      </div>

      {/* Faturamento Rápido de Contratos e OS */}
      {unbilledSources.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-sky-600" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Receitas prontas para lançar em {month} ({unbilledSources.length})
              </h2>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {unbilledSources.map((src) => (
              <div
                key={`${src.source_type}:${src.source_id}`}
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 truncate">
                    {src.code} · {src.counterparty}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {src.title} · <strong className="text-slate-800">{brl(src.amount)}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!migrated || busyId === src.source_id}
                  onClick={() => handleBillSource(src)}
                  className="shrink-0 h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  {busyId === src.source_id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Lançar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filtros + Tabela de Lançamentos */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {([
              { id: 'todos', label: `Todos (${monthEntries.length})` },
              { id: 'receita', label: 'Receitas' },
              { id: 'despesa', label: 'Despesas' },
              { id: 'atrasado', label: `Atrasados (${kpis.atrasados})` },
              { id: 'pago', label: 'Pagos' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  filter === t.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
            Carregando lançamentos...
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhum lançamento financeiro neste mês com o filtro selecionado.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const st = effectiveEntryStatus(entry);
              const isIncome = entry.entry_type === 'receita';
              const total = Number(entry.amount) || 0;
              const paidAmt = getEntryPaidAmount(entry);
              const isPartial = st !== 'pago' && paidAmt > 0 && paidAmt < total;
              return (
                <div
                  key={entry.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isIncome ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                      />
                      <span className="font-semibold text-slate-900 truncate">
                        {entry.description}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {entry.category}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 pl-4">
                      {entry.counterparty ? `${entry.counterparty} · ` : ''}
                      Venc.: {formatDateBr(entry.due_date)} · {entry.payment_method || 'PIX'}
                      {isPartial ? (
                        <span className="text-sky-700 font-semibold">
                          {' '}· Pago {brl(paidAmt)} / Falta {brl(total - paidAmt)}
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`font-bold tabular-nums text-sm ${
                        isIncome ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {brl(total)}
                    </span>

                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        st === 'pago'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : isPartial
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : st === 'atrasado'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {st === 'pago'
                        ? 'Pago'
                        : isPartial
                        ? `Parcial (${Math.round((paidAmt / total) * 100)}%)`
                        : st === 'atrasado'
                        ? 'Atrasado'
                        : 'Pendente'}
                    </span>

                    {isIncome && (
                      <>
                        <button
                          type="button"
                          onClick={() => setChargeModal({ entry, mode: 'charge' })}
                          className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                            entry.payment_url
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                          title={entry.payment_url ? 'Ver link de pagamento / PIX' : 'Gerar cobrança PIX / Boleto / Cartão (Asaas)'}
                        >
                          <CreditCard className="w-3 h-3" /> {entry.payment_url ? 'Link PIX' : 'Cobrar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setChargeModal({ entry, mode: 'nfse' })}
                          className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                            entry.nfse_status === 'emitida'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : entry.nfse_id
                              ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                          title="Emitir ou consultar Nota Fiscal de Serviço (NFS-e)"
                        >
                          <FileText className="w-3 h-3" />{' '}
                          {entry.nfse_status === 'emitida'
                            ? `NF #${entry.nfse_number || 'OK'}`
                            : entry.nfse_id
                            ? 'NFS-e...'
                            : 'NFS-e'}
                        </button>
                      </>
                    )}

                    {st !== 'pago' && (
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={() => handlePartialPayment(entry)}
                        className="h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 transition"
                        title="Registrar sinal ou pagamento parcial neste mesmo lançamento"
                      >
                        + Parcial
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={() => handleTogglePaid(entry)}
                      className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition ${
                        st === 'pago'
                          ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                      title={st === 'pago' ? 'Estornar para pendente' : 'Dar baixa como pago'}
                    >
                      {st === 'pago' ? (
                        <>
                          <RotateCcw className="w-3 h-3" /> Reabrir
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Pago
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={() => handleDelete(entry.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Excluir lançamento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
        </>
      ) : (
        <div className="space-y-5">
          {/* Barra de configuração de % e ações rápidas */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-700">Participação sobre valor bruto:</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={0.5}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value) || 0)}
                  className="w-20 h-8 px-2.5 rounded-lg border border-slate-300 font-bold text-slate-900 text-center"
                />
                <span className="font-semibold text-slate-500">%</span>
              </div>
              <span className="text-[11px] text-slate-500">
                Calculado sobre receitas brutas (sem descontar mídia/Google Ads).
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!migrated}
                onClick={() => {
                  setForm({
                    entry_type: 'despesa',
                    category: 'Tráfego Pago / Google & Meta Ads (Reembolso)',
                    description: 'Report Tráfego Pago — Google Ads / Meta Ads',
                    counterparty: 'Alan Florêncio Souza (Cartão)',
                    amount: '',
                    due_date: new Date().toISOString().slice(0, 10),
                    payment_method: 'PIX',
                    status: 'pendente',
                    notes: 'Reembolso de campanha paga no cartão (custeada 100% pela empresa).',
                  });
                  setModalOpen(true);
                }}
                className="h-8 px-3 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Megaphone className="w-3.5 h-3.5" /> + Lançar Report Ads (Reembolso)
              </button>

              <button
                type="button"
                disabled={!migrated || partnerMetrics.commissionDueNow <= 0}
                onClick={() => {
                  setForm({
                    entry_type: 'despesa',
                    category: 'Repasse de Participação / Comissão',
                    description: `Repasse Participação ${commissionPct}% — Serviços Recebidos`,
                    counterparty: 'Alan Florêncio Souza',
                    amount: partnerMetrics.commissionDueNow.toFixed(2),
                    due_date: new Date().toISOString().slice(0, 10),
                    payment_method: 'PIX',
                    status: 'pago',
                    notes: `Acerto de participação ${commissionPct}% sobre valor bruto recebido.`,
                  });
                  setModalOpen(true);
                }}
                className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Registrar Repasse ({brl(partnerMetrics.commissionDueNow)})
              </button>
            </div>
          </div>

          {/* 4 Cards do Extrato Consolidado do Sócio + ROI */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white rounded-xl border border-emerald-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Participação Realizada ({commissionPct}%)</span>
                <Percent className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xl font-bold text-emerald-700 mt-1.5 tabular-nums">
                {brl(partnerMetrics.commissionDueNow)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Gerado: {brl(partnerMetrics.commissionEarned)} · Já repassado: {brl(partnerMetrics.commissionPaidOut)}
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Participação Prevista ({commissionPct}%)</span>
                <Clock className="w-4 h-4 text-sky-600" />
              </div>
              <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
                {brl(partnerMetrics.commissionForecast)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sobre {brl(partnerMetrics.grossPending)} a receber dos clientes
              </p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Reembolso Tráfego Pago</span>
                <Megaphone className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-xl font-bold text-amber-700 mt-1.5 tabular-nums">
                {brl(partnerMetrics.adsPending)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Já reembolsado: {brl(partnerMetrics.adsReimbursed)} · ROAS: {partnerMetrics.roas.toFixed(1)}x
              </p>
            </div>

            <div className="bg-[#0B2545] text-white rounded-xl p-4">
              <div className="flex items-center justify-between text-xs text-sky-200">
                <span>Total a Acertar Hoje</span>
                <Wallet className="w-4 h-4 text-sky-300" />
              </div>
              <p className="text-xl font-bold mt-1.5 tabular-nums">
                {brl(partnerMetrics.totalToSettleNow)}
              </p>
              <p className="text-[11px] text-sky-200/80 mt-0.5">
                Comissão realizada + Reembolso Ads pendente
              </p>
            </div>
          </div>

          {/* Tabela 1: Trabalhos Fechados & Participação 15% */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Trabalhos Fechados — Cálculo de {commissionPct}% sobre Valor Bruto
              </h2>
              <span className="text-[11px] text-slate-500">
                Bruto pago: <strong>{brl(partnerMetrics.grossPaid)}</strong> · A receber:{' '}
                <strong>{brl(partnerMetrics.grossPending)}</strong>
              </span>
            </div>
            {partnerMetrics.revenueEntries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Nenhuma receita lançada ainda.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {partnerMetrics.revenueEntries.map((rev) => {
                  const gross = Number(rev.amount) || 0;
                  const paidAmt = getEntryPaidAmount(rev);
                  const pctRatio = (Number(commissionPct) || 0) / 100;
                  const shareTotal = gross * pctRatio;
                  const sharePaid = paidAmt * pctRatio;
                  const isPaid = rev.status === 'pago';
                  const isPartial = !isPaid && paidAmt > 0 && paidAmt < gross;
                  return (
                    <div
                      key={rev.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900 truncate">{rev.description}</p>
                        <p className="text-[11px] text-slate-500">
                          {rev.counterparty ? `${rev.counterparty} · ` : ''}
                          Data: {formatDateBr(rev.due_date)}
                          {isPartial ? ` · Recebido ${brl(paidAmt)} de ${brl(gross)}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 tabular-nums">
                        <div className="text-right">
                          <span className="block text-[10px] text-slate-400">Valor Bruto</span>
                          <strong className="text-slate-800">{brl(gross)}</strong>
                        </div>
                        <div className="text-right">
                          <span className="block text-[10px] text-slate-400">
                            Participação ({commissionPct}%)
                          </span>
                          <strong className={isPaid ? 'text-emerald-700' : 'text-sky-700'}>
                            {isPartial ? `${brl(sharePaid)} / ${brl(shareTotal)}` : brl(shareTotal)}
                          </strong>
                        </div>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isPartial
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-sky-50 text-sky-700 border-sky-200'
                          }`}
                        >
                          {isPaid
                            ? 'Cliente Pagou (Liberado)'
                            : isPartial
                            ? `Parcial (${Math.round((paidAmt / gross) * 100)}% liberado)`
                            : 'Previsto (Aguardando Cliente)'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tabela 2: Tráfego Pago (Google & Meta Ads) & Reembolsos */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Relatórios de Tráfego Pago (Google & Meta Ads) — Reembolsos
              </h2>
              <span className="text-[11px] text-slate-500">
                Total investido: <strong>{brl(partnerMetrics.adsTotal)}</strong> · Retorno (ROAS):{' '}
                <strong className="text-emerald-700">{partnerMetrics.roas.toFixed(1)}x</strong>
              </span>
            </div>
            {partnerMetrics.adsEntries.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                Nenhum relatório de tráfego pago lançado ainda.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {partnerMetrics.adsEntries.map((ad) => {
                  const isPaid = ad.status === 'pago';
                  return (
                    <div
                      key={ad.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-slate-900">{ad.description}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDateBr(ad.due_date)}
                          {ad.notes ? ` · ${ad.notes}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <strong className="text-sm text-slate-900 tabular-nums">
                          {brl(Number(ad.amount))}
                        </strong>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {isPaid ? 'Reembolsado' : 'A Reembolsar'}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === ad.id}
                          onClick={() => handleTogglePaid(ad)}
                          className="h-7 px-2.5 rounded-lg text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                        >
                          {isPaid ? 'Reabrir' : 'Marcar Reembolsado'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Novo Lançamento */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md max-h-[92dvh] overflow-y-auto my-auto">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Novo Lançamento Financeiro</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      entry_type: 'receita',
                      category: receitaCats[0],
                    })
                  }
                  className={`py-2 rounded-lg font-semibold border transition ${
                    form.entry_type === 'receita'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  + Receita (Entrada)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      entry_type: 'despesa',
                      category: despesaCats[0],
                    })
                  }
                  className={`py-2 rounded-lg font-semibold border transition ${
                    form.entry_type === 'despesa'
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  - Despesa (Saída)
                </button>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Descrição *</label>
                <input
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={
                    form.entry_type === 'receita'
                      ? 'Ex.: Mensalidade Contrato PUC/Engitel'
                      : 'Ex.: Compra de Gás R-410A / Combustível'
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Valor (R$) *</label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    placeholder="4000.00"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vencimento *</label>
                  <input
                    required
                    type="date"
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Categoria</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white"
                  >
                    {(form.entry_type === 'receita'
                      ? receitaCats
                      : despesaCats
                    ).map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Forma de Pagamento
                  </label>
                  <select
                    value={form.payment_method}
                    onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white"
                  >
                    {PAYMENT_METHODS.map((pm) => (
                      <option key={pm} value={pm}>
                        {pm}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {form.entry_type === 'receita' ? 'Cliente' : 'Fornecedor'}
                  </label>
                  <input
                    value={form.counterparty}
                    onChange={(e) => setForm({ ...form, counterparty: e.target.value })}
                    placeholder="Opcional"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status Inicial</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as 'pendente' | 'pago' })
                    }
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white"
                  >
                    <option value="pendente">Pendente (A receber / A pagar)</option>
                    <option value="pago">Já Pago / Recebido</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar Lançamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {chargeModal && (
        <ChargeAndNfseModal
          entry={chargeModal.entry}
          initialMode={chargeModal.mode}
          onClose={() => setChargeModal(null)}
          onUpdated={(updated) => {
            setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
          }}
        />
      )}
    </div>
  );
}
