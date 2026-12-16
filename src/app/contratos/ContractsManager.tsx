'use client';

import React, { useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Building2,
  ClipboardCheck,
  Copy,
  Check,
  ExternalLink,
  Calendar,
  Wrench,
  Save,
  X,
  Loader2,
  Trash2,
  ShieldAlert,
  History,
  Lock,
  MessageSquare,
  Pencil,
} from 'lucide-react';
import Link from 'next/link';
import type { LinkedContractWorkOrder } from '@/lib/contract-work-order';
import { clientWorkOrderUrl, extractBrazilianWhatsApp, msgContract } from '@/lib/whatsapp-messages';
import { publicOriginForTenant } from '@/lib/agenda';
import { useTenant } from '@/components/tenant/TenantProvider';
import type {
  AccessType,
  AssetCategory,
  ContractFrequency,
  ContractRelationship,
  ContractTemplateId,
  FilterCheckStatus,
  ServiceContract,
  SstDocument,
} from '@/lib/service-contracts-types';
import {
  ASSET_CATEGORY_LABELS,
  CLAUSE_CATEGORY_LABELS,
  currentMonthKey,
  FREQUENCY_LABELS,
  TEMPLATE_META,
} from '@/lib/service-contracts-types';
import { auditServiceContract } from '@/lib/contracts-validator';
import { ContractAuditTab } from './ContractAuditTab';
import { ContractHistoryTab } from './ContractHistoryTab';
import type { UserRole } from '@/modules/iam/types';

interface Props {
  initialContracts: ServiceContract[];
  initialWorkOrdersByContract?: Record<string, LinkedContractWorkOrder[]>;
  initialSelectedId?: string;
  initialTab?: string;
  userRole: UserRole;
}

const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  rascunho: { label: 'Rascunho', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  em_revisao: { label: 'Em Revisão', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  aprovado_assinatura: { label: 'Liberado Assinatura', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  assinado: { label: 'Assinado & Fechado', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  enviado: { label: 'Enviado', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  ativo: { label: 'Ativo (OS Gerada)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  pausado: { label: 'Pausado', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  encerrado: { label: 'Encerrado', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ACCESS_LABEL: Record<AccessType, string> = {
  piso: 'Piso / Casa Máq.',
  escada: 'Escada',
  altura_nr35: 'Altura > 2m (NR-35)',
};

export function ContractsManager({
  initialContracts,
  initialWorkOrdersByContract = {},
  initialSelectedId,
  initialTab,
  userRole,
}: Props) {
  const { tenant } = useTenant();
  const canEditContract = userRole === 'owner' || userRole === 'admin' || userRole === 'manager' || userRole === 'commercial';
  const [contracts, setContracts] = useState<ServiceContract[]>(initialContracts);
  const [workOrdersByContract, setWorkOrdersByContract] =
    useState<Record<string, LinkedContractWorkOrder[]>>(initialWorkOrdersByContract);
  const [selectedId, setSelectedId] = useState<string | null>(
    (initialSelectedId && initialContracts.some((c) => c.id === initialSelectedId)
      ? initialSelectedId
      : initialContracts[0]?.id) || null
  );
  const validTabs = ['auditoria', 'mensal', 'escopo', 'sst', 'dados', 'historico'];
  const [activeTab, setActiveTab] = useState<'auditoria' | 'mensal' | 'escopo' | 'sst' | 'dados' | 'historico'>(
    (initialTab && validTabs.includes(initialTab) ? (initialTab as any) : 'dados')
  );
  const [closeOsModalOpen, setCloseOsModalOpen] = useState(false);
  const [closeVisitDate, setCloseVisitDate] = useState('');
  const [closeVisitPeriod, setCloseVisitPeriod] = useState<'manha' | 'tarde' | 'noite'>('manha');
  const [forceNewCycleOs, setForceNewCycleOs] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthKey());
  const [filterCat, setFilterCat] = useState<string>('todos');
  const [copiedLink, setCopiedLink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modal Novo Contrato (Universal: 4 Templates + Direto B2B / Subcontratação)
  const [showCreate, setShowCreate] = useState(false);
  const [newForm, setNewForm] = useState({
    template_id: 'cag_filtros' as ContractTemplateId,
    relationship_mode: 'subcontratacao_b2b2b' as ContractRelationship,
    frequency: 'mensal' as ContractFrequency,
    title: TEMPLATE_META.cag_filtros.defaultTitle,
    partner_name: '',
    partner_cnpj: '',
    partner_contact: '',
    partner_phone: '',
    end_client_name: '',
    end_client_unit: 'Unidade / Campus Principal',
    end_client_city: 'Campinas',
    monthly_amount: '8500',
    payment_terms: '30 dias após emissão da NF',
    execution_window: 'Após 18h (seg. a sex.) ou Sábados',
    monthly_hours_cap: '32',
    qtd_filtro_y: '39',
    qtd_bombas: '5',
    qtd_chillers: '7',
    qtd_geral: '10',
  });

  function selectTemplate(tpl: ContractTemplateId) {
    const meta = TEMPLATE_META[tpl];
    setNewForm((prev) => ({
      ...prev,
      template_id: tpl,
      relationship_mode: meta.defaultRelationship,
      title: meta.defaultTitle,
      execution_window:
        tpl === 'cag_filtros'
          ? 'Após 18h (seg. a sex.) ou Sábados'
          : tpl === 'plantao_sla'
          ? 'Atendimento SLA (Comercial + Plantão)'
          : 'Horário comercial (seg. a sex.)',
    }));
  }

  // Form Nova Visita / Turno
  const [visitForm, setVisitForm] = useState({
    date: new Date().toISOString().split('T')[0],
    start_time: '08:00',
    end_time: '16:00',
    hours: '8',
    technicians: '',
    notes: '',
  });

  // Nota rápida de anomalia
  const [anomalyTag, setAnomalyTag] = useState<string | null>(null);
  const [anomalyNote, setAnomalyNote] = useState('');

  const selected = useMemo(
    () => contracts.find((c) => c.id === selectedId) || null,
    [contracts, selectedId]
  );

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  function replaceContract(updated: ServiceContract) {
    setContracts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }

  async function handleCreateContract(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          ...newForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || 'Erro ao criar contrato.');
      } else {
        setContracts((prev) => [data.contract, ...prev]);
        setSelectedId(data.contract.id);
        setShowCreate(false);
        showToast('Contrato corporativo criado com sucesso!');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckFilter(tag: string, status: FilterCheckStatus, notes?: string) {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'check_filter',
          id: selected.id,
          month: selectedMonth,
          tag,
          status,
          notes,
        }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        setAnomalyTag(null);
        setAnomalyNote('');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleAddVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_visit',
          id: selected.id,
          month: selectedMonth,
          visit: visitForm,
        }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        setVisitForm((prev) => ({ ...prev, notes: '' }));
        showToast('Turno registrado no ciclo mensal!');
      }
    } finally {
      setSaving(false);
    }
  }

  function registerGeneratedWorkOrder(contractId: string, wo: any) {
    if (!wo || !wo.id) return;
    setWorkOrdersByContract((prev) => {
      const curr = prev[contractId] || [];
      if (curr.some((x) => x.id === wo.id)) return prev;
      return {
        ...prev,
        [contractId]: [
          {
            id: wo.id,
            order_number: wo.order_number,
            status: wo.status,
            scheduled_for: wo.scheduled_for,
            share_token: wo.share_token,
            total_service: wo.total_service,
            created_at: wo.created_at,
            contract_id: contractId,
          },
          ...curr,
        ],
      };
    });
  }

  async function handleCloseAndGenerateOs(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'close_and_generate_os',
          id: selected.id,
          visitDate: closeVisitDate || undefined,
          period: closeVisitPeriod,
          forceNewCycle: forceNewCycleOs,
        }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        if (data.workOrder) {
          registerGeneratedWorkOrder(data.contract.id, data.workOrder);
        }
        setCloseOsModalOpen(false);
        showToast(
          data.workOrderAlreadyExisted
            ? `Contrato ativo! OS já vinculada: ${data.workOrder?.order_number}`
            : `✅ Contrato fechado e Ordem de Serviço ${data.workOrder?.order_number} gerada!`
        );
      } else {
        alert(data?.error || 'Erro ao fechar contrato e gerar OS.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveUpdates(
    updates: Partial<ServiceContract>,
    message = 'Alterações salvas!',
    options?: { bumpVersion?: boolean; changeSummary?: string }
  ) {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update',
          id: selected.id,
          updates,
          bumpVersion: options?.bumpVersion,
          changeSummary: options?.changeSummary,
        }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        if (data.workOrder) {
          registerGeneratedWorkOrder(data.contract.id, data.workOrder);
          showToast(`${message} · OS ${data.workOrder.order_number} gerada automaticamente!`);
        } else {
          showToast(message);
        }
      } else {
        alert(data?.error || 'Erro ao salvar.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleApplyLibrary() {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply_library_clauses', id: selected.id }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        showToast(`Biblioteca Central aplicada! Nova versão v${data.contract.version} gerada.`);
      } else {
        alert(data?.error || 'Erro ao aplicar biblioteca.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleApproveException(issueId: string, justification: string) {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve_exception', id: selected.id, issueId, justification }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        showToast('Exceção formal registrada na trilha de auditoria.');
      } else {
        alert(data?.error || 'Erro ao registrar exceção.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleLockStatus(targetStatus: 'aprovado_assinatura' | 'assinado') {
    if (!selected) return;
    setSaving(true);
    try {
      const res = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'lock_signed', id: selected.id, targetStatus }),
      });
      const data = await res.json();
      if (res.ok && data.contract) {
        replaceContract(data.contract);
        if (data.workOrder) {
          registerGeneratedWorkOrder(data.contract.id, data.workOrder);
        }
        showToast(
          targetStatus === 'assinado'
            ? `Contrato assinado e OS ${data.workOrder?.order_number || ''} gerada automaticamente!`
            : 'Contrato liberado para assinatura!'
        );
      } else {
        alert(data?.error || 'Não foi possível liberar o contrato.');
      }
    } finally {
      setSaving(false);
    }
  }

  function handleCopyPublicReport() {
    if (!selected) return;
    const base = publicOriginForTenant(tenant);
    const url = `${base}/contratos/relatorio?token=${selected.share_token}&mes=${selectedMonth}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
    showToast('Link público do Relatório Mensal copiado!');
  }

  function handleSendContractWhatsApp() {
    if (!selected) return;
    const suggested =
      extractBrazilianWhatsApp(selected.partner_contact) ||
      extractBrazilianWhatsApp(selected.partner_phone);
    const input = window.prompt(
      'Confirme o número do WhatsApp com DDD para enviar o contrato (ou deixe em branco para escolher no WhatsApp):',
      suggested ? suggested.replace(/^55/, '') : ''
    );
    if (input === null) return; // Cancelado pelo usuário
    const clean = input.replace(/\D/g, '');
    const waPhone = clean.length >= 10 ? (clean.startsWith('55') ? clean : `55${clean}`) : '';

    const defaultFormat = selected.status === 'assinado' ? 'completo' : 'resumo';
    const text = msgContract({
      contactName: selected.partner_contact,
      partnerName: selected.partner_name,
      contractNumber: selected.contract_number,
      title: selected.title,
      endClientName: selected.end_client_name,
      monthlyAmount: Number(selected.monthly_amount) || 0,
      contractToken: selected.share_token,
      companyName: tenant.company_name,
      baseUrl: publicOriginForTenant(tenant),
      format: defaultFormat,
    });
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // Métricas do ciclo selecionado
  const cycle = selected?.monthly_cycles?.[selectedMonth] || {
    month: selectedMonth,
    checks: {},
    visits: [],
  };

  const totalPoints = selected?.scope_items?.length || 0;
  const cleanedCount = (selected?.scope_items || []).filter(
    (it) => cycle.checks?.[it.tag]?.status === 'limpo_ok'
  ).length;
  const anomalyCount = (selected?.scope_items || []).filter(
    (it) => cycle.checks?.[it.tag]?.status === 'anomalia_bloqueado'
  ).length;
  const pendingCount = Math.max(0, totalPoints - cleanedCount - anomalyCount);
  const totalHoursMonth = (cycle.visits || []).reduce((acc, v) => acc + (Number(v.hours) || 0), 0);
  const progressPct = totalPoints > 0 ? Math.round(((cleanedCount + anomalyCount) / totalPoints) * 100) : 0;

  const selectedAudit = useMemo(
    () => (selected ? auditServiceContract(selected) : null),
    [selected]
  );

  // Categorias reais presentes no contrato selecionado (para filtros dinâmicos)
  const presentCategories = useMemo(() => {
    const set = new Set<AssetCategory>();
    (selected?.scope_items || []).forEach((it) => set.add(it.category));
    return Array.from(set);
  }, [selected]);

  const filteredPoints = (selected?.scope_items || []).filter((pt) => {
    const st = cycle.checks?.[pt.tag]?.status || 'pendente';
    if (filterCat === 'todos') return true;
    if (filterCat === 'anomalia') return st === 'anomalia_bloqueado';
    if (filterCat === 'pendente') return st === 'pendente';
    return pt.category === filterCat;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full mb-1">
            <Building2 className="w-3.5 h-3.5" />
            Contratos B2B & Subcontratação · Não é PMOC
          </div>
          <h1 className="text-xl font-bold text-slate-900">Contratos Corporativos</h1>
          <p className="text-xs text-slate-500">
            Gere contratos formais com cláusulas de blindagem, controle ciclos mensais de filtros CAG, turnos e documentação SST.
          </p>
        </div>

        {canEditContract && (
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
          >
            <Plus className="w-4 h-4" />
            Novo Contrato Corporativo
          </button>
        )}
      </div>

      {/* Seletor de Contrato (quando há contratos) */}
      {contracts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Nenhum contrato corporativo cadastrado ainda</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Crie contratos corporativos diretos (B2B) ou de subcontratação (B2B2B) com modelos prontos, inventário de pontos, cláusulas de blindagem e checklist SST.
          </p>
          {canEditContract && (
            <button
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Plus className="w-4 h-4" /> Criar Primeiro Contrato Corporativo
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {contracts.map((c) => {
              const st = STATUS_STYLES[c.status] || STATUS_STYLES.rascunho;
              const isSel = c.id === selected?.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedId(c.id)}
                  className={`text-left px-3.5 py-2 rounded-xl border text-xs transition flex items-center gap-2.5 ${
                    isSel
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <p className="font-semibold leading-tight">
                      {c.end_client_name && c.end_client_name !== c.partner_name
                        ? `${c.end_client_name} · ${c.partner_name}`
                        : c.partner_name || c.end_client_name}
                    </p>
                    <p className={`text-[10px] ${isSel ? 'text-slate-300' : 'text-slate-400'}`}>
                      {c.contract_number} · R$ {Number(c.monthly_amount).toLocaleString('pt-BR')}/mês
                    </p>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${st.cls}`}>
                    {st.label}
                  </span>
                </button>
              );
            })}
          </div>

          {selected && (
            <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
              {/* Cabeçalho do Contrato Selecionado */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-semibold text-slate-500">
                      {selected.contract_number}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      Escopo CAG · Não é PMOC
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Janela: <strong>{selected.execution_window}</strong>
                    </span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900 mt-1">{selected.title}</h2>
                  <p className="text-xs text-slate-500">
                    Contratante: <strong>{selected.partner_name}</strong> · Cliente Final:{' '}
                    <strong>
                      {selected.end_client_name} ({selected.end_client_city || 'Local'})
                    </strong>{' '}
                    · Valor:{' '}
                    <strong className="text-slate-900">
                      R$ {Number(selected.monthly_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/mês
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canEditContract && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('dados')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold hover:bg-amber-100"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar Contrato
                    </button>
                  )}
                  {canEditContract && (
                    <button
                      type="button"
                      onClick={() => {
                        const hasExistingOs = (workOrdersByContract[selected.id] || []).length > 0;
                        setForceNewCycleOs(hasExistingOs);
                        setCloseVisitDate(selected.start_date || '');
                        setCloseOsModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 shadow-xs"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {(workOrdersByContract[selected.id] || []).length > 0
                        ? 'Gerar Nova OS de Visita'
                        : selected.status === 'ativo' || selected.status === 'assinado'
                        ? 'Gerar OS do Contrato'
                        : 'Fechar Contrato & Gerar OS'}
                    </button>
                  )}
                  <a
                    href={`/contratos/documento?id=${selected.id}&format=resumo`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#133563]"
                    title="Versão executiva amigável de 2 páginas para envio ao cliente"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Proposta Resumida (2 págs)
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                  <a
                    href={`/contratos/documento?id=${selected.id}&format=completo`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                    title="Instrumento jurídico completo com todas as cláusulas e Anexo I"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Contrato Completo
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                  <button
                    type="button"
                    onClick={handleSendContractWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    title="Enviar link do contrato por WhatsApp"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Enviar WhatsApp
                  </button>
                  <a
                    href={`/contratos/relatorio?id=${selected.id}&mes=${selectedMonth}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Relatório Mensal (PDF)
                  </a>
                  <button
                    onClick={handleCopyPublicReport}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50"
                  >
                    {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Copiado!' : 'Link Relatório'}
                  </button>
                </div>
              </div>

              {/* Faixa de Ordens de Serviço Geradas a partir deste Contrato */}
              {(workOrdersByContract[selected.id] || []).length > 0 && (
                <div className="px-4 sm:px-5 py-2.5 bg-emerald-50/70 border-b border-emerald-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-emerald-950 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      Ordens de Serviço deste Contrato:
                    </span>
                    {(workOrdersByContract[selected.id] || []).slice(0, 4).map((wo) => {
                      const tenantBase = publicOriginForTenant(tenant);
                      const clientOsUrl = wo.share_token
                        ? clientWorkOrderUrl(wo.share_token, wo.order_number, tenantBase)
                        : '';
                      const rawPhone =
                        extractBrazilianWhatsApp(selected.partner_contact) ||
                        extractBrazilianWhatsApp(selected.partner_phone) ||
                        '';
                      const brandName = tenant?.company_name || 'W.A. Climatização';
                      const waMsg = `Olá! Aqui é da *${brandName}*.\n\nSegue a Ordem de Serviço *${wo.order_number}* referente ao contrato *${selected.contract_number}* (${selected.partner_name}) para conferência do escopo programado e liberação de acesso:\n\n${clientOsUrl}`;
                      const clientWaHref = clientOsUrl
                        ? rawPhone
                          ? `https://wa.me/${rawPhone}?text=${encodeURIComponent(waMsg)}`
                          : `https://wa.me/?text=${encodeURIComponent(waMsg)}`
                        : null;

                      return (
                        <div
                          key={wo.id}
                          className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 shadow-2xs"
                        >
                          <strong className="font-mono text-slate-900">{wo.order_number}</strong>
                          <span className="text-[10px] uppercase font-bold text-emerald-800">
                            ({wo.status})
                          </span>
                          {wo.share_token && (
                            <a
                              href={`/ordem-servico?token=${wo.share_token}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded-md bg-[#0B2545] text-white text-[11px] font-bold hover:bg-[#133563]"
                              title="Abrir documento formal da Ordem de Serviço para o Cliente (PDF)"
                            >
                              📄 OS do Cliente (PDF)
                            </a>
                          )}
                          {clientWaHref && (
                            <a
                              href={clientWaHref}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700"
                              title="Enviar Ordem de Serviço para o Cliente no WhatsApp antes da execução"
                            >
                              📲 Enviar OS p/ Cliente
                            </a>
                          )}
                          {wo.share_token && (
                            <a
                              href={`/campo?token=${wo.share_token}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-900 text-[11px] font-bold hover:bg-sky-100"
                              title="Link de execução em campo exclusivo para o Técnico"
                            >
                              🔧 Link Técnico
                            </a>
                          )}
                          <Link
                            href={`/ordens-servico?os=${encodeURIComponent(wo.order_number)}`}
                            className="text-[11px] font-bold text-slate-700 hover:underline"
                          >
                            Painel OS
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                  <Link
                    href="/agenda"
                    className="text-xs font-bold text-emerald-900 hover:underline"
                  >
                    Ver na Agenda &amp; Escala →
                  </Link>
                </div>
              )}

              {/* Abas (todas visíveis sem scroll escondido) */}
              <div className="px-4 sm:px-5 py-1.5 border-b border-slate-100 flex flex-wrap items-center gap-1 bg-slate-50/70">
                {[
                  {
                    id: 'auditoria',
                    label: `Auditoria (${selectedAudit?.unresolvedCriticals ? `${selectedAudit.unresolvedCriticals} Crít.` : `Score ${selectedAudit?.score ?? 100}`})`,
                    icon: ShieldAlert,
                  },
                  { id: 'dados', label: `Dados & Cláusulas (${(selected.clauses || []).filter((c) => c.enabled !== false).length})`, icon: FileText },
                  { id: 'escopo', label: `Escopo / Pontos (${totalPoints})`, icon: Wrench },
                  { id: 'mensal', label: `Execução Mensal (${cleanedCount + anomalyCount}/${totalPoints})`, icon: ClipboardCheck },
                  { id: 'sst', label: 'SST & Portaria', icon: ShieldCheck },
                  { id: 'historico', label: `Versões (v${selected.version || 1})`, icon: History },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id as any)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                        active
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* CONTEÚDO ABA 0: AUDITORIA & VALIDAÇÃO CONTRATUAL */}
              {activeTab === 'auditoria' && (
                <ContractAuditTab
                  contract={selected}
                  canEdit={canEditContract}
                  saving={saving}
                  onApplyLibrary={handleApplyLibrary}
                  onApproveException={handleApproveException}
                  onLockStatus={handleLockStatus}
                />
              )}

              {/* CONTEÚDO ABA 1: ACOMPANHAMENTO MENSAL */}
              {activeTab === 'mensal' && (
                <div className="p-4 sm:p-5 space-y-5">
                  {/* Barra de ciclo + KPIs */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      <label className="text-[10px] font-semibold uppercase text-slate-500 block">Ciclo / Mês</label>
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="mt-1 w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-semibold text-slate-800"
                      />
                    </div>
                    <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3">
                      <p className="text-[10px] font-semibold uppercase text-emerald-700">Limpos & Testados</p>
                      <p className="text-xl font-bold text-emerald-800 mt-0.5">
                        {cleanedCount} <span className="text-xs font-normal">/ {totalPoints}</span>
                      </p>
                    </div>
                    <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl p-3">
                      <p className="text-[10px] font-semibold uppercase text-amber-700">Anomalias (Não Abertos)</p>
                      <p className="text-xl font-bold text-amber-800 mt-0.5">{anomalyCount}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      <p className="text-[10px] font-semibold uppercase text-slate-500">Pendentes</p>
                      <p className="text-xl font-bold text-slate-800 mt-0.5">{pendingCount}</p>
                    </div>
                    <div
                      className={`rounded-xl p-3 border ${
                        totalHoursMonth > selected.monthly_hours_cap
                          ? 'bg-rose-50 border-rose-200'
                          : 'bg-sky-50/60 border-sky-200/70'
                      }`}
                    >
                      <p className="text-[10px] font-semibold uppercase text-slate-600">Horas no Mês (Teto)</p>
                      <p className="text-xl font-bold text-slate-900 mt-0.5">
                        {totalHoursMonth}h{' '}
                        <span className="text-xs font-normal text-slate-500">/ {selected.monthly_hours_cap}h</span>
                      </p>
                    </div>
                  </div>

                  {/* Progresso */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-slate-600">
                      <span>Avanço do ciclo {selectedMonth}</span>
                      <span>{progressPct}% concluído</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    {/* Coluna Esquerda (2/3): Checklist dos 51 pontos */}
                    <div className="lg:col-span-2 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'todos', label: `Todos (${totalPoints})` },
                          ...presentCategories.map((cat) => ({
                            id: cat,
                            label: ASSET_CATEGORY_LABELS[cat] || cat,
                          })),
                          { id: 'pendente', label: `Pendentes (${pendingCount})` },
                          { id: 'anomalia', label: `Anomalias (${anomalyCount})` },
                        ].map((f) => (
                          <button
                            key={f.id}
                            onClick={() => setFilterCat(f.id)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition ${
                              filterCat === f.id
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
                        {filteredPoints.map((pt) => {
                          const rec = cycle.checks?.[pt.tag];
                          const st: FilterCheckStatus = rec?.status || 'pendente';
                          const isEditingAnomaly = anomalyTag === pt.tag;

                          return (
                            <div key={pt.tag} className="p-3 hover:bg-slate-50/70 space-y-2">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                                      {pt.tag}
                                    </span>
                                    <span className="text-xs font-semibold text-slate-800">
                                      {ASSET_CATEGORY_LABELS[pt.category] || pt.category}
                                    </span>
                                    {pt.access_type === 'altura_nr35' && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                        NR-35
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                    {pt.location}
                                    {rec?.technician_name ? ` · por ${rec.technician_name}` : ''}
                                  </p>
                                  {rec?.notes && (
                                    <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1 mt-1">
                                      Obs.: {rec.notes}
                                    </p>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    disabled={saving}
                                    onClick={() => handleCheckFilter(pt.tag, 'limpo_ok')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition inline-flex items-center gap-1 ${
                                      st === 'limpo_ok'
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Limpo OK
                                  </button>
                                  <button
                                    disabled={saving}
                                    onClick={() => {
                                      setAnomalyTag(isEditingAnomaly ? null : pt.tag);
                                      setAnomalyNote(
                                        rec?.notes ||
                                          'Registro passando água / travado — não aberto por risco (Cláusula 3).'
                                      );
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition inline-flex items-center gap-1 ${
                                      st === 'anomalia_bloqueado'
                                        ? 'bg-amber-500 text-white border-amber-500'
                                        : 'bg-white text-slate-600 border-slate-200 hover:border-amber-400'
                                    }`}
                                  >
                                    <AlertTriangle className="w-3.5 h-3.5" /> Anomalia
                                  </button>
                                  {st !== 'pendente' && (
                                    <button
                                      disabled={saving}
                                      onClick={() => handleCheckFilter(pt.tag, 'pendente', '')}
                                      className="px-2 py-1 rounded-lg text-[11px] text-slate-400 hover:text-slate-700"
                                      title="Voltar para pendente"
                                    >
                                      ↺
                                    </button>
                                  )}
                                </div>
                              </div>

                              {isEditingAnomaly && (
                                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                  <input
                                    value={anomalyNote}
                                    onChange={(e) => setAnomalyNote(e.target.value)}
                                    placeholder="Descreva a anomalia (ex.: registro não veda, flange corroída)..."
                                    className="flex-1 text-xs border border-amber-300 rounded-lg px-2.5 py-1.5 bg-amber-50/40"
                                  />
                                  <button
                                    disabled={saving}
                                    onClick={() =>
                                      handleCheckFilter(pt.tag, 'anomalia_bloqueado', anomalyNote)
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                                  >
                                    Registrar Anomalia
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Coluna Direita (1/3): Controle de Visitas / Turnos */}
                    <div className="space-y-4">
                      <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-700" />
                          <h3 className="text-xs font-bold text-slate-900">Registrar Turno / Visita</h3>
                        </div>
                        <form onSubmit={handleAddVisit} className="space-y-2.5 text-xs">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-semibold text-slate-500">Data</label>
                              <input
                                type="date"
                                required
                                value={visitForm.date}
                                onChange={(e) => setVisitForm({ ...visitForm, date: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-slate-500">Total Horas</label>
                              <input
                                type="number"
                                step="0.5"
                                required
                                value={visitForm.hours}
                                onChange={(e) => setVisitForm({ ...visitForm, hours: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5"
                              />
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] font-semibold text-slate-500">Entrada</label>
                              <input
                                type="time"
                                value={visitForm.start_time}
                                onChange={(e) => setVisitForm({ ...visitForm, start_time: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-slate-500">Saída</label>
                              <input
                                type="time"
                                value={visitForm.end_time}
                                onChange={(e) => setVisitForm({ ...visitForm, end_time: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-slate-500">Técnico(s)</label>
                            <input
                              value={visitForm.technicians}
                              onChange={(e) => setVisitForm({ ...visitForm, technicians: e.target.value })}
                              placeholder="Ex.: Nome do responsável"
                              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-slate-500">Observação</label>
                            <input
                              value={visitForm.notes}
                              onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })}
                              placeholder="Ex.: Sábado — Bloco A + 4 Bombas"
                              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={saving}
                            className="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
                          >
                            + Lançar Turno no Mês
                          </button>
                        </form>
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                        <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          Turnos Realizados ({cycle.visits?.length || 0})
                        </h3>
                        {(cycle.visits || []).length === 0 ? (
                          <p className="text-[11px] text-slate-400">Nenhum turno lançado neste mês.</p>
                        ) : (
                          <div className="space-y-2">
                            {(cycle.visits || []).map((v) => (
                              <div key={v.id} className="text-[11px] bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                                <div className="flex justify-between font-semibold text-slate-800">
                                  <span>
                                    {v.date.split('-').reverse().join('/')} ({v.start_time}–{v.end_time})
                                  </span>
                                  <span>{v.hours}h</span>
                                </div>
                                <p className="text-slate-500 mt-0.5">{v.technicians}</p>
                                {v.notes && <p className="text-slate-600 mt-0.5">{v.notes}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CONTEÚDO ABA 2: ESCOPO & PONTOS (51 FILTROS) */}
              {activeTab === 'escopo' && (
                <ScopeEditorTab
                  key={`scope-${selected.id}`}
                  contract={selected}
                  canEdit={canEditContract}
                  saving={saving}
                  onSave={(scope_items) => handleSaveUpdates({ scope_items }, 'Escopo de pontos atualizado!')}
                />
              )}

              {/* CONTEÚDO ABA 3: SST & DOCUMENTAÇÃO */}
              {activeTab === 'sst' && (
                <SstDocsTab
                  key={`sst-${selected.id}`}
                  contract={selected}
                  canEdit={canEditContract}
                  saving={saving}
                  onSave={(sst_docs) => handleSaveUpdates({ sst_docs }, 'Checklist SST salvo!')}
                />
              )}

              {/* CONTEÚDO ABA 4: DADOS & CLÁUSULAS (100% EDITÁVEL NA PLATAFORMA) */}
              {activeTab === 'dados' && (
                <ContractDetailsTab
                  key={`${selected.id}-v${selected.version || 1}`}
                  contract={selected}
                  canEdit={canEditContract}
                  saving={saving}
                  onSave={(updates, bump) =>
                    handleSaveUpdates(
                      updates,
                      bump ? `Nova versão v${(selected.version || 1) + 1} salva!` : 'Dados e cláusulas salvos!',
                      { bumpVersion: bump }
                    )
                  }
                />
              )}

              {/* CONTEÚDO ABA 5: HISTÓRICO DE VERSÕES & AUDITORIA */}
              {activeTab === 'historico' && <ContractHistoryTab contract={selected} />}
            </div>
          )}
        </>
      )}

      {/* MODAL FECHAR CONTRATO & GERAR ORDEM DE SERVIÇO */}
      {closeOsModalOpen && selected && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCloseAndGenerateOs}
            className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {forceNewCycleOs
                    ? 'Gerar Nova Ordem de Serviço do Contrato'
                    : 'Fechar Contrato & Gerar Ordem de Serviço'}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {selected.contract_number} · {selected.partner_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCloseOsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-950 space-y-1">
              <p className="font-semibold">
                {forceNewCycleOs
                  ? 'Será criada uma nova OS preventiva vinculada a este contrato com todo o checklist de equipamentos.'
                  : 'O contrato passará para ATIVO e será criada automaticamente a Ordem de Serviço na Agenda e no Campo.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Data da Visita (opcional)
                </label>
                <input
                  type="date"
                  value={closeVisitDate}
                  onChange={(e) => setCloseVisitDate(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                />
                <span className="text-[10px] text-slate-400">
                  Se deixar em branco, entra em &quot;Aguardando data&quot; na Agenda.
                </span>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Período</label>
                <select
                  value={closeVisitPeriod}
                  onChange={(e) => setCloseVisitPeriod(e.target.value as any)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                >
                  <option value="manha">Manhã (08:30)</option>
                  <option value="tarde">Tarde (13:30)</option>
                  <option value="noite">Noite / Pós-18h (18:30)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCloseOsModalOpen(false)}
                className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {forceNewCycleOs ? 'Gerar Ordem de Serviço' : 'Confirmar Fechamento & Gerar OS'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL NOVO CONTRATO (UNIVERSAL: 4 TEMPLATES + DIRETO B2B / SUBCONTRATAÇÃO) */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Novo Contrato Corporativo (Não é PMOC)</h2>
                <p className="text-[11px] text-slate-500">
                  Escolha um modelo pronto ou comece em branco — 100% editável depois.
                </p>
              </div>
              <button onClick={() => setShowCreate(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateContract} className="p-5 space-y-4 text-xs">
              {/* 4 Modelos Clicáveis */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Modelo de Contrato</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(Object.keys(TEMPLATE_META) as ContractTemplateId[]).map((tplKey) => {
                    const m = TEMPLATE_META[tplKey];
                    const active = newForm.template_id === tplKey;
                    return (
                      <button
                        type="button"
                        key={tplKey}
                        onClick={() => selectTemplate(tplKey)}
                        className={`text-left p-3 rounded-xl border transition ${
                          active
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[11px]">{m.name}</span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
                              active ? 'bg-white/15 text-white' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {m.badge}
                          </span>
                        </div>
                        <p className={`text-[10px] mt-1 leading-snug ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                          {m.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Modalidade e Periodicidade */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relação Comercial</label>
                  <select
                    value={newForm.relationship_mode}
                    onChange={(e) =>
                      setNewForm({ ...newForm, relationship_mode: e.target.value as ContractRelationship })
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
                  >
                    <option value="direto_b2b">Contrato Direto (B2B — Cliente Final)</option>
                    <option value="subcontratacao_b2b2b">Subcontratação (B2B2B — Parceira → Cliente Final)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Periodicidade</label>
                  <select
                    value={newForm.frequency}
                    onChange={(e) =>
                      setNewForm({ ...newForm, frequency: e.target.value as ContractFrequency })
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
                  >
                    {Object.entries(FREQUENCY_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Título do Contrato *</label>
                <input
                  required
                  value={newForm.title}
                  onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {newForm.relationship_mode === 'subcontratacao_b2b2b'
                      ? 'Empresa Contratante (Parceira) *'
                      : 'Empresa Cliente (Contratante) *'}
                  </label>
                  <input
                    required
                    value={newForm.partner_name}
                    onChange={(e) => setNewForm({ ...newForm, partner_name: e.target.value })}
                    placeholder={
                      newForm.relationship_mode === 'subcontratacao_b2b2b'
                        ? 'Nome da empresa parceira'
                        : 'Nome do cliente corporativo'
                    }
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">CNPJ da Contratante</label>
                  <input
                    value={newForm.partner_cnpj}
                    onChange={(e) => setNewForm({ ...newForm, partner_cnpj: e.target.value })}
                    placeholder="00.000.000/0001-00"
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>

                {newForm.relationship_mode === 'subcontratacao_b2b2b' && (
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Cliente Final (Local) *</label>
                    <input
                      required
                      value={newForm.end_client_name}
                      onChange={(e) => setNewForm({ ...newForm, end_client_name: e.target.value })}
                      placeholder="Ex.: PUC"
                      className="w-full border border-slate-200 rounded-lg px-3 py-2"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cidade / Unidade</label>
                  <input
                    value={newForm.end_client_city}
                    onChange={(e) => setNewForm({ ...newForm, end_client_city: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Valor por Ciclo (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newForm.monthly_amount}
                    onChange={(e) => setNewForm({ ...newForm, monthly_amount: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Prazo de Pagamento</label>
                  <input
                    value={newForm.payment_terms}
                    onChange={(e) => setNewForm({ ...newForm, payment_terms: e.target.value })}
                    className="w-full border border-slate-200 rounded-lg px-3 py-2"
                  />
                </div>
              </div>

              {/* Gerador de Escopo Inicial conforme o Template */}
              {newForm.template_id === 'cag_filtros' && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="font-semibold text-slate-800 mb-2">Quantitativo Inicial de Filtros CAG</p>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Filtros Y (Ramais)</label>
                      <input
                        type="number"
                        value={newForm.qtd_filtro_y}
                        onChange={(e) => setNewForm({ ...newForm, qtd_filtro_y: e.target.value })}
                        className="w-full border border-slate-200 rounded-lg px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Bombas (Flangeado)</label>
                      <input
                        type="number"
                        value={newForm.qtd_bombas}
                        onChange={(e) => setNewForm({ ...newForm, qtd_bombas: e.target.value })}
                        className="w-full border border-slate-200 rounded-lg px-3 py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-500 mb-1">Chillers</label>
                      <input
                        type="number"
                        value={newForm.qtd_chillers}
                        onChange={(e) => setNewForm({ ...newForm, qtd_chillers: e.target.value })}
                        className="w-full border border-slate-200 rounded-lg px-3 py-1.5"
                      />
                    </div>
                  </div>
                </div>
              )}

              {(newForm.template_id === 'preventiva_corporativa' || newForm.template_id === 'plantao_sla') && (
                <div className="pt-2 border-t border-slate-100">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Quantidade inicial de pontos/equipamentos a gerar
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="200"
                    value={newForm.qtd_geral}
                    onChange={(e) => setNewForm({ ...newForm, qtd_geral: e.target.value })}
                    className="w-32 border border-slate-200 rounded-lg px-3 py-1.5"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Criar Contrato Corporativo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- SUB-ABAS ---------------- */

function ScopeEditorTab({
  contract,
  canEdit,
  saving,
  onSave,
}: {
  contract: ServiceContract;
  canEdit: boolean;
  saving: boolean;
  onSave: (items: ServiceContract['scope_items']) => void;
}) {
  const [items, setItems] = useState(contract.scope_items || []);
  const [batchPrefix, setBatchPrefix] = useState('EQ');
  const [batchQty, setBatchQty] = useState('5');
  const [batchCat, setBatchCat] = useState<AssetCategory>('fancoil_uta');
  const [batchLoc, setBatchLoc] = useState('A mapear na visita técnica');

  function handleAddBatch() {
    const qty = Math.max(1, Math.min(100, Number(batchQty) || 1));
    const prefix = batchPrefix.trim().toUpperCase() || 'PT';
    const existingCount = items.filter((i) => i.tag.startsWith(`${prefix}-`)).length;
    const generated = Array.from({ length: qty }, (_, i) => ({
      tag: `${prefix}-${String(existingCount + i + 1).padStart(2, '0')}`,
      category: batchCat,
      label: ASSET_CATEGORY_LABELS[batchCat],
      location: batchLoc || 'A mapear na visita técnica',
      access_type: 'piso' as AccessType,
    }));
    setItems([...items, ...generated]);
  }

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Adicione pontos individualmente ou em lote (ex.: 10 Fancoils, 39 Filtros Y, 6 VRF). Pontos marcados como <strong>Altura &gt; 2m (NR-35)</strong> recebem alerta no campo.
        </p>
        {canEdit && (
          <button
            disabled={saving}
            onClick={() => onSave(items)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
          >
            <Save className="w-3.5 h-3.5" /> Salvar Mapeamento ({items.length})
          </button>
        )}
      </div>

      {canEdit && (
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 flex flex-wrap items-end gap-2 text-xs">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500">Prefixo</label>
            <input
              value={batchPrefix}
              onChange={(e) => setBatchPrefix(e.target.value)}
              className="w-16 bg-white border border-slate-200 rounded-md px-2 py-1 font-mono uppercase"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500">Qtd.</label>
            <input
              type="number"
              min="1"
              max="100"
              value={batchQty}
              onChange={(e) => setBatchQty(e.target.value)}
              className="w-16 bg-white border border-slate-200 rounded-md px-2 py-1"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500">Categoria</label>
            <select
              value={batchCat}
              onChange={(e) => setBatchCat(e.target.value as AssetCategory)}
              className="bg-white border border-slate-200 rounded-md px-2 py-1"
            >
              {Object.entries(ASSET_CATEGORY_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[10px] font-semibold text-slate-500">Local Padrão</label>
            <input
              value={batchLoc}
              onChange={(e) => setBatchLoc(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-md px-2 py-1"
            />
          </div>
          <button
            type="button"
            onClick={handleAddBatch}
            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Gerar em Lote
          </button>
        </div>
      )}

      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[540px] overflow-y-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase sticky top-0">
            <tr>
              <th className="px-3 py-2">Tag</th>
              <th className="px-3 py-2">Categoria</th>
              <th className="px-3 py-2">Local / Prédio / Bloco</th>
              <th className="px-3 py-2">Acesso</th>
              {canEdit && <th className="px-2 py-2 w-10"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((pt, idx) => (
              <tr key={`${pt.tag}-${idx}`}>
                <td className="px-3 py-2">
                  <input
                    disabled={!canEdit}
                    value={pt.tag}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], tag: e.target.value };
                      setItems(next);
                    }}
                    className="w-20 font-mono font-bold text-slate-900 border border-slate-200 rounded px-1.5 py-0.5 text-xs"
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    disabled={!canEdit}
                    value={pt.category}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], category: e.target.value as AssetCategory };
                      setItems(next);
                    }}
                    className="border border-slate-200 rounded-md px-2 py-1 text-xs bg-white"
                  >
                    {Object.entries(ASSET_CATEGORY_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    disabled={!canEdit}
                    value={pt.location}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], location: e.target.value };
                      setItems(next);
                    }}
                    className="w-full border border-slate-200 rounded-md px-2 py-1 text-xs"
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    disabled={!canEdit}
                    value={pt.access_type}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...next[idx], access_type: e.target.value as AccessType };
                      setItems(next);
                    }}
                    className="border border-slate-200 rounded-md px-2 py-1 text-xs bg-white"
                  >
                    {Object.entries(ACCESS_LABEL).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </td>
                {canEdit && (
                  <td className="px-2 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setItems(items.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Remover ponto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SstDocsTab({
  contract,
  canEdit,
  saving,
  onSave,
}: {
  contract: ServiceContract;
  canEdit: boolean;
  saving: boolean;
  onSave: (docs: SstDocument[]) => void;
}) {
  const [docs, setDocs] = useState<SstDocument[]>(contract.sst_docs || []);
  const groups: Array<'Empresa' | 'Técnico 1' | 'Técnico 2'> = ['Empresa', 'Técnico 1', 'Técnico 2'];

  return (
    <div className="p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Controle de documentação SST exigida pela PUC para liberar acesso na portaria (recomendado manter <strong>2 técnicos liberados</strong> para cobertura em férias, faltas ou altura NR-35).
        </p>
        {canEdit && (
          <button
            disabled={saving}
            onClick={() => onSave(docs)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0"
          >
            <Save className="w-3.5 h-3.5" /> Salvar SST
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {groups.map((grp) => (
          <div key={grp} className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-slate-50/40">
            <h3 className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-2">{grp}</h3>
            {docs
              .map((d, idx) => ({ d, idx }))
              .filter(({ d }) => d.owner_group === grp)
              .map(({ d, idx }) => (
                <div key={d.id} className="bg-white border border-slate-200/80 rounded-lg p-2.5 space-y-1.5 text-xs">
                  <p className="font-semibold text-slate-800">{d.doc_name}</p>
                  <div className="flex items-center gap-2">
                    <select
                      disabled={!canEdit}
                      value={d.status}
                      onChange={(e) => {
                        const next = [...docs];
                        next[idx] = { ...next[idx], status: e.target.value as SstDocument['status'] };
                        setDocs(next);
                      }}
                      className={`text-[11px] font-semibold border rounded px-2 py-1 ${
                        d.status === 'ok'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : d.status === 'vencido'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      <option value="ok">Em dia</option>
                      <option value="pendente">Pendente</option>
                      <option value="vencendo">Vencendo</option>
                      <option value="vencido">Vencido</option>
                    </select>
                    <input
                      type="date"
                      disabled={!canEdit}
                      value={d.expires_at || ''}
                      onChange={(e) => {
                        const next = [...docs];
                        next[idx] = { ...next[idx], expires_at: e.target.value };
                        setDocs(next);
                      }}
                      className="flex-1 text-[11px] border border-slate-200 rounded px-2 py-1"
                    />
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ContractDetailsTab({
  contract,
  canEdit,
  saving,
  onSave,
}: {
  contract: ServiceContract;
  canEdit: boolean;
  saving: boolean;
  onSave: (updates: Partial<ServiceContract>, bumpVersion?: boolean) => void;
}) {
  const [form, setForm] = useState({
    title: contract.title,
    status: contract.status,
    frequency: contract.frequency || 'mensal',
    start_date: contract.start_date || '',
    partner_name: contract.partner_name,
    partner_cnpj: contract.partner_cnpj || '',
    partner_contact: contract.partner_contact || '',
    partner_phone: contract.partner_phone || '',
    partner_email: contract.partner_email || '',
    partner_address: contract.partner_address || '',
    end_client_name: contract.end_client_name,
    end_client_unit: contract.end_client_unit || '',
    end_client_address: contract.end_client_address || '',
    end_client_city: contract.end_client_city || '',
    monthly_amount: String(contract.monthly_amount),
    payment_terms: contract.payment_terms,
    late_fee_pct: String(contract.late_fee_pct ?? 2),
    monthly_interest_pct: String(contract.monthly_interest_pct ?? 1),
    suspension_days: String(contract.suspension_days ?? 10),
    acceptance_days: String(contract.acceptance_days ?? 5),
    forum_city: contract.forum_city || `${contract.end_client_city || 'Campinas'}/SP`,
    execution_window: contract.execution_window,
    monthly_hours_cap: String(contract.monthly_hours_cap),
    duration_months: String(contract.duration_months),
    notes: contract.notes || '',
    clauses: contract.clauses || [],
  });

  const buildPayload = (): Partial<ServiceContract> => ({
    ...form,
    start_date: form.start_date ? form.start_date : null,
    monthly_amount: Number(form.monthly_amount) || 0,
    late_fee_pct: Number(form.late_fee_pct) || 2,
    monthly_interest_pct: Number(form.monthly_interest_pct) || 1,
    suspension_days: Number(form.suspension_days) || 10,
    acceptance_days: Number(form.acceptance_days) || 5,
    monthly_hours_cap: Number(form.monthly_hours_cap) || 32,
    duration_months: Number(form.duration_months) || 12,
  });

  return (
    <div className="p-4 sm:p-5 space-y-5 text-xs">
      {!canEdit && (contract.is_locked || contract.status === 'assinado') && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-emerald-900">
          <Lock className="w-4 h-4 shrink-0" />
          <span>Contrato assinado e travado (v{contract.version || 1}). Edição bloqueada para preservar o documento original.</span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">Título</label>
          <input
            disabled={!canEdit}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Status</label>
          <select
            disabled={!canEdit}
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as ServiceContract['status'] })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
          >
            <option value="rascunho">Rascunho</option>
            <option value="em_revisao">Em Revisão</option>
            <option value="aprovado_assinatura">Liberado p/ Assinatura</option>
            <option value="assinado">Assinado &amp; Fechado (Gera OS)</option>
            <option value="ativo">Ativo / Em Execução (Gera OS)</option>
            <option value="pausado">Pausado</option>
            <option value="encerrado">Encerrado</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Periodicidade</label>
          <select
            disabled={!canEdit}
            value={form.frequency}
            onChange={(e) => setForm({ ...form, frequency: e.target.value as ContractFrequency })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 bg-white"
          >
            {Object.entries(FREQUENCY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Data de Início / 1ª Visita</label>
          <input
            type="date"
            disabled={!canEdit}
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Janela de Execução</label>
          <input
            disabled={!canEdit}
            value={form.execution_window}
            onChange={(e) => setForm({ ...form, execution_window: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Contratante (Parceira / Cliente)</label>
          <input
            disabled={!canEdit}
            value={form.partner_name}
            onChange={(e) => setForm({ ...form, partner_name: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">CNPJ Contratante</label>
          <input
            disabled={!canEdit}
            value={form.partner_cnpj}
            onChange={(e) => setForm({ ...form, partner_cnpj: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Contato / Telefone</label>
          <input
            disabled={!canEdit}
            value={form.partner_phone}
            onChange={(e) => setForm({ ...form, partner_phone: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Cliente Final / Local</label>
          <input
            disabled={!canEdit}
            value={form.end_client_name}
            onChange={(e) => setForm({ ...form, end_client_name: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Endereço do Local de Execução</label>
          <input
            disabled={!canEdit}
            value={form.end_client_address}
            onChange={(e) => setForm({ ...form, end_client_address: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Valor Mensal / Ciclo (R$)</label>
          <input
            type="number"
            step="0.01"
            disabled={!canEdit}
            value={form.monthly_amount}
            onChange={(e) => setForm({ ...form, monthly_amount: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2 font-bold"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block font-semibold text-slate-700 mb-1">Prazo de Pagamento & Vencimento</label>
          <input
            disabled={!canEdit}
            value={form.payment_terms}
            onChange={(e) => setForm({ ...form, payment_terms: e.target.value })}
            placeholder="Ex.: Até 30 dias após emissão da NF, vencimento todo dia 10"
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Foro de Eleição</label>
          <input
            disabled={!canEdit}
            value={form.forum_city}
            onChange={(e) => setForm({ ...form, forum_city: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 mb-1">Multa Atraso (%) / Juros (% a.m.)</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              step="0.5"
              disabled={!canEdit}
              value={form.late_fee_pct}
              onChange={(e) => setForm({ ...form, late_fee_pct: e.target.value })}
              className="border border-slate-200 rounded-lg px-2.5 py-2"
            />
            <input
              type="number"
              step="0.5"
              disabled={!canEdit}
              value={form.monthly_interest_pct}
              onChange={(e) => setForm({ ...form, monthly_interest_pct: e.target.value })}
              className="border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Suspensão (dias) / Aceite (dias úteis)</label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              disabled={!canEdit}
              value={form.suspension_days}
              onChange={(e) => setForm({ ...form, suspension_days: e.target.value })}
              className="border border-slate-200 rounded-lg px-2.5 py-2"
            />
            <input
              type="number"
              disabled={!canEdit}
              value={form.acceptance_days}
              onChange={(e) => setForm({ ...form, acceptance_days: e.target.value })}
              className="border border-slate-200 rounded-lg px-2.5 py-2"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Teto Operacional (h/mês)</label>
          <input
            type="number"
            disabled={!canEdit}
            value={form.monthly_hours_cap}
            onChange={(e) => setForm({ ...form, monthly_hours_cap: e.target.value })}
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block font-semibold text-slate-700 mb-1">
            Observações Operacionais / Instruções para a Ordem de Serviço
          </label>
          <textarea
            rows={2}
            disabled={!canEdit}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Observações específicas para a equipe técnica, contato na portaria, datas combinadas..."
            className="w-full border border-slate-200 rounded-lg px-3 py-2"
          />
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900">Cláusulas Contratuais (Ative, desative ou edite)</h3>
          {canEdit && (
            <button
              type="button"
              onClick={() =>
                setForm({
                  ...form,
                  clauses: [
                    ...form.clauses,
                    {
                      id: `cl-${Date.now()}`,
                      title: `${form.clauses.length + 1}. Nova Cláusula`,
                      body: '',
                      enabled: true,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Cláusula
            </button>
          )}
        </div>
        {form.clauses.map((cl, idx) => {
          const isEnabled = cl.enabled !== false;
          return (
            <div
              key={cl.id}
              className={`border rounded-xl p-3 space-y-1.5 ${
                isEnabled ? 'border-slate-200 bg-slate-50/40' : 'border-slate-200 bg-slate-100/60 opacity-60'
              }`}
            >
              <div className="flex items-center gap-2 flex-wrap">
                {canEdit && (
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    onChange={(e) => {
                      const next = [...form.clauses];
                      next[idx] = { ...next[idx], enabled: e.target.checked };
                      setForm({ ...form, clauses: next });
                    }}
                    title="Ativar ou desativar cláusula no documento"
                  />
                )}
                {cl.category && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {CLAUSE_CATEGORY_LABELS[cl.category] || cl.category}
                  </span>
                )}
                <input
                  disabled={!canEdit}
                  value={cl.title}
                  onChange={(e) => {
                    const next = [...form.clauses];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setForm({ ...form, clauses: next });
                  }}
                  className="flex-1 min-w-[200px] font-bold text-slate-900 bg-white border border-slate-200 rounded-md px-2.5 py-1"
                />
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, clauses: form.clauses.filter((_, i) => i !== idx) })
                    }
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Remover cláusula"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <textarea
                disabled={!canEdit}
                rows={3}
                value={cl.body}
                onChange={(e) => {
                  const next = [...form.clauses];
                  next[idx] = { ...next[idx], body: e.target.value };
                  setForm({ ...form, clauses: next });
                }}
                className="w-full text-slate-700 bg-white border border-slate-200 rounded-md px-2.5 py-1.5"
              />
            </div>
          );
        })}
      </div>

      {canEdit && (
        <div className="flex justify-end gap-2">
          <button
            disabled={saving}
            onClick={() => onSave(buildPayload(), false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold hover:bg-slate-50"
          >
            <Save className="w-3.5 h-3.5" /> Salvar Rascunho Atual
          </button>
          <button
            disabled={saving}
            onClick={() => onSave(buildPayload(), true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800"
          >
            <History className="w-3.5 h-3.5" /> Gravar Nova Versão (v{(contract.version || 1) + 1})
          </button>
        </div>
      )}
    </div>
  );
}
