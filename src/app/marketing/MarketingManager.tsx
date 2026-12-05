'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Megaphone,
  MousePointerClick,
  TrendingUp,
  Target,
  Plus,
  RefreshCw,
  Printer,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import {
  CHANNEL_META,
  type AdIntegrationStatus,
  type MarketingCampaign,
  type MarketingChannel,
  type MarketingStatus,
} from '@/lib/marketing';
import { useTenant } from '@/components/tenant/TenantProvider';

function brl(v: number): string {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

interface ErpFunnel {
  totalLeads: number;
  closedDeals: number;
  closedValue: number;
  cashReceived: number;
}

export function MarketingManager() {
  const { tenant } = useTenant();
  const [loading, setLoading] = useState(true);
  const [migrated, setMigrated] = useState(true);
  const [campaigns, setCampaigns] = useState<MarketingCampaign[]>([]);
  const [integrations, setIntegrations] = useState<AdIntegrationStatus>({
    googleAdsConnected: false,
    metaAdsConnected: false,
  });
  const [funnel, setFunnel] = useState<ErpFunnel>({
    totalLeads: 0,
    closedDeals: 0,
    closedValue: 0,
    cashReceived: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    channel: 'google_ads' as MarketingChannel,
    name: '',
    status: 'ativa' as MarketingStatus,
    period_start: new Date().toISOString().slice(0, 10),
    spend: '',
    impressions: '',
    clicks: '',
    notes: '',
  });

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/manual/api/marketing', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao carregar campanhas.');
      } else {
        setMigrated(Boolean(data.migrated));
        setCampaigns(data.campaigns || []);
        setIntegrations(data.integrations || { googleAdsConnected: false, metaAdsConnected: false });
        setFunnel(
          data.erpFunnel || { totalLeads: 0, closedDeals: 0, closedValue: 0, cashReceived: 0 }
        );
      }
    } catch {
      setError('Erro de conexão ao carregar Marketing & Campanhas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const totals = useMemo(() => {
    const spend = campaigns.reduce((s, c) => s + (Number(c.spend) || 0), 0);
    const clicks = campaigns.reduce((s, c) => s + (Number(c.clicks) || 0), 0);
    const impressions = campaigns.reduce((s, c) => s + (Number(c.impressions) || 0), 0);
    const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
    const cpc = clicks > 0 ? spend / clicks : 0;
    const cac = funnel.closedDeals > 0 ? spend / funnel.closedDeals : 0;
    const roasClosed = spend > 0 ? funnel.closedValue / spend : 0;
    const roasCash = spend > 0 ? funnel.cashReceived / spend : 0;
    return { spend, clicks, impressions, ctr, cpc, cac, roasClosed, roasCash };
  }, [campaigns, funnel]);

  async function handleSyncApi() {
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/manual/api/marketing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_api' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'API de anúncios ainda não conectada.');
      } else {
        setNotice(`Sincronização via API concluída (${data.syncedCount || 0} campanhas atualizadas).`);
        await loadData();
      }
    } finally {
      setSyncing(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/manual/api/marketing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          spend: Number(String(form.spend).replace(',', '.')) || 0,
          impressions: Number(form.impressions) || 0,
          clicks: Number(form.clicks) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao salvar campanha.');
      } else {
        setModalOpen(false);
        setForm({
          channel: 'google_ads',
          name: '',
          status: 'ativa',
          period_start: new Date().toISOString().slice(0, 10),
          spend: '',
          impressions: '',
          clicks: '',
          notes: '',
        });
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSendReimbursement(camp: MarketingCampaign) {
    if (
      !window.confirm(
        `Lançar reembolso de ${brl(Number(camp.spend))} (${camp.name}) em Contas a Pagar / Financeiro como pendente de reembolso?`
      )
    ) {
      return;
    }
    const res = await fetch('/manual/api/financial', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        entry_type: 'despesa',
        category: 'Tráfego Pago / Google & Meta Ads (Reembolso)',
        description: `Reembolso Mídia — ${camp.name}`,
        counterparty: 'Cartão Sócio / Tráfego Pago',
        amount: Number(camp.spend),
        due_date: new Date().toISOString().slice(0, 10),
        payment_method: 'PIX',
        status: 'pendente',
        notes: `${CHANNEL_META[camp.channel]?.label || camp.channel} | ${camp.clicks} cliques · ${camp.impressions} impressões`,
      }),
    });
    if (res.ok) {
      setNotice(`Reembolso de ${brl(Number(camp.spend))} enviado ao Financeiro (aba Participação & Ads)!`);
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d?.error || 'Erro ao lançar reembolso no Financeiro.');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Remover esta campanha?')) return;
    await fetch(`/manual/api/marketing?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadData();
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Marketing & Campanhas · ROI Real
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Cruza investimento em Google Ads & Meta Ads diretamente com orçamentos fechados e caixa real do ERP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncApi}
            className="h-9 px-3 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold inline-flex items-center gap-1.5"
            title="Sincronizar gastos, cliques e impressões diretamente via API Google Ads / Meta Ads"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            Sincronizar API
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Relatório PDF
          </button>

          <button
            type="button"
            disabled={!migrated}
            onClick={() => setModalOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Nova Campanha
          </button>
        </div>
      </div>

      {/* Cabeçalho de Impressão (só aparece no PDF) */}
      <div className="hidden print:block pb-4 border-b-2 border-slate-900 mb-4">
        <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">
          Report Executivo de Performance — Tráfego Pago & Conversão
        </p>
        <h1 className="text-xl font-bold text-slate-900 mt-1">{tenant.company_name}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Emitido em {new Date().toLocaleDateString('pt-BR')} · Dados integrados ao ERP
        </p>
      </div>

      {/* Status de Integração API */}
      <div className="print:hidden rounded-xl border border-slate-200 bg-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-semibold text-slate-700">Conexões de API:</span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              integrations.googleAdsConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            Google Ads API: {integrations.googleAdsConnected ? 'Conectada' : 'Pronta p/ credenciais'}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
              integrations.metaAdsConnected
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'
            }`}
          >
            Meta Ads API: {integrations.metaAdsConnected ? 'Conectada' : 'Pronta p/ credenciais'}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Rastreamento UTM / gclid / fbclid ativo em <code className="font-mono">/solicitar</code>
        </span>
      </div>

      {!migrated && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="block">Tabela de campanhas aguardando ativação no Supabase</strong>
            <span>
              Rode <code className="font-mono">20261205_01_marketing_campaigns.sql</code> no SQL Editor do Supabase para habilitar o registro e a sincronização via API.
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

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {notice}
          </span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4 KPIs Executivos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Investimento em Mídia</span>
            <Megaphone className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {brl(totals.spend)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {campaigns.length} campanha(s) registradas
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Tráfego (Cliques / Imp.)</span>
            <MousePointerClick className="w-4 h-4 text-violet-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {totals.clicks.toLocaleString('pt-BR')} cliques
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {totals.impressions.toLocaleString('pt-BR')} imp. · CTR {totals.ctr.toFixed(1)}% · CPC {brl(totals.cpc)}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>CAC Real (Custo / Venda)</span>
            <Target className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-xl font-bold text-slate-900 mt-1.5 tabular-nums">
            {totals.cac > 0 ? brl(totals.cac) : '—'}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {funnel.closedDeals} fechado(s) de {funnel.totalLeads} orçamento(s) no ERP
          </p>
        </div>

        <div className="bg-[#0B2545] text-white rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-sky-200">
            <span>ROAS Real (ERP)</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-xl font-bold mt-1.5 tabular-nums">
            {totals.roasClosed > 0 ? `${totals.roasClosed.toFixed(1)}x` : '—'}
          </p>
          <p className="text-[11px] text-sky-200/80 mt-0.5">
            Fechado: {brl(funnel.closedValue)} · Em caixa: {brl(funnel.cashReceived)} ({totals.roasCash.toFixed(1)}x)
          </p>
        </div>
      </div>

      {/* Tabela de Campanhas */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Extrato por Canal e Campanha
          </h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-xs text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
            Carregando campanhas...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhuma campanha registrada ainda. Clique em <strong>+ Nova Campanha</strong> ou conecte sua API do Google/Meta Ads.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {campaigns.map((c) => {
              const meta = CHANNEL_META[c.channel] || CHANNEL_META.outro;
              const cpc = c.clicks > 0 ? Number(c.spend) / c.clicks : 0;
              return (
                <div
                  key={c.id}
                  className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${meta.badgeCls}`}>
                        {meta.label}
                      </span>
                      <span className="font-semibold text-slate-900">{c.name}</span>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        {c.sync_source === 'manual' ? 'Manual' : 'API Sync'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {c.impressions.toLocaleString('pt-BR')} impressões · {c.clicks.toLocaleString('pt-BR')} cliques
                      {cpc > 0 ? ` · CPC ${brl(cpc)}` : ''}
                      {c.notes ? ` · ${c.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <strong className="text-sm text-slate-900 tabular-nums">
                      {brl(Number(c.spend))}
                    </strong>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        c.status === 'ativa'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {c.status === 'ativa' ? 'Ativa' : c.status === 'pausada' ? 'Pausada' : 'Concluída'}
                    </span>

                    {Number(c.spend) > 0 && (
                      <button
                        type="button"
                        onClick={() => handleSendReimbursement(c)}
                        className="print:hidden h-7 px-2.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-semibold inline-flex items-center gap-1"
                        title="Enviar este valor como reembolso pendente no Financeiro"
                      >
                        <Wallet className="w-3 h-3" /> Reembolsar
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="print:hidden p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Remover campanha"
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

      {/* Modal Nova Campanha */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Nova Campanha de Marketing</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Canal *</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value as MarketingChannel })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white"
                  >
                    <option value="google_ads">Google Ads</option>
                    <option value="meta_ads">Instagram / Meta Ads</option>
                    <option value="organico">Orgânico</option>
                    <option value="indicacao">Indicação</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as MarketingStatus })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2 bg-white"
                  >
                    <option value="ativa">Ativa</option>
                    <option value="pausada">Pausada</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nome da Campanha *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex.: Google Ads — Performance Max-1"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Gasto (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.spend}
                    onChange={(e) => setForm({ ...form, spend: e.target.value })}
                    placeholder="114.19"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cliques</label>
                  <input
                    type="number"
                    min="0"
                    value={form.clicks}
                    onChange={(e) => setForm({ ...form, clicks: e.target.value })}
                    placeholder="253"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Impressões</label>
                  <input
                    type="number"
                    min="0"
                    value={form.impressions}
                    onChange={(e) => setForm({ ...form, impressions: e.target.value })}
                    placeholder="7604"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Observações</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Ex.: Otimização IA / Cliques qualificados para WhatsApp"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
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
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar Campanha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
