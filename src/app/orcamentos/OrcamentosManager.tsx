'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ExternalLink,
  MessageSquare,
  Loader2,
  Plus,
  Trash2,
  Calendar,
  Copy,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { waLinkToCustomer, scheduleLabel, PUBLIC_BASE_URL, publicOriginForTenant } from '@/lib/agenda';
import { useTenant } from '@/components/tenant/TenantProvider';
import {
  msgProposal,
  msgSchedulingLink,
  msgDoubt,
  msgSiteVisit,
  msgNrDocs,
  msgNrDocsSent,
  msgWaitEquipment,
  msgWaitObra,
  msgWaitApproval,
  msgPostponed,
} from '@/lib/whatsapp-messages';
import {
  InstallConfig,
  buildInstallationItems,
  sumItems,
} from '@/lib/install-configurator';
import { DEFAULT_PRICING, PricingTable } from '@/lib/pricing';
import { getSegmentConfig } from '@/lib/segments';
import { getBusinessSkill } from '@/lib/business-skills';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import { ModalShell } from '@/components/ui/ModalShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import {
  QUOTE_REJECTION_CATEGORIES,
  buildQuoteRejectionTag,
  extractQuoteRejection,
  stripQuoteRejectionTag,
} from '@/lib/quote-rejection';

type ReplyCode = '1' | '2' | '4' | 'nr' | 'nr_sent' | 'wait_equip' | 'wait_obra' | 'wait_approval' | '5';

interface LinkedWorkOrder {
  id: string;
  order_number: string;
  scheduled_for?: string | null;
  technician_id?: string | null;
  technician_name?: string | null;
  status: string;
  share_token?: string | null;
  customer_address?: string | null;
}

interface TechnicianOption {
  id: string;
  full_name: string;
  role?: string;
}

interface QuoteItem {
  id: string;
  quote_number: string;
  customer_name: string;
  customer_phone: string;
  customer_city: string;
  status: string;
  service_type: string;
  equipment_brand?: string;
  equipment_model?: string;
  equipment_btus?: string;
  quantity?: number;
  subtotal?: number;
  total: number;
  total_pix: number;
  pix_discount_pct?: number;
  share_token?: string;
  created_at: string;
  operator_name?: string;
  items?: any[];
  notes?: string;
  work_orders?: LinkedWorkOrder[] | LinkedWorkOrder | null;
}

interface RefineItem {
  description: string;
  quantity: number;
  unit_price: number;
}

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function getLinkedWO(q: QuoteItem): LinkedWorkOrder | null {
  if (!q.work_orders) return null;
  return Array.isArray(q.work_orders) ? q.work_orders[0] || null : q.work_orders;
}

function getOriginLabel(q: QuoteItem): { tag: 'site' | 'whatsapp' | 'erp'; label: string } {
  if (q.operator_name === 'WhatsApp Direto') return { tag: 'whatsapp', label: 'WhatsApp' };
  if ((q.quote_number || '').startsWith('SITE-')) return { tag: 'site', label: 'Site' };
  return { tag: 'erp', label: 'ERP' };
}

function parseClientResponse(q: QuoteItem): {
  code: ReplyCode | 'web' | null;
  label: string;
  badgeCls: string;
  isUrgentAction?: boolean;
} {
  const n = q.notes || '';
  if (n.includes('[WA:1]') || n.includes('Digitou 1'))
    return { code: '1', label: 'Aprovado', badgeCls: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
  if (n.includes('[WA:WAIT_EQUIP]'))
    return { code: 'wait_equip', label: 'Aguardando máquina', badgeCls: 'text-violet-800 bg-violet-50 border-violet-200 font-medium' };
  if (n.includes('[WA:WAIT_OBRA]'))
    return { code: 'wait_obra', label: 'Aguardando obra / elétrica', badgeCls: 'text-violet-800 bg-violet-50 border-violet-200 font-medium' };
  if (n.includes('[WA:WAIT_APPROVAL]'))
    return { code: 'wait_approval', label: 'Aguardando aprovação', badgeCls: 'text-indigo-800 bg-indigo-50 border-indigo-200 font-medium' };
  if (n.includes('[WA:NR_SENT]'))
    return { code: 'nr_sent', label: 'Docs NR enviados', badgeCls: 'text-indigo-800 bg-indigo-50 border-indigo-200 font-medium' };
  if (n.includes('[WA:NR]'))
    return { code: 'nr', label: 'Enviar Docs NR', badgeCls: 'text-amber-900 bg-amber-100 border-amber-300 font-semibold', isUrgentAction: true };
  if (n.includes('[WA:4]'))
    return { code: '4', label: 'Agendar visita técnica', badgeCls: 'text-amber-900 bg-amber-100 border-amber-300 font-semibold', isUrgentAction: true };
  if (n.includes('[WA:2]') || n.includes('[WA:3]') || n.includes('DÚVIDA'))
    return { code: '2', label: 'Em negociação / dúvida', badgeCls: 'text-amber-800 bg-amber-50 border-amber-200 font-medium', isUrgentAction: true };
  if (n.includes('[WA:5]') || n.includes('Digitou 3') || q.status === 'Recusado')
    return { code: '5', label: 'Adiado / Recusado', badgeCls: 'text-rose-800 bg-rose-50 border-rose-200' };
  if (q.status === 'Aprovado')
    return { code: 'web', label: 'Aprovado', badgeCls: 'text-emerald-800 bg-emerald-50 border-emerald-200' };
  return { code: null, label: '', badgeCls: '' };
}

function quoteStatusMeta(q: QuoteItem): { label: string; tone: StatusTone } {
  if (q.status === 'Aprovado') return { label: 'Aprovado', tone: 'success' };
  if (q.status === 'Recusado') return { label: 'Recusado', tone: 'danger' };
  if (!(Number(q.total) > 0)) return { label: 'Aguardando preço', tone: 'warning' };
  return { label: 'Proposta enviada', tone: 'info' };
}

export default function OrcamentosManager({
  initialQuotes,
  pricing = DEFAULT_PRICING,
  technicians = [],
}: {
  initialQuotes: QuoteItem[];
  pricing?: PricingTable;
  technicians?: TechnicianOption[];
}) {
  const { tenant } = useTenant();
  const [copiedLeadLink, setCopiedLeadLink] = useState(false);
  const [quotes, setQuotes] = useState<QuoteItem[]>(initialQuotes);
  const [search, setSearch] = useState('');
  const [tabFilter, setTabFilter] = useState<
    'todos' | 'sem_preco' | 'negociacao' | 'aguardando_agenda' | 'aprovados' | 'recusados'
  >('todos');

  // Modal Agendar Visita / Instalação direto da Proposta Aprovada
  const [schedulingQuote, setSchedulingQuote] = useState<QuoteItem | null>(null);
  const [schedDate, setSchedDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [schedPeriod, setSchedPeriod] = useState<'manha' | 'tarde' | 'noite'>('tarde');
  const [schedTechId, setSchedTechId] = useState('');
  const [schedAddress, setSchedAddress] = useState('');
  const [schedAccessNotes, setSchedAccessNotes] = useState('');
  const [schedSaving, setSchedSaving] = useState(false);
  const [schedError, setSchedError] = useState<string | null>(null);
  const [schedResult, setSchedResult] = useState<{
    quoteNumber: string;
    orderNumber: string;
    dateLabel: string;
    techName?: string;
    agendaUrl: string;
    campoUrl: string | null;
  } | null>(null);
  const [cityFilter, setCityFilter] = useState('todas');
  const [originFilter, setOriginFilter] = useState('todas');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | '7d' | 'month'>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Feedback global
  const [uiError, setUiError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<{
    quote: QuoteItem;
    replyCode: ReplyCode;
    orderNumber?: string;
  } | null>(null);

  // Slide-Over Drawer de Refinamento
  const [refiningQuote, setRefiningQuote] = useState<QuoteItem | null>(null);
  const [drawerTab, setDrawerTab] = useState<'itens' | 'cliente' | 'whatsapp'>('itens');
  const [refineItems, setRefineItems] = useState<RefineItem[]>([]);
  const [pixDiscountPct, setPixDiscountPct] = useState<number>(5);
  const [refineStatus, setRefineStatus] = useState<string>('Pendente');
  const [isSaving, setIsSaving] = useState(false);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedComp, setCopiedComp] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editBtus, setEditBtus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [rejectionCategory, setRejectionCategory] = useState<string>(QUOTE_REJECTION_CATEGORIES[0]);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectionPrompt, setShowRejectionPrompt] = useState(false);
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const [selectedExtra, setSelectedExtra] = useState('cleaning');
  const [showInstallConfig, setShowInstallConfig] = useState(false);
  const [installCfg, setInstallCfg] = useState<InstallConfig>({
    btuTier: '9k_12k',
    hasInfra: false,
    copperMeters: 3,
    mountType: 'parede',
    withElectrical: false,
    electricalMeters: 10,
  });

  // Modal Novo Orçamento
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadSaving, setNewLeadSaving] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    nome: '',
    telefone: '',
    cidade: 'Indaiatuba',
    servico: 'Instalação Padrão Fabricante',
    marca: '',
    btus: '12000',
    detalhes: '',
  });

  const isHvac = getSegmentConfig(tenant?.segment).showHvacKnowledgeBase;
  const skill = getBusinessSkill(tenant?.segment, tenant?.slug);

  const catalogGroups = useMemo(() => {
    if (!isHvac) {
      return [
        {
          label: `Serviços — ${skill.name}`,
          items: skill.labels.publicServiceOptions.map((opt, idx) => ({
            id: `seg_item_${idx}`,
            desc: opt,
            price: 0,
          })),
        },
      ];
    }
    return [
      {
        label: '1. Mão de Obra — Instalação Split',
        items: [
          { id: 'labor_9k_no', desc: 'Instalação Split 9.000 / 12.000 BTUs (Sem Infra)', price: pricing.labor_9k_12k_no_infra },
          { id: 'labor_18k_no', desc: 'Instalação Split 18.000 / 24.000 BTUs (Sem Infra)', price: pricing.labor_18k_24k_no_infra },
          { id: 'labor_9k_yes', desc: 'Instalação Split 9.000 / 12.000 BTUs (Com Infra Pronta)', price: pricing.labor_9k_12k_with_infra },
          { id: 'labor_18k_yes', desc: 'Instalação Split 18.000 / 24.000 BTUs (Com Infra Pronta)', price: pricing.labor_18k_24k_with_infra },
        ],
      },
      {
        label: '2. Serviços, Manutenção & Extras',
        items: [
          { id: 'cleaning', desc: 'Higienização e Limpeza Bactericida (Produto ANVISA)', price: pricing.cleaning_split },
          { id: 'diagnostic', desc: 'Visita Técnica e Diagnóstico Especializado', price: pricing.diagnostic_visit },
          { id: 'gas', desc: 'Carga e Balanceamento de Gás R410A / R32', price: pricing.gas_charge },
          { id: 'uninstall', desc: 'Desinstalação com Recolhimento de Gás', price: pricing.uninstall },
          { id: 'drain_pump', desc: 'Bomba de Remoção de Dreno', price: pricing.drain_pump },
          { id: 'high_ladder', desc: 'Adicional Trabalho em Altura (Escada Alta)', price: pricing.high_ladder },
          { id: 'trunking', desc: 'Canaleta PVC Acabamento Aparente (por metro)', price: pricing.trunking_per_meter },
          { id: 'infra', desc: 'Infraestrutura Frigorígena em Obra', price: pricing.infra_rough_in },
          { id: 'pmoc', desc: 'Contrato Mensal PMOC (por equipamento)', price: pricing.pmoc_monthly },
        ],
      },
      {
        label: '3. Tubulação Frigorígena & Suportes',
        items: [
          { id: 'pipe_9k', desc: 'Tubulação Cobre + Isolamento + Cabo PP (1/4 e 3/8 — por metro)', price: pricing.piping_9k_12k_per_meter },
          { id: 'pipe_18k', desc: 'Tubulação Cobre + Isolamento + Cabo PP (1/4 e 1/2 — por metro)', price: pricing.piping_18k_24k_per_meter },
          { id: 'sup_wall_9k', desc: 'Suporte Parede Mão Francesa + Coxins (9k/12k)', price: pricing.support_wall_9k_12k },
          { id: 'sup_wall_18k', desc: 'Suporte Parede Reforçado 60cm + Coxins (18k/24k)', price: pricing.support_wall_18k_24k },
          { id: 'sup_floor', desc: 'Base de Piso / Laje + Coxins Antivibração', price: pricing.support_floor },
        ],
      },
      {
        label: '4. Parte Elétrica Dedicada',
        items: [
          { id: 'elec_labor', desc: 'Mão de Obra Elétrica Dedicada (Ligação no Quadro)', price: pricing.electrical_labor },
          { id: 'elec_cable_9k', desc: 'Cabo Flexível 3x2,5mm (9k/12k — por metro)', price: pricing.electrical_cable_9k_12k_per_meter },
          { id: 'elec_cable_18k', desc: 'Cabo Flexível 3x4,0mm (18k/24k — por metro)', price: pricing.electrical_cable_18k_24k_per_meter },
          { id: 'elec_conduit', desc: 'Eletroduto / Conduíte 3/4" (por metro)', price: pricing.electrical_conduit_per_meter },
          { id: 'elec_breaker', desc: 'Disjuntor DIN Bipolar (16A / 20A / 25A)', price: pricing.electrical_breaker_din },
          { id: 'elec_box', desc: 'Caixa de Sobrepor p/ Disjuntor + Barramento', price: pricing.electrical_breaker_box },
          { id: 'elec_outlet', desc: 'Tomada 20A / Conjunto Caixa + Plugue', price: pricing.electrical_outlet_20a },
          { id: 'elec_kit', desc: 'Kit Terminais, Fita Isolante 3M e Abraçadeiras', price: pricing.electrical_terminals_kit },
        ],
      },
    ];
  }, [pricing, isHvac, skill]);

  const catalogExtras = useMemo(
    () => catalogGroups.flatMap((g) => g.items),
    [catalogGroups]
  );

  const uniqueCities = useMemo(
    () => Array.from(new Set(quotes.map((q) => (q.customer_city || 'Indaiatuba').trim()).filter(Boolean))).sort(),
    [quotes]
  );

  const tabCounts = useMemo(
    () => ({
      todos: quotes.length,
      sem_preco: quotes.filter((q) => q.status === 'Pendente' && !(Number(q.total) > 0)).length,
      negociacao: quotes.filter((q) => q.status === 'Pendente' && Number(q.total) > 0).length,
      aguardando_agenda: quotes.filter((q) => q.status === 'Aprovado' && !getLinkedWO(q)?.scheduled_for).length,
      aprovados: quotes.filter((q) => q.status === 'Aprovado').length,
      recusados: quotes.filter((q) => q.status === 'Recusado').length,
    }),
    [quotes]
  );

  function extractQuoteAddress(q: QuoteItem): string {
    const wo = getLinkedWO(q);
    if (wo?.customer_address) return wo.customer_address;
    if (q.notes) {
      try {
        const parsed = JSON.parse(q.notes);
        if (parsed?.endereco_instalacao) return String(parsed.endereco_instalacao);
        if (parsed?.cliente?.endereco) return String(parsed.cliente.endereco);
      } catch {}
    }
    return '';
  }

  function openScheduleFromQuote(q: QuoteItem) {
    const wo = getLinkedWO(q);
    setSchedulingQuote(q);
    setSchedError(null);
    setSchedAddress(extractQuoteAddress(q));
    setSchedTechId(wo?.technician_id || technicians[0]?.id || '');
    setSchedAccessNotes('');
    setSchedPeriod('tarde');
    if (wo?.scheduled_for) {
      setSchedDate(wo.scheduled_for.slice(0, 10));
    } else {
      setSchedDate(new Date(Date.now() + 86400000).toISOString().slice(0, 10));
    }
  }

  async function handleConfirmScheduleVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!schedulingQuote) return;
    setSchedSaving(true);
    setSchedError(null);
    try {
      const res = await fetch('/api/quotes/schedule-visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId: schedulingQuote.id,
          date: schedDate,
          period: schedPeriod,
          technicianId: schedTechId || null,
          installationAddress: schedAddress.trim() || undefined,
          accessNotes: schedAccessNotes.trim() || undefined,
          createFinancialEntry: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.workOrder) {
        throw new Error(json.error || 'Não foi possível agendar a visita.');
      }

      const wo = json.workOrder;
      const techName = technicians.find((t) => t.id === wo.technician_id)?.full_name;
      setQuotes((prev) =>
        prev.map((item) =>
          item.id === schedulingQuote.id
            ? {
                ...item,
                status: 'Aprovado',
                work_orders: [
                  {
                    id: wo.id,
                    order_number: wo.order_number,
                    scheduled_for: wo.scheduled_for,
                    technician_id: wo.technician_id,
                    technician_name: techName || null,
                    status: wo.status,
                    share_token: wo.share_token,
                    customer_address: wo.customer_address,
                  },
                ],
              }
            : item
        )
      );

      const periodTxt = schedPeriod === 'manha' ? 'Manhã' : schedPeriod === 'noite' ? 'Noite' : 'Tarde';
      const [y, m, d] = schedDate.split('-');
      setSchedResult({
        quoteNumber: schedulingQuote.quote_number,
        orderNumber: wo.order_number,
        dateLabel: `${d}/${m}/${y} (${periodTxt})`,
        techName,
        agendaUrl: json.agendaUrl || `/agenda?os=${encodeURIComponent(wo.order_number)}`,
        campoUrl: json.campoUrl || (wo.share_token ? `/campo?token=${wo.share_token}` : null),
      });
      setSchedulingQuote(null);
    } catch (err: any) {
      setSchedError(err?.message || 'Erro ao agendar visita.');
    } finally {
      setSchedSaving(false);
    }
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    return quotes.filter((q) => {
      if (tabFilter === 'sem_preco' && !(q.status === 'Pendente' && !(Number(q.total) > 0))) return false;
      if (tabFilter === 'negociacao' && !(q.status === 'Pendente' && Number(q.total) > 0)) return false;
      if (tabFilter === 'aguardando_agenda' && !(q.status === 'Aprovado' && !getLinkedWO(q)?.scheduled_for)) return false;
      if (tabFilter === 'aprovados' && q.status !== 'Aprovado') return false;
      if (tabFilter === 'recusados' && q.status !== 'Recusado') return false;

      if (cityFilter !== 'todas' && (q.customer_city || 'Indaiatuba').trim() !== cityFilter) return false;
      if (originFilter !== 'todas' && getOriginLabel(q).tag !== originFilter) return false;

      const d = (q.created_at || '').slice(0, 10);
      if (datePreset === 'today' && d !== todayStr) return false;
      if (datePreset === '7d' && d < sevenDaysAgo) return false;
      if (datePreset === 'month' && d < monthStart) return false;

      if (!term) return true;
      return (
        (q.customer_name || '').toLowerCase().includes(term) ||
        (q.quote_number || '').toLowerCase().includes(term) ||
        (q.customer_phone || '').toLowerCase().includes(term) ||
        (q.customer_city || '').toLowerCase().includes(term) ||
        (q.equipment_brand || '').toLowerCase().includes(term) ||
        (q.equipment_model || '').toLowerCase().includes(term)
      );
    });
  }, [quotes, tabFilter, cityFilter, originFilter, datePreset, search]);

  function handleOpenRefine(q: QuoteItem) {
    setRefiningQuote(q);
    setDrawerTab('itens');
    setSaveSuccessMessage(null);
    setUiError(null);
    setPixDiscountPct(q.pix_discount_pct ?? 5);
    setRefineStatus(q.status || 'Pendente');
    setEditName(q.customer_name || '');
    setEditPhone(q.customer_phone || '');
    setEditCity(q.customer_city || 'Indaiatuba');
    setEditBrand(q.equipment_brand || '');
    setEditModel(q.equipment_model || '');
    setEditBtus(q.equipment_btus || '');

    let obsText = '';
    if (q.notes) {
      const cleaned = stripQuoteRejectionTag(
        q.notes
          .replace(/\|?\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*/g, '')
          .replace(/\|?\s*❓[^|]*/g, '')
          .trim()
      );
      try {
        const parsed = JSON.parse(cleaned);
        obsText = parsed?.obs_comercial || '';
      } catch {
        if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) {
          obsText = cleaned;
        }
      }
    }
    setEditNotes(obsText);

    const existingRejection = extractQuoteRejection(q.notes);
    setRejectionCategory(existingRejection?.category || QUOTE_REJECTION_CATEGORIES[0]);
    setRejectionReason(existingRejection?.reason || '');
    setShowRejectionPrompt(false);
    setRejectionError(null);

    const rawBtu = Number(String(q.equipment_btus || '').replace(/\D/g, '')) || 0;
    const tier: '9k_12k' | '18k_24k' = rawBtu >= 18000 ? '18k_24k' : '9k_12k';
    const nextCfg: InstallConfig = {
      btuTier: tier,
      exactBtus: rawBtu || undefined,
      hasInfra: false,
      copperMeters: 3,
      mountType: 'parede',
      withElectrical: false,
      electricalMeters: 10,
    };
    setInstallCfg(nextCfg);
    setShowInstallConfig(false);

    const hasSavedPrices =
      Number(q.total) > 0 &&
      Array.isArray(q.items) &&
      q.items.length > 0 &&
      q.items.some((it: any) => Number(it.unit_price || it.preco || it.valor || it.valorFinal) > 0);

    if (hasSavedPrices) {
      setRefineItems(
        (q.items || []).map((it: any) => ({
          description: it.desc || it.description || it.nome || 'Serviço Técnico Especializado',
          quantity: Number(it.qtd || it.quantity) || 1,
          unit_price: Number(it.unit_price || it.preco || it.valor || it.valorFinal) || q.total,
        }))
      );
      return;
    }

    const svc = (q.service_type || '').toLowerCase();
    const qty = Math.max(1, Number(q.quantity) || 1);
    const equipSuffix = [
      q.equipment_brand && q.equipment_brand !== 'A definir' ? q.equipment_brand : '',
      q.equipment_btus ? `${q.equipment_btus} BTUs` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const defaultUnitForSvc = svc.includes('higien') || svc.includes('limp')
      ? pricing.cleaning_split
      : svc.includes('infra') || svc.includes('obra')
      ? pricing.infra_rough_in
      : svc.includes('pmoc')
      ? pricing.pmoc_monthly
      : svc.includes('instal') || svc.includes('desinst')
      ? pricing.labor_9k_12k_no_infra
      : pricing.diagnostic_visit;

    if (Array.isArray(q.items) && q.items.length > 1) {
      setRefineItems(
        q.items.map((it: any) => ({
          description: [
            it.desc || it.nome || 'Atendimento Técnico',
            it.tipo && it.tipo !== 'hiwall' ? `(${String(it.tipo).toUpperCase()})` : '',
          ]
            .filter(Boolean)
            .join(' '),
          quantity: Math.max(1, Number(it.qtd || it.quantity) || 1),
          unit_price: defaultUnitForSvc,
        }))
      );
      return;
    }

    if (svc.includes('instal') || svc.includes('desinst')) {
      setShowInstallConfig(true);
      const base = buildInstallationItems(nextCfg, pricing).map((it) => ({
        ...it,
        quantity: it.quantity * qty,
      }));
      setRefineItems(base);
    } else if (svc.includes('higien') || svc.includes('limp')) {
      setRefineItems([
        {
          description: `Higienização e Limpeza Bactericida (Produto ANVISA)${equipSuffix ? ` — ${equipSuffix}` : ''}`,
          quantity: qty,
          unit_price: pricing.cleaning_split,
        },
      ]);
    } else if (svc.includes('infra') || svc.includes('obra')) {
      setRefineItems([
        {
          description: `Infraestrutura Frigorígena em Obra${equipSuffix ? ` — ${equipSuffix}` : ''}`,
          quantity: qty,
          unit_price: pricing.infra_rough_in,
        },
      ]);
    } else if (svc.includes('pmoc')) {
      setRefineItems([
        {
          description: 'Contrato Mensal PMOC — Manutenção Preventiva e Laudo Técnico',
          quantity: qty,
          unit_price: pricing.pmoc_monthly,
        },
      ]);
    } else {
      setRefineItems([
        {
          description: isHvac
          ? `Visita Técnica e Diagnóstico Especializado${equipSuffix ? ` — ${equipSuffix}` : ''}`
          : skill.labels.publicServiceOptions[0] || skill.labels.order,
          quantity: qty,
          unit_price: pricing.diagnostic_visit,
        },
      ]);
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetNum = params.get('refinar');
    if (!targetNum) return;
    const match = initialQuotes.find(
      (q) => q.quote_number.toLowerCase() === targetNum.trim().toLowerCase()
    );
    if (match) handleOpenRefine(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyInstallConfig(updater: (prev: InstallConfig) => InstallConfig) {
    setInstallCfg((prev) => {
      const next = updater(prev);
      setRefineItems(buildInstallationItems(next, pricing));
      return next;
    });
  }

  function handleItemChange(index: number, field: keyof RefineItem, value: any) {
    setRefineItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  }

  function handleAddItem(desc = 'Novo Serviço / Insumo', price = 0, qty = 1) {
    setRefineItems((prev) => [...prev, { description: desc, quantity: qty, unit_price: price }]);
  }

  function handleRemoveItem(index: number) {
    setRefineItems((prev) => prev.filter((_, i) => i !== index));
  }

  const subtotal = refineItems.reduce(
    (acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0),
    0
  );
  const totalPix = subtotal - (subtotal * (Number(pixDiscountPct) || 0)) / 100;

  async function handleSaveRefinement() {
    if (!refiningQuote) return;

    // Regra obrigatória: todo orçamento recusado precisa de justificativa documentada
    if (refineStatus === 'Recusado' && rejectionReason.trim().length < 5) {
      setRejectionError(
        'Justificativa obrigatória: informe o motivo da recusa (mínimo 5 caracteres) antes de salvar.'
      );
      setShowRejectionPrompt(true);
      return;
    }

    setIsSaving(true);
    setSaveSuccessMessage(null);
    setUiError(null);
    setRejectionError(null);

    try {
      const cleanBtus = editBtus.replace(/\D/g, '');
      let finalNotes = editNotes.trim();
      if (refiningQuote.notes) {
        const waTagMatch = refiningQuote.notes.match(/(\|\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*)$/);
        const waTagSuffix = waTagMatch ? ` ${waTagMatch[1].trim()}` : '';
        const cleanedNotes = stripQuoteRejectionTag(
          refiningQuote.notes
            .replace(/\|?\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*/g, '')
            .trim()
        );
        try {
          const parsed = JSON.parse(cleanedNotes);
          if (parsed && typeof parsed === 'object') {
            finalNotes =
              JSON.stringify({
                ...parsed,
                obs_comercial: editNotes.trim() || undefined,
              }) + waTagSuffix;
          }
        } catch {
          if (!finalNotes) finalNotes = cleanedNotes;
          else if (waTagSuffix) finalNotes = `${finalNotes}${waTagSuffix}`;
        }
      }

      finalNotes = stripQuoteRejectionTag(finalNotes);
      if (refineStatus === 'Recusado') {
        const stamp = `${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })}`;
        const tag = buildQuoteRejectionTag(rejectionCategory, rejectionReason.trim(), stamp);
        finalNotes = finalNotes ? `${finalNotes} | ${tag}` : tag;
      }

      const payload = {
        numero: refiningQuote.quote_number,
        cliente: editName.trim() || refiningQuote.customer_name,
        fone: editPhone.trim(),
        cidade: editCity.trim() || 'Indaiatuba',
        status: refineStatus,
        servico: refiningQuote.service_type || 'instalacao',
        marca: editBrand.trim() || null,
        modelo: editModel.trim() || null,
        btus: cleanBtus || null,
        qtd: refineItems.length,
        total: subtotal,
        totalPix,
        pixPct: pixDiscountPct,
        operador: refiningQuote.operator_name || 'ERP Manual',
        itens: refineItems.map((it) => ({
          desc: it.description,
          nome: it.description,
          qtd: it.quantity,
          unit_price: it.unit_price,
          preco: it.unit_price,
          total: it.quantity * it.unit_price,
          valorFinal: it.quantity * it.unit_price,
        })),
        observacoes: finalNotes,
      };

      const res = await fetch('/api/public/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Falha ao salvar orçamento.');

      const json = await res.json();
      const updatedQuote = json.quote || json.savedQuote;

      setQuotes((prev) =>
        prev.map((q) =>
          q.quote_number === refiningQuote.quote_number
            ? {
                ...q,
                customer_name: payload.cliente,
                customer_phone: payload.fone,
                customer_city: payload.cidade,
                equipment_brand: payload.marca || undefined,
                equipment_model: payload.modelo || undefined,
                equipment_btus: payload.btus || undefined,
                total: subtotal,
                total_pix: totalPix,
                status: refineStatus,
                notes: finalNotes,
                items: refineItems,
                share_token: updatedQuote?.share_token || q.share_token,
              }
            : q
        )
      );
      setRefiningQuote((prev) =>
        prev
          ? {
              ...prev,
              customer_name: payload.cliente,
              customer_phone: payload.fone,
              customer_city: payload.cidade,
              equipment_brand: payload.marca || undefined,
              equipment_model: payload.modelo || undefined,
              equipment_btus: payload.btus || undefined,
              total: subtotal,
              total_pix: totalPix,
              status: refineStatus,
              notes: finalNotes,
              share_token: updatedQuote?.share_token || prev.share_token,
            }
          : null
      );
      setShowRejectionPrompt(false);
      setSaveSuccessMessage('Proposta salva com sucesso!');
    } catch (err: any) {
      setUiError(err.message || 'Erro ao salvar orçamento.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSyncWhatsAppReply(
    quoteId: string,
    replyCode: ReplyCode,
    rejectionPayload?: { category: string; reason: string }
  ) {
    if (replyCode === '5') {
      const reason = rejectionPayload?.reason?.trim() || '';
      if (reason.length < 5) {
        setShowRejectionPrompt(true);
        setRejectionError(
          rejectionPayload
            ? 'Justificativa obrigatória: informe o motivo da recusa (mínimo 5 caracteres).'
            : null
        );
        return;
      }
    }

    setLoadingAction(quoteId);
    setUiError(null);
    setRejectionError(null);
    try {
      const res = await fetch('/api/public/quotes/whatsapp-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId,
          message: replyCode,
          ...(replyCode === '5' && rejectionPayload
            ? {
                rejectionCategory: rejectionPayload.category,
                rejectionReason: rejectionPayload.reason.trim(),
              }
            : {}),
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setShowRejectionPrompt(false);
        const target = quotes.find((q) => q.id === quoteId);
        const updatedQuote = target
          ? { ...target, status: json.newStatus, notes: json.quote?.notes || target.notes }
          : null;
        setQuotes((prev) =>
          prev.map((q) =>
            q.id === quoteId
              ? {
                  ...q,
                  status: json.newStatus,
                  notes: json.quote?.notes || q.notes,
                  work_orders: json.workOrder ? [json.workOrder] : q.work_orders,
                }
              : q
          )
        );
        if (refiningQuote && refiningQuote.id === quoteId) {
          setRefineStatus(json.newStatus);
          setRefiningQuote((prev) =>
            prev ? { ...prev, status: json.newStatus, notes: json.quote?.notes || prev.notes } : null
          );
        }
        if (updatedQuote) {
          setSyncNotice({
            quote: updatedQuote,
            replyCode,
            orderNumber: json.workOrder?.order_number,
          });
        }
      } else {
        setUiError(json.error || 'Erro ao sincronizar retorno.');
      }
    } catch {
      setUiError('Erro de conexão ao sincronizar retorno.');
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleCreateDirectLead(e: React.FormEvent) {
    e.preventDefault();
    if (!newLeadForm.nome.trim() && !newLeadForm.telefone.trim()) {
      setUiError('Informe o nome ou o telefone do cliente.');
      return;
    }
    setUiError(null);
    setNewLeadSaving(true);
    try {
      const cleanBtus = newLeadForm.btus.replace(/\D/g, '');
      const res = await fetch('/api/public/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: newLeadForm.nome.trim(),
          telefone: newLeadForm.telefone.trim(),
          cidade: newLeadForm.cidade,
          servico: newLeadForm.servico,
          detalhes: newLeadForm.detalhes.trim(),
          origem: 'WhatsApp Direto',
          aparelhos: [
            {
              qtd: 1,
              marca: newLeadForm.marca.trim() || 'A definir',
              btus: cleanBtus || '12000',
            },
          ],
        }),
      });
      const json = await res.json();
      const createdQuote = json.quote || json.lead;
      if (!res.ok || !createdQuote) throw new Error(json.error || 'Não foi possível cadastrar.');

      setQuotes((prev) => [createdQuote, ...prev]);
      setNewLeadOpen(false);
      setNewLeadForm({
        nome: '',
        telefone: '',
        cidade: 'Indaiatuba',
        servico: 'Instalação Padrão Fabricante',
        marca: '',
        btus: '12000',
        detalhes: '',
      });
      handleOpenRefine(createdQuote);
    } catch (err: any) {
      setUiError(err.message || 'Erro ao cadastrar orçamento.');
    } finally {
      setNewLeadSaving(false);
    }
  }

  const proposalUrl = refiningQuote
    ? `/proposta?${refiningQuote.share_token ? `token=${refiningQuote.share_token}` : `numero=${refiningQuote.quote_number}`}`
    : '';

  const tenantPublicBase = publicOriginForTenant(tenant);
  const fullProposalUrl = proposalUrl ? `${tenantPublicBase}${proposalUrl}` : proposalUrl;

  const waProposalUrl = refiningQuote
    ? waLinkToCustomer(
        editPhone || refiningQuote.customer_phone,
        msgProposal({
          customerName: editName || refiningQuote.customer_name,
          quoteNumber: refiningQuote.quote_number,
          serviceSummary: refiningQuote.service_type || 'Climatização',
          quoteToken: refiningQuote.share_token,
          totalPix,
          total: subtotal,
          companyName: tenant?.company_name,
          baseUrl: tenantPublicBase,
        })
      )
    : null;

  const totalSemEletrica = sumItems(buildInstallationItems({ ...installCfg, withElectrical: false }, pricing));
  const totalComEletrica = sumItems(buildInstallationItems({ ...installCfg, withElectrical: true }, pricing));

  return (
    <div className="space-y-4">
      {uiError && (
        <InlineAlert variant="error" onDismiss={() => setUiError(null)}>
          {uiError}
        </InlineAlert>
      )}

      {/* Banner de Próxima Ação após registrar retorno WhatsApp */}
      {syncNotice && (() => {
        const q = syncNotice.quote;
        const code = syncNotice.replyCode;
        const replyMsg =
          code === '1'
            ? msgSchedulingLink({
                customerName: q.customer_name,
                quoteNumber: q.quote_number,
                quoteToken: q.share_token,
                baseUrl: tenantPublicBase,
              })
            : code === 'nr'
            ? msgNrDocs({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === 'nr_sent'
            ? msgNrDocsSent({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === 'wait_equip'
            ? msgWaitEquipment({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === 'wait_obra'
            ? msgWaitObra({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === 'wait_approval'
            ? msgWaitApproval({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === '4'
            ? msgSiteVisit({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === '2'
            ? msgDoubt({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : msgPostponed({ customerName: q.customer_name, quoteNumber: q.quote_number });
        const waUrl = waLinkToCustomer(q.customer_phone, replyMsg);
        const codeLabelMap: Record<ReplyCode, string> = {
          '1': 'Aprovado',
          '2': 'Em negociação / dúvida',
          '4': 'Agendar visita técnica',
          nr: 'Enviar Docs NR',
          nr_sent: 'Docs NR enviados',
          wait_equip: 'Aguardando máquina',
          wait_obra: 'Aguardando obra / elétrica',
          wait_approval: 'Aguardando aprovação',
          '5': 'Adiado / Recusado',
        };
        return (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-emerald-950">
              <strong className="block">
                {codeLabelMap[code]} · {q.quote_number}
                {syncNotice.orderNumber ? ` · OS ${syncNotice.orderNumber} gerada` : ''}
              </strong>
              <span className="text-emerald-800">
                Status atualizado. Clique ao lado se quiser enviar a mensagem de follow-up no WhatsApp.
              </span>
            </div>
            <div className="flex items-center gap-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Enviar WhatsApp
                </a>
              )}
              {code === '1' && (
                <Link
                  href={syncNotice.orderNumber ? `/agenda?os=${encodeURIComponent(syncNotice.orderNumber)}` : '/agenda'}
                  className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center gap-1.5"
                >
                  <Calendar className="w-3.5 h-3.5" /> Ir para Agenda
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                className="p-1 text-emerald-700 hover:bg-emerald-100 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}

      {/* Banner de confirmação após agendar visita/instalação direto da proposta */}
      {schedResult && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-emerald-950">
            <strong className="block">
              Visita agendada · {schedResult.orderNumber} (Proposta {schedResult.quoteNumber})
            </strong>
            <span className="text-emerald-800">
              Data: {schedResult.dateLabel}
              {schedResult.techName ? ` · Responsável: ${schedResult.techName}` : ''}
              . Escopo original aprovado preservado na OS.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={schedResult.agendaUrl}
              className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" /> Abrir na Agenda
            </Link>
            {schedResult.campoUrl && (
              <a
                href={schedResult.campoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-100 text-emerald-900 font-medium inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Abrir no Celular do Técnico
              </a>
            )}
            <button
              type="button"
              onClick={() => setSchedResult(null)}
              className="p-1 text-emerald-700 hover:bg-emerald-100 rounded"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Barra única de navegação/filtros estilo Stripe */}
      <div className="space-y-2.5 border-b border-slate-200 pb-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {([
              { id: 'todos', label: `Todos (${tabCounts.todos})` },
              { id: 'sem_preco', label: `Sem preço (${tabCounts.sem_preco})` },
              { id: 'negociacao', label: `Negociação (${tabCounts.negociacao})` },
              { id: 'aguardando_agenda', label: `Aguardando agenda (${tabCounts.aguardando_agenda})` },
              { id: 'aprovados', label: `Aprovados (${tabCounts.aprovados})` },
              { id: 'recusados', label: `Recusados (${tabCounts.recusados})` },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTabFilter(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  tabFilter === t.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente, código, telefone..."
                className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition ${
                showFilters || cityFilter !== 'todas' || originFilter !== 'todas' || datePreset !== 'all'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filtros
            </button>

            <button
              type="button"
              onClick={() => {
                const slug = tenant?.slug || 'wa-climatizacao';
                const url = `${PUBLIC_BASE_URL}/solicitar?empresa=${encodeURIComponent(slug)}`;
                navigator.clipboard.writeText(url);
                setCopiedLeadLink(true);
                setTimeout(() => setCopiedLeadLink(false), 2500);
              }}
              title="Copiar link público de solicitação de orçamento para colocar no Instagram, WhatsApp Business ou site"
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              {copiedLeadLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Link copiado!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Link de Pedidos
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setNewLeadOpen(true)}
              className="h-8 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> Novo orçamento
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="todas">Todas as cidades</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="todas">Todas as origens</option>
              <option value="site">Site</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="erp">ERP</option>
            </select>

            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as any)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700"
            >
              <option value="all">Qualquer data</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="month">Este mês</option>
            </select>

            {(cityFilter !== 'todas' || originFilter !== 'todas' || datePreset !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setCityFilter('todas');
                  setOriginFilter('todas');
                  setDatePreset('all');
                }}
                className="text-sky-700 hover:underline font-medium px-1"
              >
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* 1 ÚNICA TABELA SAAS LIMPA (ESTILO STRIPE) */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="Nenhum orçamento encontrado"
          description="Tente limpar os filtros ou cadastre um novo cliente."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const slug = tenant?.slug || 'wa-climatizacao';
                  const url = `${PUBLIC_BASE_URL}/solicitar?empresa=${encodeURIComponent(slug)}`;
                  navigator.clipboard.writeText(url);
                  setCopiedLeadLink(true);
                  setTimeout(() => setCopiedLeadLink(false), 2500);
                }}
                title="Copiar link público de solicitação de orçamento para colocar no Instagram, WhatsApp Business ou site"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
              >
                {copiedLeadLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Link copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Link de Pedidos
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setNewLeadOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Novo orçamento
              </button>
            </div>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Cabeçalho tabular (Desktop) */}
          <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <div className="col-span-4">Cliente / Código</div>
            <div className="col-span-3">Serviço & Equipamento</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1 text-right">Valor</div>
            <div className="col-span-2 text-right">Ação</div>
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((q) => {
              const st = quoteStatusMeta(q);
              const origin = getOriginLabel(q);
              const waResp = parseClientResponse(q);
              const linkedWo = getLinkedWO(q);
              const needsPrice = q.status === 'Pendente' && !(Number(q.total) > 0);
              const needsAction = Boolean(waResp.isUrgentAction);
              const isFollowUp =
                waResp.code === 'nr_sent' ||
                waResp.code === 'wait_equip' ||
                waResp.code === 'wait_obra' ||
                waResp.code === 'wait_approval';
              const created = q.created_at ? new Date(q.created_at).toLocaleDateString('pt-BR') : '';

              return (
                <div
                  key={q.id}
                  onClick={() => handleOpenRefine(q)}
                  className={`px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center cursor-pointer transition text-xs ${
                    needsPrice || needsAction
                      ? 'border-l-4 border-l-amber-500 bg-amber-50/35 hover:bg-amber-50/60'
                      : isFollowUp
                      ? 'border-l-4 border-l-violet-500 bg-violet-50/20 hover:bg-violet-50/40'
                      : q.status === 'Aprovado'
                      ? 'border-l-4 border-l-emerald-500 hover:bg-slate-50/80'
                      : 'hover:bg-slate-50/80'
                  }`}
                >
                  {/* Col 1: Cliente & Código */}
                  <div className="md:col-span-4 min-w-0">
                    <div className="flex items-center justify-between md:justify-start gap-2">
                      <span className="font-semibold text-slate-900 truncate">{q.customer_name}</span>
                      <span className="md:hidden font-semibold text-slate-900 tabular-nums shrink-0">
                        {Number(q.total) > 0 ? brl(q.total) : '—'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      <span className="font-mono">{q.quote_number}</span> · {q.customer_city || 'Indaiatuba'} · {origin.label}
                      {created ? ` · ${created}` : ''}
                    </p>
                    {q.status === 'Recusado' && (() => {
                      const rej = extractQuoteRejection(q.notes);
                      if (!rej) return null;
                      return (
                        <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded px-2 py-0.5 mt-1 truncate">
                          <strong>{rej.category}:</strong> {rej.reason}
                        </p>
                      );
                    })()}
                  </div>

                  {/* Col 2: Serviço & Equipamento */}
                  <div className="md:col-span-3 min-w-0">
                    <p className="text-slate-700 truncate">
                      {q.service_type || 'Atendimento'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {q.equipment_brand || 'Marca a definir'}
                      {q.equipment_btus ? ` · ${q.equipment_btus} BTUs` : ''}
                      {(q.quantity || 1) > 1 ? ` (${q.quantity}x)` : ''}
                    </p>
                  </div>

                  {/* Col 3: Status */}
                  <div className="md:col-span-2 flex flex-wrap items-center gap-1.5">
                    <StatusBadge label={st.label} tone={st.tone} />
                    {q.status === 'Aprovado' && !linkedWo?.scheduled_for && (
                      <span className="text-[10px] font-semibold border px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border-amber-300">
                        Aguardando agenda
                      </span>
                    )}
                    {q.status === 'Aprovado' && linkedWo?.scheduled_for && (
                      <span className="text-[10px] font-medium border px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border-sky-200">
                        {scheduleLabel(linkedWo.scheduled_for)}
                      </span>
                    )}
                    {waResp.code && waResp.code !== 'web' && (
                      <span className={`text-[10px] font-medium border px-1.5 py-0.5 rounded ${waResp.badgeCls}`}>
                        {waResp.label}
                      </span>
                    )}
                    {linkedWo && (
                      <span className="text-[10px] font-mono text-slate-500">
                        {linkedWo.order_number}
                      </span>
                    )}
                  </div>

                  {/* Col 4: Valor (Desktop) */}
                  <div className="hidden md:block md:col-span-1 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {Number(q.total) > 0 ? brl(q.total) : '—'}
                  </div>

                  {/* Col 5: Ação primária única */}
                  <div
                    className="md:col-span-2 flex items-center justify-end gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {q.status === 'Aprovado' && !linkedWo?.scheduled_for ? (
                      <button
                        type="button"
                        onClick={() => openScheduleFromQuote(q)}
                        className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        {isHvac ? 'Agendar instalação' : 'Agendar atendimento'}
                      </button>
                    ) : q.status === 'Aprovado' && linkedWo?.scheduled_for ? (
                      <Link
                        href={`/agenda?os=${encodeURIComponent(linkedWo.order_number)}`}
                        className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Ver na Agenda
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenRefine(q)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition whitespace-nowrap ${
                          needsPrice
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {needsPrice ? 'Precificar' : 'Abrir'}
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SLIDE-OVER DRAWER DE PRECIFICAÇÃO (3 ABAS LIMPAS) */}
      <SlideOverDrawer
        open={Boolean(refiningQuote)}
        onClose={() => {
          setRefiningQuote(null);
          setSaveSuccessMessage(null);
        }}
        title={refiningQuote ? `${refiningQuote.customer_name}` : 'Orçamento'}
        subtitle={
          refiningQuote
            ? `${refiningQuote.quote_number} · ${refiningQuote.customer_city || 'Indaiatuba'} · ${refiningQuote.service_type || ''}`
            : undefined
        }
        headerExtra={
          refiningQuote ? (
            <select
              value={refineStatus}
              onChange={(e) => {
                const next = e.target.value;
                setRefineStatus(next);
                if (next === 'Recusado') {
                  setShowRejectionPrompt(true);
                  setRejectionError(null);
                } else {
                  setShowRejectionPrompt(false);
                  setRejectionError(null);
                }
              }}
              aria-label="Status do orçamento"
              className="h-8 px-2 text-xs rounded-lg border border-slate-200 bg-white font-medium text-slate-800"
            >
              <option value="Pendente">Pendente</option>
              <option value="Aprovado">Aprovado</option>
              <option value="Recusado">Recusado</option>
            </select>
          ) : null
        }
        footer={
          refiningQuote ? (
            <>
              <div className="flex items-center gap-1.5">
                {proposalUrl && (
                  <a
                    href={proposalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir proposta pública"
                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Proposta
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(fullProposalUrl);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copiado' : 'Link'}
                </button>
                {waProposalUrl && (
                  <a
                    href={waProposalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveRefinement}
                disabled={isSaving}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isSaving ? 'Salvando...' : 'Salvar Proposta'}
              </button>
            </>
          ) : null
        }
      >
        {refiningQuote && (
          <div className="space-y-4">
            {saveSuccessMessage && (
              <InlineAlert variant="success" onDismiss={() => setSaveSuccessMessage(null)}>
                {saveSuccessMessage}
              </InlineAlert>
            )}

            {/* 3 Abas claras fixas no topo do Drawer */}
            <div className="sticky -top-4 z-10 bg-white -mx-5 px-5 pt-2 pb-2.5 flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto">
              {([
                { id: 'itens', label: `Itens & Preço (${refineItems.length})` },
                { id: 'cliente', label: 'Cliente & Pedido' },
                { id: 'whatsapp', label: 'Andamento & Retorno' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDrawerTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    drawerTab === t.id
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* BLOCO OBRIGATÓRIO DE JUSTIFICATIVA DE RECUSA */}
            {(refineStatus === 'Recusado' || showRejectionPrompt) && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-rose-900">
                      Justificativa Obrigatória da Recusa
                    </p>
                    <p className="text-[11px] text-rose-700 mt-0.5">
                      Todo orçamento recusado precisa ser documentado para histórico comercial e técnico.
                    </p>
                  </div>
                  {showRejectionPrompt && refineStatus !== 'Recusado' && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowRejectionPrompt(false);
                        setRejectionError(null);
                      }}
                      className="text-rose-500 hover:text-rose-700 p-1"
                      title="Cancelar recusa"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-rose-900 block">
                    Categoria do motivo
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUOTE_REJECTION_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setRejectionCategory(cat);
                          if (rejectionError) setRejectionError(null);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition ${
                          rejectionCategory === cat
                            ? 'bg-rose-700 text-white border-rose-700'
                            : 'bg-white text-rose-900 border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="quote-rejection-reason"
                    className="text-[11px] font-semibold text-rose-900 block"
                  >
                    Detalhe o motivo da recusa (obrigatório)
                  </label>
                  <textarea
                    id="quote-rejection-reason"
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => {
                      setRejectionReason(e.target.value);
                      if (rejectionError) setRejectionError(null);
                    }}
                    placeholder="Ex.: Recusado pela Segurança do Trabalho (falta de integração NR-35 / documentação SST)..."
                    className="w-full rounded-lg border border-rose-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
                  />
                </div>

                {rejectionError && (
                  <p className="text-[11px] font-semibold text-rose-700 bg-white border border-rose-300 rounded-lg px-2.5 py-1.5">
                    {rejectionError}
                  </p>
                )}

                {showRejectionPrompt && (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    {refineStatus !== 'Recusado' && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowRejectionPrompt(false);
                          setRejectionError(null);
                        }}
                        className="h-8 px-3 rounded-lg border border-rose-200 bg-white text-rose-800 font-medium hover:bg-rose-50"
                      >
                        Cancelar
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={loadingAction === refiningQuote.id}
                      onClick={() =>
                        handleSyncWhatsAppReply(refiningQuote.id, '5', {
                          category: rejectionCategory,
                          reason: rejectionReason,
                        })
                      }
                      className="h-8 px-3.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {loadingAction === refiningQuote.id && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      Confirmar Recusa Documentada
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ABA 1: ITENS & PREÇO */}
            {drawerTab === 'itens' && (
              <div className="space-y-4 text-xs">
                {/* Montagem rápida de instalação (somente Climatização HVAC) */}
                {isHvac && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowInstallConfig((v) => !v)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100/70 flex items-center justify-between text-left font-medium text-slate-800 transition"
                  >
                    <span>Montagem rápida de instalação (opcional)</span>
                    {showInstallConfig ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                  </button>

                  {showInstallConfig && (
                    <div className="p-3.5 space-y-3 border-t border-slate-200 bg-white">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Capacidade</label>
                          <select
                            value={installCfg.btuTier}
                            onChange={(e) => applyInstallConfig((c) => ({ ...c, btuTier: e.target.value as any }))}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="9k_12k">9k / 12k BTUs</option>
                            <option value="18k_24k">18k / 24k BTUs</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Infraestrutura</label>
                          <select
                            value={installCfg.hasInfra ? 'sim' : 'nao'}
                            onChange={(e) => applyInstallConfig((c) => ({ ...c, hasInfra: e.target.value === 'sim' }))}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="nao">Sem infra pronta</option>
                            <option value="sim">Com infra pronta</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Cobre (metros)</label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={installCfg.copperMeters}
                            onChange={(e) =>
                              applyInstallConfig((c) => ({ ...c, copperMeters: Math.max(1, Number(e.target.value) || 3) }))
                            }
                            className="w-full h-8 px-2 rounded-lg border border-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Base condensadora</label>
                          <select
                            value={installCfg.mountType}
                            onChange={(e) => applyInstallConfig((c) => ({ ...c, mountType: e.target.value as any }))}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="parede">Suporte Parede</option>
                            <option value="piso">Base Piso / Laje</option>
                            <option value="nenhum">Sem suporte</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-500 mb-1">Parte elétrica</label>
                          <select
                            value={installCfg.withElectrical ? 'sim' : 'nao'}
                            onChange={(e) => applyInstallConfig((c) => ({ ...c, withElectrical: e.target.value === 'sim' }))}
                            className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white"
                          >
                            <option value="nao">Sem elétrica</option>
                            <option value="sim">Com elétrica dedicada</option>
                          </select>
                        </div>
                        {installCfg.withElectrical && (
                          <div>
                            <label className="block text-[11px] text-slate-500 mb-1">Cabo elétrico (m)</label>
                            <input
                              type="number"
                              min={1}
                              max={50}
                              value={installCfg.electricalMeters}
                              onChange={(e) =>
                                applyInstallConfig((c) => ({ ...c, electricalMeters: Math.max(1, Number(e.target.value) || 10) }))
                              }
                              className="w-full h-8 px-2 rounded-lg border border-slate-200"
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                        <span className="text-slate-600">
                          Sem elétrica: <strong>{brl(totalSemEletrica)}</strong> · Com elétrica:{' '}
                          <strong>{brl(totalComEletrica)}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const txt = `Opções para ${editName || refiningQuote.customer_name}:\n• Instalação sem elétrica: ${brl(totalSemEletrica)}\n• Instalação com elétrica dedicada: ${brl(totalComEletrica)}`;
                            navigator.clipboard.writeText(txt);
                            setCopiedComp(true);
                            setTimeout(() => setCopiedComp(false), 2000);
                          }}
                          className="text-sky-700 hover:underline font-medium inline-flex items-center gap-1"
                        >
                          {copiedComp ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          {copiedComp ? 'Comparativo copiado' : 'Copiar 2 opções'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                )}

                {/* Barra de adicionar item */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedExtra}
                    onChange={(e) => setSelectedExtra(e.target.value)}
                    className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700"
                  >
                    {catalogGroups.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.items.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.desc} ({brl(ex.price)})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const found = catalogExtras.find((e) => e.id === selectedExtra);
                      if (found) handleAddItem(found.desc, found.price, 1);
                    }}
                    className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddItem('', 0, 1)}
                    className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium"
                  >
                    + Item livre
                  </button>
                </div>

                {/* Lista limpa de itens */}
                <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                  {refineItems.length === 0 ? (
                    <p className="p-6 text-center text-slate-400">
                      Nenhum item adicionado ainda. Selecione um serviço acima.
                    </p>
                  ) : (
                    refineItems.map((it, idx) => (
                      <div key={idx} className="p-2.5 flex flex-col sm:flex-row sm:items-center gap-2 bg-white">
                        <input
                          type="text"
                          value={it.description}
                          onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                          placeholder="Descrição do serviço ou material"
                          className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={(e) => handleItemChange(idx, 'quantity', Math.max(1, Number(e.target.value) || 1))}
                            aria-label="Quantidade"
                            className="w-14 h-8 px-2 rounded-lg border border-slate-200 text-center"
                          />
                          <input
                            type="number"
                            min={0}
                            step="5"
                            value={it.unit_price}
                            onChange={(e) => handleItemChange(idx, 'unit_price', Math.max(0, Number(e.target.value) || 0))}
                            aria-label="Valor unitário"
                            className="w-24 h-8 px-2 rounded-lg border border-slate-200 text-right font-medium"
                          />
                          <span className="w-20 text-right font-semibold text-slate-800 tabular-nums">
                            {brl((Number(it.quantity) || 1) * (Number(it.unit_price) || 0))}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(idx)}
                            aria-label="Remover item"
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Resumo Financeiro limpo (sem caixa preta pesada) */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Subtotal (Cartão até 12x)</span>
                    <strong className="text-slate-900 tabular-nums">{brl(subtotal)}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span className="flex items-center gap-2">
                      Desconto à vista PIX (%)
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={pixDiscountPct}
                        onChange={(e) => setPixDiscountPct(Math.max(0, Math.min(30, Number(e.target.value) || 0)))}
                        className="w-14 h-7 px-2 rounded-md border border-slate-200 bg-white text-center font-medium text-slate-900"
                      />
                    </span>
                    <span className="text-emerald-700 font-medium tabular-nums">
                      - {brl(subtotal - totalPix)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <span className="font-semibold text-slate-900">Total à vista no PIX</span>
                    <strong className="text-lg font-semibold text-emerald-700 tabular-nums">
                      {brl(totalPix)}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* ABA 2: CLIENTE & PEDIDO */}
            {drawerTab === 'cliente' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Nome do cliente</label>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">WhatsApp / Telefone</label>
                    <input
                      type="text"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Cidade</label>
                    <input
                      type="text"
                      value={editCity}
                      onChange={(e) => setEditCity(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Marca</label>
                    <input
                      type="text"
                      value={editBrand}
                      onChange={(e) => setEditBrand(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Modelo</label>
                    <input
                      type="text"
                      value={editModel}
                      onChange={(e) => setEditModel(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">BTUs</label>
                    <input
                      type="text"
                      list="wa-btus-exact"
                      value={editBtus}
                      onChange={(e) => setEditBtus(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Observações comerciais (aparecem na proposta)
                  </label>
                  <textarea
                    rows={4}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Condições específicas, prazo, garantia, observações do local..."
                    className="w-full p-3 rounded-lg border border-slate-200 leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* ABA 3: ANDAMENTO & FOLLOW-UP (COMPACTO, SEM TEXTÃO) */}
            {drawerTab === 'whatsapp' && (
              <div className="space-y-4 text-xs">
                {/* Grupo 1: Ação Nossa (W.A.) */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                    Ação nossa (prioridade)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {([
                      { code: '2' as ReplyCode, label: 'Em dúvida / Negociação' },
                      { code: 'nr' as ReplyCode, label: 'Enviar Docs NR' },
                      { code: '4' as ReplyCode, label: 'Agendar Visita Técnica' },
                    ]).map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        disabled={loadingAction === refiningQuote.id}
                        onClick={() => handleSyncWhatsAppReply(refiningQuote.id, opt.code)}
                        className="px-3 py-2.5 rounded-lg border border-amber-200 border-l-4 border-l-amber-500 bg-white hover:bg-amber-50 text-amber-950 font-medium text-left transition"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grupo 2: Follow-up / Bola com o Cliente */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-700">
                    Follow-up (bola com o cliente)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {([
                      { code: 'wait_equip' as ReplyCode, label: 'Aguardando máquina chegar' },
                      { code: 'nr_sent' as ReplyCode, label: 'Docs NR enviados · Aguardando' },
                      { code: 'wait_obra' as ReplyCode, label: 'Aguardando obra / elétrica' },
                      { code: 'wait_approval' as ReplyCode, label: 'Aguardando aprovação interna' },
                    ]).map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        disabled={loadingAction === refiningQuote.id}
                        onClick={() => handleSyncWhatsAppReply(refiningQuote.id, opt.code)}
                        className="px-3 py-2.5 rounded-lg border border-violet-200 border-l-4 border-l-violet-500 bg-white hover:bg-violet-50 text-slate-900 font-medium text-left transition"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grupo 3: Fechamento */}
                <div className="space-y-1.5 pt-1 border-t border-slate-100">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Fechamento
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={loadingAction === refiningQuote.id}
                      onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '1')}
                      className="px-3 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-center transition"
                    >
                      Aprovado (Gerar OS)
                    </button>
                    <button
                      type="button"
                      disabled={loadingAction === refiningQuote.id}
                      onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '5')}
                      className="px-3 py-2.5 rounded-lg border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-800 font-medium text-center transition"
                    >
                      Adiado / Recusado
                    </button>
                  </div>
                </div>

                {(() => {
                  const wo = getLinkedWO(refiningQuote);
                  if (!wo) return null;
                  const sched = wo.scheduled_for ? scheduleLabel(wo.scheduled_for) : null;
                  return (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-slate-900 block">
                          OS vinculada: {wo.order_number}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {sched ? `Agendada: ${sched}` : 'Aguardando definição de data'}
                        </span>
                      </div>
                      <Link
                        href={`/agenda?os=${encodeURIComponent(wo.order_number)}`}
                        className="h-8 px-3 rounded-lg bg-slate-900 text-white font-medium inline-flex items-center gap-1"
                      >
                        Abrir Agenda
                      </Link>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>

      {/* MODAL DE CADASTRO RÁPIDO (NOVO ORÇAMENTO) */}
      <ModalShell
        open={newLeadOpen}
        onClose={() => {
          if (!newLeadSaving) setNewLeadOpen(false);
        }}
        title="Novo Cliente / Orçamento"
        subtitle="Cadastre um pedido recebido por WhatsApp ou telefone para precificar na hora."
        maxWidth="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setNewLeadOpen(false)}
              disabled={newLeadSaving}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="new-lead-form"
              disabled={newLeadSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium disabled:opacity-50"
            >
              {newLeadSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {newLeadSaving ? 'Criando...' : 'Cadastrar & Precificar'}
            </button>
          </>
        }
      >
        <form id="new-lead-form" onSubmit={handleCreateDirectLead} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nome do cliente</label>
              <input
                type="text"
                value={newLeadForm.nome}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, nome: e.target.value }))}
                placeholder="Ex: Maria Clara"
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                WhatsApp / Telefone <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                required
                value={newLeadForm.telefone}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, telefone: e.target.value }))}
                placeholder="(19) 99999-9999"
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Cidade</label>
              <input
                type="text"
                value={newLeadForm.cidade}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, cidade: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Serviço</label>
              <select
                value={newLeadForm.servico}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, servico: e.target.value }))}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="Instalação Padrão Fabricante">Instalação Split</option>
                <option value="Higienização e Limpeza">Higienização</option>
                <option value="Manutenção / Diagnóstico">Manutenção / Diagnóstico</option>
                <option value="Infraestrutura em Obra">Infraestrutura em Obra</option>
                <option value="Contrato PMOC">Contrato PMOC</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Marca</label>
              <input
                type="text"
                value={newLeadForm.marca}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, marca: e.target.value }))}
                placeholder="Ex: LG, Daikin, Midea"
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">BTUs</label>
              <input
                type="text"
                list="wa-btus-exact"
                value={newLeadForm.btus}
                onChange={(e) => setNewLeadForm((f) => ({ ...f, btus: e.target.value }))}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Detalhes do pedido (opcional)</label>
            <textarea
              rows={2}
              value={newLeadForm.detalhes}
              onChange={(e) => setNewLeadForm((f) => ({ ...f, detalhes: e.target.value }))}
              placeholder="Informações extras sobre local, altura, infra..."
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
          </div>
        </form>
      </ModalShell>

      {/* Modal Agendar Visita / Instalação direto da Proposta Aprovada */}
      <ModalShell
        open={Boolean(schedulingQuote)}
        onClose={() => {
          setSchedulingQuote(null);
          setSchedError(null);
        }}
        title={isHvac ? 'Agendar instalação' : 'Agendar atendimento'}
        subtitle={
          schedulingQuote
            ? `Proposta ${schedulingQuote.quote_number} · ${schedulingQuote.customer_name} · ${brl(schedulingQuote.total)}`
            : undefined
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setSchedulingQuote(null)}
              className="h-9 px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="schedule-visit-form"
              disabled={schedSaving}
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {schedSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {schedSaving ? 'Agendando...' : 'Confirmar agendamento'}
            </button>
          </>
        }
      >
        <form id="schedule-visit-form" onSubmit={handleConfirmScheduleVisit} className="space-y-3 text-xs">
          {schedError && (
            <InlineAlert variant="error" onDismiss={() => setSchedError(null)}>
              {schedError}
            </InlineAlert>
          )}

          {schedulingQuote && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-700 space-y-0.5">
              <p className="font-semibold text-slate-900">
                {schedulingQuote.customer_name} · {schedulingQuote.customer_phone}
              </p>
              <p>
                {schedulingQuote.service_type || 'Serviço'}
                {schedulingQuote.equipment_brand ? ` · ${schedulingQuote.equipment_brand}` : ''}
                {schedulingQuote.equipment_btus ? ` (${schedulingQuote.equipment_btus} BTUs)` : ''}
              </p>
              <p className="text-emerald-800">
                Todos os itens e condições da proposta {schedulingQuote.quote_number} serão levados automaticamente para a OS.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Data da visita *</label>
              <input
                type="date"
                required
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Período *</label>
              <select
                value={schedPeriod}
                onChange={(e) => setSchedPeriod(e.target.value as any)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
              >
                <option value="manha">Manhã (08h30 às 12h)</option>
                <option value="tarde">Tarde (13h às 17h30)</option>
                <option value="noite">Noite (após 18h)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Técnico responsável</label>
            <select
              value={schedTechId}
              onChange={(e) => setSchedTechId(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            >
              <option value="">Definir depois</option>
              {technicians.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Endereço desta instalação (não altera o cadastro antigo do cliente)
            </label>
            <input
              type="text"
              value={schedAddress}
              onChange={(e) => setSchedAddress(e.target.value)}
              placeholder="Ex: Av. Conceição, 450 - Sala 12"
              className="w-full h-9 px-3 rounded-lg border border-slate-200"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Instruções de acesso / portaria (opcional)</label>
            <textarea
              rows={2}
              value={schedAccessNotes}
              onChange={(e) => setSchedAccessNotes(e.target.value)}
              placeholder="Ex: Falar com portaria bloco B, levar escada alta..."
              className="w-full p-2.5 rounded-lg border border-slate-200"
            />
          </div>
        </form>
      </ModalShell>

      <datalist id="wa-btus-exact">
        <option value="9000" />
        <option value="12000" />
        <option value="18000" />
        <option value="24000" />
        <option value="30000" />
        <option value="36000" />
        <option value="48000" />
        <option value="60000" />
      </datalist>
    </div>
  );
}
