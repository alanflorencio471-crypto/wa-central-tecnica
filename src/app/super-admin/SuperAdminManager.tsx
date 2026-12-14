'use client';

import { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  ShieldCheck,
  CheckCircle2,
  PauseCircle,
  AlertTriangle,
  Users,
  Sparkles,
  Loader2,
  X,
  Globe,
  Trash2,
  CreditCard,
  MessageSquare,
  ExternalLink,
} from 'lucide-react';
import { waLinkToCustomer } from '@/lib/agenda';
import { TENANT_SEGMENT_LIST } from '@/lib/segments';
import {
  ALL_MODULE_KEYS,
  MODULE_PRESETS,
  TENANT_MODULES,
  type TenantModuleKey,
} from '@/lib/modules';
import { TENANT_TEMPLATES } from '@/lib/tenant-templates';

interface DomainRow {
  id: string;
  tenant_id: string;
  domain: string;
  is_primary: boolean;
}

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  price_monthly_cents: number;
  max_users: number;
  max_monthly_ai_calls: number;
}

interface TenantRow {
  id: string;
  slug: string;
  company_name: string;
  cnpj?: string | null;
  city?: string | null;
  state?: string | null;
  whatsapp?: string | null;
  primary_color?: string;
  status: 'trialing' | 'active' | 'past_due' | 'suspended' | 'canceled';
  segment?: string | null;
  plan_id?: string | null;
  active_users: number;
  plans?: PlanRow | null;
  created_at: string;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  active: { label: 'Ativa', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  trialing: { label: 'Trial', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  past_due: { label: 'Inadimplente', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  suspended: { label: 'Suspensa', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  canceled: { label: 'Cancelada', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

export function SuperAdminManager({ isPlatformAdmin }: { isPlatformAdmin: boolean }) {
  const [loading, setLoading] = useState(true);
  const [migrated, setMigrated] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tenants, setTenants] = useState<TenantRow[]>([]);
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState<'todos' | 'atencao' | 'ativas'>('todos');
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [domains, setDomains] = useState<DomainRow[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [modulesModal, setModulesModal] = useState<{
    tenantId: string;
    companyName: string;
    selected: TenantModuleKey[];
  } | null>(null);
  const [savingModules, setSavingModules] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    company_name: '',
    slug: '',
    cnpj: '',
    city: '',
    whatsapp: '',
    plan_id: '',
    owner_name: '',
    owner_email: '',
    owner_password: '',
    segment: 'climatizacao',
    primary_color: '#0B2545',
    accent_color: '#0EA5E9',
    enabled_modules: null as string[] | null,
  });

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [res, domRes] = await Promise.all([
        fetch('/api/super-admin/tenants', { cache: 'no-store' }),
        fetch('/api/super-admin/domains', { cache: 'no-store' }),
      ]);
      const data = await res.json();
      const domData = domRes.ok ? await domRes.json() : { domains: [] };
      if (!res.ok) {
        setError(data?.error || 'Sem acesso ao painel Super-Admin.');
        setMigrated(false);
      } else {
        setMigrated(Boolean(data.migrated));
        setTenants(data.tenants || []);
        setPlans(data.plans || []);
        setDomains(domData.domains || []);
        if (data.error) setError(data.error);
      }
    } catch (e: any) {
      setError(e?.message || 'Erro de conexão.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddDomain(tenantId: string, companyName: string) {
    const input = window.prompt(
      `Informe o domínio ou subdomínio para ${companyName} (ex.: wa.suamarca.com.br ou erp.cliente.com.br):`
    );
    if (!input || !input.trim()) return;
    const res = await fetch('/api/super-admin/domains', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenant_id: tenantId, domain: input.trim(), is_primary: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error || 'Não foi possível vincular o domínio.');
      return;
    }
    loadData();
  }

  async function handleDeleteDomain(domainId: string) {
    if (!window.confirm('Remover este domínio vinculado?')) return;
    await fetch(`/api/super-admin/domains?id=${encodeURIComponent(domainId)}`, {
      method: 'DELETE',
    });
    loadData();
  }

  async function handleSegmentChange(tenantId: string, segment: string) {
    const res = await fetch('/api/super-admin/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'change_segment', tenantId, segment }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error || 'Não foi possível atualizar o segmento.');
      return;
    }
    loadData();
  }

  async function handleGenerateBilling(tenantId: string, companyName: string) {
    if (
      !window.confirm(
        `Gerar assinatura mensal recorrente (PIX/Boleto/Cartão via Asaas) para ${companyName}?`
      )
    ) {
      return;
    }
    const res = await fetch('/api/super-admin/billing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data?.error || 'Erro ao gerar cobrança.');
      return;
    }
    if (data.paymentUrl) {
      navigator.clipboard?.writeText(data.paymentUrl).catch(() => {});
      alert(`Assinatura criada! Link de pagamento copiado:\n${data.paymentUrl}`);
    } else {
      alert('Assinatura criada no Asaas com sucesso!');
    }
    loadData();
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateTenant(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/super-admin/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_tenant', ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao criar empresa.');
      } else {
        setShowCreate(false);
        setForm({
          company_name: '',
          slug: '',
          cnpj: '',
          city: '',
          whatsapp: '',
          plan_id: '',
          owner_name: '',
          owner_email: '',
          owner_password: '',
          segment: 'climatizacao',
          primary_color: '#0B2545',
          accent_color: '#0EA5E9',
          enabled_modules: null,
        });
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(tenantId: string, status: string) {
    const res = await fetch('/api/super-admin/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_status', tenantId, status }),
    });
    if (res.ok) await loadData();
  }

  async function handlePlanChange(tenantId: string, planId: string) {
    const res = await fetch('/api/super-admin/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'change_plan', tenantId, planId }),
    });
    if (res.ok) await loadData();
  }

  const activeCount = tenants.filter((t) => t.status === 'active' || t.status === 'trialing').length;
  const suspendedCount = tenants.filter((t) => t.status === 'suspended' || t.status === 'past_due').length;
  const mrrCents = tenants
    .filter((t) => t.status === 'active' && !t.slug.startsWith('demo-'))
    .reduce((sum, t) => sum + (t.plans?.price_monthly_cents || 0), 0);
  const mrrFormatted = (mrrCents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full mb-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Painel Central SaaS
          </div>
          <h1 className="text-xl font-bold text-slate-900">Empresas & Assinaturas</h1>
          <p className="text-xs text-slate-500">
            Gerencie tenants ativos, planos contratados, limites de usuários e bloqueios operacionais.
          </p>
        </div>

        {migrated && isPlatformAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/plataforma"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Página de Vendas
            </a>
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
            >
              <Plus className="w-4 h-4" />
              Nova Empresa
            </button>
          </div>
        )}
      </div>

      {/* Aviso quando migrations da Fase 2 ainda não foram rodadas */}
      {!migrated && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <p className="font-semibold">Aguardando aplicação das migrations Multi-Tenant no Supabase</p>
            <p>
              {error ||
                'Execute os 3 arquivos SQL da Fase 2 em supabase/migrations/20261203_01..03 no SQL Editor do Supabase para ativar o painel multi-tenant.'}
            </p>
          </div>
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Total de Empresas</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{tenants.length}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Ativas / Trial</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Suspensas / Inadimplentes</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">{suspendedCount}</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-xl p-4">
          <p className="text-[11px] font-medium text-slate-500">Receita Mensal (MRR Ativo)</p>
          <p className="text-2xl font-bold text-indigo-700 mt-1">{mrrFormatted}</p>
        </div>
      </div>

      {/* Barra de busca + filtro "Precisam de atenção" + selo de privacidade */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <input
            type="text"
            value={tenantSearch}
            onChange={(e) => setTenantSearch(e.target.value)}
            placeholder="Buscar empresa ou slug..."
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white min-w-[200px] flex-1 max-w-xs"
          />
          {([
            { id: 'todos', label: `Todas (${tenants.length})` },
            {
              id: 'atencao',
              label: `Precisam de atenção (${tenants.filter((t) => t.status !== 'active').length})`,
            },
            { id: 'ativas', label: `Ativas (${tenants.filter((t) => t.status === 'active').length})` },
          ] as const).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTenantStatusFilter(f.id)}
              className={`h-9 px-3 rounded-xl font-semibold border transition ${
                tenantStatusFilter === f.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-xl">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          Dados clínicos privados dos tenants bloqueados
        </span>
      </div>

      {/* Tabela de Empresas */}
      <div className="bg-white border border-slate-200/90 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando empresas...
          </div>
        ) : tenants.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            Nenhuma empresa cadastrada na tabela <code className="font-mono">tenants</code> ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Plano</th>
                  <th className="px-4 py-3">Limites</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {tenants
                  .filter((t) => {
                    if (tenantStatusFilter === 'atencao' && t.status === 'active') return false;
                    if (tenantStatusFilter === 'ativas' && t.status !== 'active') return false;
                    const q = tenantSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (t.company_name || '').toLowerCase().includes(q) ||
                      (t.slug || '').toLowerCase().includes(q)
                    );
                  })
                  .map((t) => {
                  const badge = STATUS_BADGE[t.status] || STATUS_BADGE.active;
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-7 h-7 rounded-md flex items-center justify-center text-white shrink-0"
                            style={{ backgroundColor: t.primary_color || '#0B2545' }}
                          >
                            <Building2 className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{t.company_name}</p>
                            <p className="text-[11px] text-slate-400">
                              {t.slug} {t.city ? `· ${t.city}` : ''}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              {domains
                                .filter((d) => d.tenant_id === t.id)
                                .map((d) => (
                                  <span
                                    key={d.id}
                                    className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-mono"
                                  >
                                    <Globe className="w-2.5 h-2.5" />
                                    {d.domain}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteDomain(d.id)}
                                      className="text-sky-500 hover:text-rose-600"
                                      title="Remover domínio"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  </span>
                                ))}
                              <button
                                type="button"
                                onClick={() => handleAddDomain(t.id, t.company_name)}
                                className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border border-dashed border-slate-300 text-slate-500 hover:text-slate-800 hover:border-slate-400"
                              >
                                <Globe className="w-2.5 h-2.5" /> + Domínio
                              </button>
                              {!t.slug.startsWith('demo-') && (
                                <a
                                  href={
                                    (t.whatsapp
                                      ? waLinkToCustomer(
                                          t.whatsapp,
                                          `Olá ${t.company_name}! Passando para enviar o lembrete da mensalidade do plano *${
                                            t.plans?.name || 'Starter'
                                          }* (${((t.plans?.price_monthly_cents || 14900) / 100).toLocaleString(
                                            'pt-BR',
                                            { style: 'currency', currency: 'BRL' }
                                          )}) da Central Operacional. Segue a chave PIX para pagamento.`
                                        )
                                      : null) ||
                                    `https://api.whatsapp.com/send?text=${encodeURIComponent(
                                      `Olá ${t.company_name}! Lembrete da mensalidade do plano ${
                                        t.plans?.name || 'Starter'
                                      } (${((t.plans?.price_monthly_cents || 14900) / 100).toLocaleString(
                                        'pt-BR',
                                        { style: 'currency', currency: 'BRL' }
                                      )}) da Central Operacional.`
                                    )}`
                                  }
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 font-semibold"
                                  title="Enviar cobrança da mensalidade no WhatsApp"
                                >
                                  <MessageSquare className="w-2.5 h-2.5" /> Cobrar Mensalidade
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setModulesModal({
                                    tenantId: t.id,
                                    companyName: t.company_name,
                                    selected:
                                      Array.isArray((t as any).enabled_modules) &&
                                      (t as any).enabled_modules.length > 0
                                        ? ((t as any).enabled_modules as TenantModuleKey[])
                                        : [...ALL_MODULE_KEYS],
                                  })
                                }
                                className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100 font-medium"
                              >
                                Módulos (
                                {Array.isArray((t as any).enabled_modules) &&
                                (t as any).enabled_modules.length > 0
                                  ? `${(t as any).enabled_modules.length}/${ALL_MODULE_KEYS.length}`
                                  : 'Todos'}
                                )
                              </button>
                              {t.id !== '631cc317-1b0e-4ab7-b222-cd61a51cce8c' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (
                                      !window.confirm(
                                        `Excluir permanentemente a empresa "${t.company_name}" e seus usuários exclusivos?`
                                      )
                                    )
                                      return;
                                    const res = await fetch('/api/super-admin/tenants', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({
                                        action: 'delete_tenant',
                                        tenantId: t.id,
                                      }),
                                    });
                                    const data = await res.json();
                                    if (!res.ok) {
                                      alert(data?.error || 'Erro ao excluir empresa.');
                                    } else {
                                      setTenants((prev) => prev.filter((item) => item.id !== t.id));
                                    }
                                  }}
                                  className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium"
                                  title="Excluir empresa"
                                >
                                  <Trash2 className="w-2.5 h-2.5" /> Excluir
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 space-y-1.5">
                        <select
                          value={t.plan_id || ''}
                          onChange={(e) => handlePlanChange(t.id, e.target.value)}
                          className="text-xs border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-700 block w-full"
                        >
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (R$ {(p.price_monthly_cents / 100).toFixed(0)}/mês)
                            </option>
                          ))}
                        </select>
                        <select
                          value={t.segment || 'climatizacao'}
                          onChange={(e) => handleSegmentChange(t.id, e.target.value)}
                          title="Segmento de atuação (ativa/desativa módulos como PMOC e Base Técnica HVAC)"
                          className="text-[11px] border border-slate-200 rounded-md px-2 py-1 bg-slate-50 text-slate-600 block w-full"
                        >
                          {TENANT_SEGMENT_LIST.map((seg) => (
                            <option key={seg.id} value={seg.id}>
                              Segmento: {seg.shortLabel}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div className="flex items-center gap-3 text-[11px]">
                          <span className="inline-flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            {t.active_users}/{t.plans?.max_users ?? '∞'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-slate-400" />
                            {t.plans?.max_monthly_ai_calls ?? '∞'} IA/mês
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleGenerateBilling(t.id, t.company_name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 text-[11px] font-semibold"
                            title="Gerar link de assinatura recorrente via Asaas (PIX/Boleto/Cartão)"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Cobrar
                          </button>
                          {t.status === 'suspended' ? (
                            <button
                              onClick={() => handleStatusChange(t.id, 'active')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Reativar
                            </button>
                          ) : (
                            <button
                              onClick={() => handleStatusChange(t.id, 'suspended')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-[11px] font-semibold"
                            >
                              <PauseCircle className="w-3.5 h-3.5" /> Suspender
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Nova Empresa */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Cadastrar Nova Empresa (Tenant)</h2>
              <button onClick={() => setShowCreate(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTenant} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Nome da Empresa *</label>
                  <input
                    required
                    value={form.company_name}
                    onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    placeholder="Ex.: Clima Sul Refrigeração"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Slug (Subdomínio)</label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="clima-sul"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Plano</label>
                  <select
                    value={form.plan_id}
                    onChange={(e) => setForm({ ...form, plan_id: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="">Starter (Padrão)</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cidade</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Campinas"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">WhatsApp</label>
                  <input
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="5519999999999"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <p className="font-semibold text-slate-800 mb-2">Proprietário Inicial (Opcional)</p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    value={form.owner_name}
                    onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                    placeholder="Nome do responsável"
                    className="border border-slate-200 rounded-lg px-3 py-2"
                  />
                  <input
                    type="email"
                    value={form.owner_email}
                    onChange={(e) => setForm({ ...form, owner_email: e.target.value })}
                    placeholder="email@empresa.com.br"
                    className="border border-slate-200 rounded-lg px-3 py-2"
                  />
                  <input
                    type="password"
                    value={form.owner_password}
                    onChange={(e) => setForm({ ...form, owner_password: e.target.value })}
                    placeholder="Senha inicial (mín. 6 caracteres)"
                    className="col-span-2 border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
                >
                  {saving ? 'Criando...' : 'Criar Empresa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {modulesModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Módulos ativos — {modulesModal.companyName}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Escolha exatamente quais módulos esta empresa enxerga na plataforma.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModulesModal(null)}
                className="text-slate-400 hover:text-slate-700 text-sm px-2"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {MODULE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      setModulesModal((prev) =>
                        prev ? { ...prev, selected: [...preset.modules] } : null
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-medium text-slate-700"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                {TENANT_MODULES.map((m) => {
                  const checked = modulesModal.selected.includes(m.key);
                  return (
                    <label
                      key={m.key}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition ${
                        checked
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 hover:bg-slate-50/50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setModulesModal((prev) => {
                            if (!prev) return null;
                            const next = prev.selected.includes(m.key)
                              ? prev.selected.filter((k) => k !== m.key)
                              : [...prev.selected, m.key];
                            return { ...prev, selected: next };
                          })
                        }
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 block">{m.label}</span>
                        <span className="text-[10px] text-slate-500 block leading-snug">
                          {m.description}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModulesModal(null)}
                  className="px-3.5 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={savingModules || modulesModal.selected.length === 0}
                  onClick={async () => {
                    setSavingModules(true);
                    try {
                      const res = await fetch('/api/super-admin/tenants', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          action: 'change_modules',
                          tenantId: modulesModal.tenantId,
                          enabledModules: modulesModal.selected,
                        }),
                      });
                      const data = await res.json();
                      if (!res.ok) {
                        alert(data?.error || 'Erro ao salvar módulos.');
                      } else {
                        setTenants((prev) =>
                          prev.map((item) =>
                            item.id === modulesModal.tenantId
                              ? ({ ...item, enabled_modules: modulesModal.selected } as any)
                              : item
                          )
                        );
                        setModulesModal(null);
                      }
                    } finally {
                      setSavingModules(false);
                    }
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingModules ? 'Salvando...' : 'Salvar Módulos'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
