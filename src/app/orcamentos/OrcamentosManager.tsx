'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  ExternalLink,
  MessageSquare,
  CheckCircle2,
  MapPin,
  Loader2,
  Wrench,
  X,
  Plus,
  Trash2,
  DollarSign,
  Calendar,
  Sparkles,
  Phone,
  FileCheck,
  Copy,
  Check,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { waLinkToCustomer, scheduleLabel } from '@/lib/agenda';
import {
  msgProposal,
  msgSchedulingLink,
  msgDoubt,
  msgNegotiation,
  msgSiteVisit,
  msgPostponed,
} from '@/lib/whatsapp-messages';
import {
  InstallConfig,
  buildInstallationItems,
  sumItems,
} from '@/lib/install-configurator';
import { DEFAULT_PRICING, PricingTable } from '@/lib/pricing';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EmptyState } from '@/components/ui/EmptyState';

type ReplyCode = '1' | '2' | '3' | '4' | '5';

interface LinkedWorkOrder {
  id: string;
  order_number: string;
  scheduled_for?: string | null;
  technician_name?: string | null;
  status: string;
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

function parseClientResponse(q: QuoteItem): {
  code: ReplyCode | 'web' | null;
  label: string;
  cls: string;
} {
  const n = q.notes || '';
  if (n.includes('[WA:1]') || n.includes('Digitou 1')) {
    return { code: '1', label: 'WhatsApp (1): Aprovou', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
  }
  if (n.includes('[WA:2]') || n.includes('DÚVIDA')) {
    return { code: '2', label: 'WhatsApp (2): Dúvida técnica', cls: 'bg-amber-50 text-amber-800 border-amber-300' };
  }
  if (n.includes('[WA:3]')) {
    return { code: '3', label: 'WhatsApp (3): Negociar valor/pgto', cls: 'bg-orange-50 text-orange-800 border-orange-300' };
  }
  if (n.includes('[WA:4]')) {
    return { code: '4', label: 'WhatsApp (4): Pediu visita técnica', cls: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
  }
  if (n.includes('[WA:5]') || n.includes('Digitou 3') || q.status === 'Recusado') {
    return { code: '5', label: 'WhatsApp (5): Adiou / Recusou', cls: 'bg-rose-50 text-rose-800 border-rose-200' };
  }
  if (q.status === 'Aprovado') {
    return { code: 'web', label: 'Link Web: Aprovou proposta', cls: 'bg-sky-50 text-sky-800 border-sky-200' };
  }
  return { code: null, label: 'Aguardando resposta', cls: 'bg-slate-50 text-slate-500 border-slate-200' };
}

interface RefineItem {
  description: string;
  quantity: number;
  unit_price: number;
}

export default function OrcamentosManager({
  initialQuotes,
  pricing = DEFAULT_PRICING,
}: {
  initialQuotes: QuoteItem[];
  pricing?: PricingTable;
}) {
  const [quotes, setQuotes] = useState<QuoteItem[]>(initialQuotes);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'Pendente' | 'retorno' | 'Aprovado' | 'Recusado'>('todos');
  const [cityFilter, setCityFilter] = useState<string>('todas');
  const [originFilter, setOriginFilter] = useState<string>('todas');
  const [serviceFilter, setServiceFilter] = useState<string>('todos');
  const [datePreset, setDatePreset] = useState<'all' | 'today' | '7d' | 'month'>('all');
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    recusados: true,
  });
  const [selectedExtra, setSelectedExtra] = useState<string>('cleaning');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // Estado do Modal de Refinamento Humano
  const [refiningQuote, setRefiningQuote] = useState<QuoteItem | null>(null);
  const [refineItems, setRefineItems] = useState<RefineItem[]>([]);
  const [pixDiscountPct, setPixDiscountPct] = useState<number>(5);
  const [refineStatus, setRefineStatus] = useState<string>('Pendente');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedComp, setCopiedComp] = useState<boolean>(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editBrand, setEditBrand] = useState('');
  const [editModel, setEditModel] = useState('');
  const [editBtus, setEditBtus] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [showInstallConfig, setShowInstallConfig] = useState(true);
  const [installCfg, setInstallCfg] = useState<InstallConfig>({
    btuTier: '9k_12k',
    hasInfra: false,
    copperMeters: 3,
    mountType: 'parede',
    withElectrical: false,
    electricalMeters: 10,
  });
  const [syncNotice, setSyncNotice] = useState<{
    quote: QuoteItem;
    replyCode: ReplyCode;
    orderNumber?: string;
  } | null>(null);

  // Modal de Cadastro Rápido (Cliente que veio direto pelo WhatsApp / Telefone)
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadSaving, setNewLeadSaving] = useState(false);
  const [uiError, setUiError] = useState<string | null>(null);
  const [newLeadForm, setNewLeadForm] = useState({
    nome: '',
    telefone: '',
    cidade: 'Indaiatuba',
    servico: 'Instalação Padrão Fabricante',
    marca: '',
    btus: '12000',
    detalhes: '',
  });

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
      const res = await fetch('/manual/api/public/leads', {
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
      if (!res.ok || !createdQuote) {
        throw new Error(json.error || 'Não foi possível cadastrar o cliente.');
      }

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
      // Já abre o modal de refino para o operador colocar os valores na hora, se quiser
      handleOpenRefine(createdQuote);
    } catch (err: any) {
      setUiError(err.message || 'Erro ao cadastrar orçamento.');
    } finally {
      setNewLeadSaving(false);
    }
  }

  const uniqueCities = Array.from(
    new Set(quotes.map((q) => (q.customer_city || 'Indaiatuba').trim()).filter(Boolean))
  ).sort();

  function getOriginTag(q: QuoteItem): 'site' | 'whatsapp' | 'erp' {
    if (q.operator_name === 'WhatsApp Direto') return 'whatsapp';
    if (q.operator_name === 'Site W.A.' || q.quote_number.startsWith('SITE-')) return 'site';
    return 'erp';
  }

  const filtered = quotes.filter((q) => {
    const resp = parseClientResponse(q);
    const matchesStatus =
      statusFilter === 'todos'
        ? true
        : statusFilter === 'retorno'
        ? resp.code === '2' || resp.code === '3' || resp.code === '4'
        : q.status === statusFilter;
    const matchesCity =
      cityFilter === 'todas' || (q.customer_city || 'Indaiatuba').trim() === cityFilter;
    const matchesOrigin = originFilter === 'todas' || getOriginTag(q) === originFilter;
    const svc = (q.service_type || '').toLowerCase();
    const matchesService =
      serviceFilter === 'todos' ||
      (serviceFilter === 'instalacao' && (svc.includes('instal') || svc.includes('desinst'))) ||
      (serviceFilter === 'higienizacao' && (svc.includes('higien') || svc.includes('limp'))) ||
      (serviceFilter === 'manutencao' && (svc.includes('manut') || svc.includes('consert'))) ||
      (serviceFilter === 'infra' && (svc.includes('infra') || svc.includes('obra'))) ||
      (serviceFilter === 'pmoc' && svc.includes('pmoc'));
    const term = search.toLowerCase();
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const sevenDaysAgo = new Date(now.getTime() - 6 * 86400000).toISOString().slice(0, 10);
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const itemDate = (q.created_at || '').slice(0, 10);
    const matchesDate =
      datePreset === 'all' ||
      (datePreset === 'today' && itemDate === todayStr) ||
      (datePreset === '7d' && itemDate >= sevenDaysAgo) ||
      (datePreset === 'month' && itemDate >= monthStart);

    const matchesSearch =
      !term ||
      q.quote_number.toLowerCase().includes(term) ||
      q.customer_name.toLowerCase().includes(term) ||
      (q.customer_phone && q.customer_phone.includes(term)) ||
      (q.equipment_brand && q.equipment_brand.toLowerCase().includes(term)) ||
      (q.equipment_model && q.equipment_model.toLowerCase().includes(term));

    return matchesStatus && matchesCity && matchesOrigin && matchesService && matchesDate && matchesSearch;
  });

  function parseSiteMeta(notes?: string) {
    if (!notes) return { tipoLocal: '', periodo: '', raw: '', aparelhosCount: 0, isUrgent: false };
    try {
      const p = JSON.parse(notes);
      if (p && typeof p === 'object') {
        const periodo = String(p.periodo || '');
        const isUrgent = /urgente|hoje/i.test(periodo) || /urgente|hoje/i.test(String(p.raw || ''));
        return {
          tipoLocal: String(p.tipoLocal || ''),
          periodo,
          raw: String(p.raw || ''),
          aparelhosCount: Array.isArray(p.aparelhos)
            ? p.aparelhos.reduce((s: number, a: any) => s + (Number(a.qtd) || 1), 0)
            : 0,
          isUrgent,
        };
      }
    } catch {}
    return { tipoLocal: '', periodo: '', raw: '', aparelhosCount: 0, isUrgent: false };
  }

  function formatBRL(val: number) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  // Abre o modal de refinamento carregando os itens reais ou sugestão correta por serviço/BTU
  function handleOpenRefine(q: QuoteItem) {
    setRefiningQuote(q);
    setSaveSuccessMessage(null);
    setRefineStatus(q.status || 'Pendente');
    setPixDiscountPct(q.pix_discount_pct || 5);
    setEditName(q.customer_name || '');
    setEditPhone(q.customer_phone || '');
    setEditCity(q.customer_city || 'Indaiatuba');
    setEditBrand(q.equipment_brand || '');
    setEditModel(q.equipment_model || '');
    const rawBtu = String(q.equipment_btus || '').replace(/\D/g, '');
    setEditBtus(rawBtu);
    let parsedObs = '';
    if (q.notes) {
      try {
        const parsed = JSON.parse(q.notes);
        if (parsed && typeof parsed === 'object') {
          parsedObs = parsed.obs_comercial || '';
        } else {
          parsedObs = String(q.notes);
        }
      } catch {
        parsedObs = String(q.notes);
      }
    }
    setEditNotes(parsedObs);
    const btuNum = parseInt(rawBtu, 10);
    const tier: '9k_12k' | '18k_24k' = btuNum >= 18000 ? '18k_24k' : '9k_12k';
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

    const hasSavedPrices =
      q.total > 0 &&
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

    // Lead ainda não precificado (total = 0): preserva todos os equipamentos enviados pelo site
    const svc = (q.service_type || '').toLowerCase();
    setShowInstallConfig(svc.includes('instal') || svc.includes('desinst'));
    const qty = Math.max(1, Number(q.quantity) || 1);
    const equipSuffix = [q.equipment_brand && q.equipment_brand !== 'A definir' ? q.equipment_brand : '', q.equipment_btus ? `${q.equipment_btus} BTUs` : '']
      .filter(Boolean)
      .join(' ');

    const defaultUnitForSvc =
      svc.includes('higien') || svc.includes('limp')
        ? pricing.cleaning_split
        : svc.includes('infra') || svc.includes('obra')
        ? pricing.infra_rough_in
        : svc.includes('pmoc')
        ? pricing.pmoc_monthly
        : svc.includes('instal') || svc.includes('desinst')
        ? pricing.labor_9k_12k_no_infra
        : pricing.diagnostic_visit;

    // Se o site enviou múltiplos aparelhos/linhas (ex: 5 máquinas de marcas/BTUs diferentes), preserva todos!
    if (Array.isArray(q.items) && q.items.length > 1) {
      setRefineItems(
        q.items.map((it: any) => {
          const itemLabel = [
            it.desc || it.nome || 'Atendimento Técnico',
            it.tipo && it.tipo !== 'hiwall' ? `(${String(it.tipo).toUpperCase()})` : '',
          ]
            .filter(Boolean)
            .join(' ');
          return {
            description: itemLabel,
            quantity: Math.max(1, Number(it.qtd || it.quantity) || 1),
            unit_price: defaultUnitForSvc,
          };
        })
      );
      return;
    }

    if (svc.includes('instal') || svc.includes('desinst')) {
      const base = buildInstallationItems(nextCfg, pricing).map((it) => ({ ...it, quantity: it.quantity * qty }));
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
          description: `Infraestrutura Frigorígena em Obra (Cobre + Isolamento + Dreno)${equipSuffix ? ` — ${equipSuffix}` : ''}`,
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
          description: `Visita Técnica e Diagnóstico Especializado${equipSuffix ? ` — ${equipSuffix}` : ''}`,
          quantity: qty,
          unit_price: pricing.diagnostic_visit,
        },
      ]);
    }
  }

  function handleCloseRefine() {
    setRefiningQuote(null);
    setSaveSuccessMessage(null);
  }

  // Abre automaticamente o pedido quando vier via link direto (?refinar=SITE-xxx)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetNum = params.get('refinar');
    if (!targetNum) return;
    const match = initialQuotes.find(
      (q) => q.quote_number.toLowerCase() === targetNum.trim().toLowerCase()
    );
    if (match) {
      handleOpenRefine(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyInstallConfig(updater: (prev: InstallConfig) => InstallConfig) {
    setInstallCfg((prev) => {
      const next = updater(prev);
      setRefineItems(buildInstallationItems(next, pricing));
      return next;
    });
  }

  // Manipulação de Itens no Modal
  function handleItemChange(index: number, field: keyof RefineItem, value: any) {
    setRefineItems((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  }

  function handleAddItem(desc: string = 'Novo Serviço / Insumo', price: number = 0, qty: number = 1) {
    setRefineItems((prev) => [
      ...prev,
      { description: desc, quantity: qty, unit_price: price },
    ]);
  }

  function handleAddInstallationKit() {
    setRefineItems([
      { description: 'Mão de Obra Instalação Split (Vácuo Digital + Testes)', quantity: 1, unit_price: 450 },
      { description: 'Tubulação de Cobre + Isolamento Blindado (1/4 e 3/8)', quantity: 3, unit_price: 55 },
      { description: 'Cabo PP 4x1,5mm (Interligação Elétrica)', quantity: 4, unit_price: 12 },
      { description: 'Suporte Mão Francesa + Coxins (Base Condensadora)', quantity: 1, unit_price: 65 },
      { description: 'Disjuntor DIN + Caixa Sobrepor + Cabo Alimentação', quantity: 1, unit_price: 95 },
      { description: 'Mangueira Dreno + Fita PVC + Buchas e Parafusos', quantity: 1, unit_price: 45 },
    ]);
  }

  function handleRemoveItem(index: number) {
    setRefineItems((prev) => prev.filter((_, i) => i !== index));
  }

  // Cálculos do Orçamento
  const subtotal = refineItems.reduce((acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0), 0);
  const discountAmount = (subtotal * (Number(pixDiscountPct) || 0)) / 100;
  const totalPix = subtotal - discountAmount;

  // Salvar no Banco de Dados
  async function handleSaveRefinement() {
    if (!refiningQuote) return;
    setIsSaving(true);
    setSaveSuccessMessage(null);

    try {
      const cleanBtus = editBtus.replace(/\D/g, '');
      let finalNotes = editNotes.trim();
      if (refiningQuote.notes) {
        try {
          const parsed = JSON.parse(refiningQuote.notes);
          if (parsed && typeof parsed === 'object') {
            finalNotes = JSON.stringify({
              ...parsed,
              obs_comercial: editNotes.trim() || undefined,
            });
          }
        } catch {
          if (!finalNotes) finalNotes = refiningQuote.notes;
        }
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
        totalPix: totalPix,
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

      const res = await fetch('/manual/api/public/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error('Falha ao salvar orçamento.');
      }

      const json = await res.json();
      const updatedQuote = json.quote || json.savedQuote;

      // Atualiza lista local com os dados editados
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
            }
          : null
      );

      setSaveSuccessMessage('Orçamento refinado e salvo com sucesso no banco de dados!');
    } catch (err: any) {
      console.error(err);
      setUiError('Erro ao salvar refinamento: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Atualizar Status Rápido na Tabela
  async function handleUpdateStatus(quoteId: string, newStatus: string) {
    setLoadingAction(quoteId);
    setUiError(null);
    try {
      const res = await fetch('/manual/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, status: newStatus }),
      });

      if (res.ok) {
        setQuotes((prev) =>
          prev.map((q) => (q.id === quoteId ? { ...q, status: newStatus } : q))
        );
      } else {
        setUiError('Não foi possível atualizar o status do orçamento.');
      }
    } catch (e) {
      console.error(e);
      setUiError('Erro de conexão ao atualizar status.');
    } finally {
      setLoadingAction(null);
    }
  }

  // Sincronizar Resposta do WhatsApp (1 a 5)
  async function handleSyncWhatsAppReply(quoteId: string, replyCode: ReplyCode) {
    setLoadingAction(quoteId);
    setUiError(null);
    try {
      const res = await fetch('/manual/api/public/quotes/whatsapp-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, message: replyCode }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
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
        setUiError('Erro ao sincronizar: ' + (json.error || 'Erro desconhecido.'));
      }
    } catch (err: any) {
      console.error(err);
      setUiError('Erro ao comunicar com o servidor: ' + err.message);
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="space-y-4">
      {uiError && (
        <InlineAlert variant="error" onDismiss={() => setUiError(null)}>
          {uiError}
        </InlineAlert>
      )}
      {/* Banner de Próxima Ação após sincronizar resposta */}
      {syncNotice && (() => {
        const q = syncNotice.quote;
        const code = syncNotice.replyCode;
        const titles: Record<ReplyCode, string> = {
          '1': `Orçamento ${q.quote_number} aprovado (Opção 1)! ${syncNotice.orderNumber ? `OS ${syncNotice.orderNumber} criada.` : ''}`,
          '2': `Opção 2 registrada em ${q.quote_number}: Cliente com dúvida técnica.`,
          '3': `Opção 3 registrada em ${q.quote_number}: Cliente quer negociar valor ou pagamento.`,
          '4': `Opção 4 registrada em ${q.quote_number}: Cliente pediu visita técnica no local.`,
          '5': `Opção 5 registrada em ${q.quote_number}: Cliente adiou / cancelou.`,
        };
        const subs: Record<ReplyCode, string> = {
          '1': 'Envie o link da agenda para o cliente escolher dia e horário, ou defina direto na Agenda.',
          '2': 'Clique ao lado para responder a dúvida técnica no WhatsApp.',
          '3': 'Clique ao lado para enviar uma proposta de parcelamento ou condição no WhatsApp.',
          '4': 'Combine dia e período da visita técnica pelo WhatsApp ou na Agenda.',
          '5': 'Orçamento marcado como Recusado no funil.',
        };
        const replyMsg =
          code === '1'
            ? msgSchedulingLink({ customerName: q.customer_name, quoteNumber: q.quote_number, quoteToken: q.share_token })
            : code === '2'
            ? msgDoubt({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === '3'
            ? msgNegotiation({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : code === '4'
            ? msgSiteVisit({ customerName: q.customer_name, quoteNumber: q.quote_number })
            : msgPostponed({ customerName: q.customer_name, quoteNumber: q.quote_number });
        const waUrl = waLinkToCustomer(q.customer_phone, replyMsg);
        const btnLabel =
          code === '1' ? 'Enviar Link de Agenda' : code === '5' ? 'Enviar Despedida' : 'Responder no WhatsApp';

        return (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950">
              <span className="font-bold block">{titles[code]}</span>
              <span className="text-emerald-800">{subs[code]}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> {btnLabel}
                </a>
              )}
              {code === '1' && (
                <Link
                  href="/agenda"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2545] hover:bg-[#102F59] text-white text-xs font-bold transition"
                >
                  <Calendar className="w-3.5 h-3.5" /> Ir para Agenda <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                className="p-1 text-emerald-700 hover:bg-emerald-100 rounded"
                title="Fechar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}
      {/* Barra de Filtros e Busca */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por cliente, telefone, número ou modelo..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'todos', label: 'Todos' },
              { id: 'Pendente', label: 'Pendente' },
              { id: 'retorno', label: 'Retorno WA' },
              { id: 'Aprovado', label: 'Aprovado' },
              { id: 'Recusado', label: 'Recusado' },
            ] as const).map((st) => (
              <button
                key={st.id}
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                  statusFilter === st.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setNewLeadOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white whitespace-nowrap transition ml-auto"
            >
              <Plus className="w-3.5 h-3.5" /> Novo Orçamento
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Filtros</span>
              {showFilters ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                const allCollapsed = Boolean(
                  collapsedGroups.sem_preco && collapsedGroups.negociacao && collapsedGroups.aprovados && collapsedGroups.recusados
                );
                setCollapsedGroups(
                  allCollapsed
                    ? { sem_preco: false, negociacao: false, aprovados: false, recusados: false }
                    : { sem_preco: true, negociacao: true, aprovados: true, recusados: true }
                );
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold transition"
            >
              Minimizar / Expandir grupos
            </button>
          </div>

          {(cityFilter !== 'todas' || serviceFilter !== 'todos' || originFilter !== 'todas' || datePreset !== 'all' || search) && (
            <button
              type="button"
              onClick={() => {
                setCityFilter('todas');
                setServiceFilter('todos');
                setOriginFilter('todas');
                setDatePreset('all');
                setSearch('');
              }}
              className="text-xs font-semibold text-sky-700 hover:underline px-2"
            >
              Limpar filtros
            </button>
          )}
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              aria-label="Filtrar por cidade"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
            >
              <option value="todas">Todas as cidades</option>
              {uniqueCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              aria-label="Filtrar por serviço"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
            >
              <option value="todos">Todos os serviços</option>
              <option value="instalacao">Instalação</option>
              <option value="higienizacao">Higienização</option>
              <option value="manutencao">Manutenção / Conserto</option>
              <option value="infra">Infraestrutura</option>
              <option value="pmoc">PMOC</option>
            </select>

            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value)}
              aria-label="Filtrar por origem"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
            >
              <option value="todas">Todas as origens</option>
              <option value="site">Formulário do Site</option>
              <option value="whatsapp">WhatsApp Direto</option>
              <option value="erp">ERP Manual</option>
            </select>

            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as 'all' | 'today' | '7d' | 'month')}
              aria-label="Filtrar por data"
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium"
            >
              <option value="all">Todas as datas</option>
              <option value="today">Hoje</option>
              <option value="7d">Últimos 7 dias</option>
              <option value="month">Este mês</option>
            </select>
          </div>
        )}
      </div>

      {/* Lista de Orçamentos Agrupada */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="Nenhum orçamento encontrado"
          description="Tente limpar os filtros ou cadastre um novo cliente."
        />
      ) : (
        <div className="space-y-3.5">
          {([
            {
              key: 'sem_preco',
              title: '1. Novos Leads (Aguardando Preço)',
              dotCls: 'bg-amber-500',
              badgeCls: 'bg-amber-50 text-amber-800 border border-amber-200',
              rows: filtered.filter((q) => q.status === 'Pendente' && !(q.total > 0)),
            },
            {
              key: 'negociacao',
              title: '2. Proposta Enviada / Em Negociação',
              dotCls: 'bg-sky-500',
              badgeCls: 'bg-sky-50 text-sky-800 border border-sky-200',
              rows: filtered.filter((q) => q.status === 'Pendente' && q.total > 0),
            },
            {
              key: 'aprovados',
              title: '3. Aprovados (OS Gerada)',
              dotCls: 'bg-emerald-500',
              badgeCls: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
              rows: filtered.filter((q) => q.status === 'Aprovado'),
            },
            {
              key: 'recusados',
              title: '4. Recusados / Adiados',
              dotCls: 'bg-rose-400',
              badgeCls: 'bg-rose-50 text-rose-800 border border-rose-200',
              rows: filtered.filter((q) => q.status === 'Recusado'),
            },
          ] as const).map((group) => {
            if (group.rows.length === 0) return null;
            const isCollapsed =
              statusFilter === 'Recusado' && group.key === 'recusados'
                ? false
                : Boolean(collapsedGroups[group.key]);
            const groupTotal = group.rows.reduce((s, r) => s + (r.total || 0), 0);

            return (
              <div
                key={group.key}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({ ...prev, [group.key]: !isCollapsed }))
                  }
                  className="w-full px-4 py-3 bg-slate-50/70 hover:bg-slate-100/60 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-left transition"
                >
                  <div className="flex items-center gap-2">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                    <span className={`w-2 h-2 rounded-full shrink-0 ${group.dotCls}`} />
                    <span className="font-semibold text-slate-900 text-sm">{group.title}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${group.badgeCls}`}>
                      {group.rows.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    {groupTotal > 0 && (
                      <strong className="text-slate-700">{formatBRL(groupTotal)}</strong>
                    )}
                    <span className="text-[11px] font-semibold text-sky-700">
                      {isCollapsed ? 'Maximizar' : 'Minimizar'}
                    </span>
                  </div>
                </button>

                {!isCollapsed && (
                  <>
                  <div className="hidden lg:grid lg:grid-cols-[118px_minmax(0,1.25fr)_minmax(0,1fr)_104px_96px_192px] gap-3 px-4 py-2 border-b border-slate-100 text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    <div>Pedido</div>
                    <div>Cliente</div>
                    <div>Equipamento</div>
                    <div className="text-center">Status</div>
                    <div className="text-right">Valor</div>
                    <div className="text-right">Ações</div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {group.rows.map((q) => {
                      const isAprovado = q.status === 'Aprovado';
                      const isRecusado = q.status === 'Recusado';
                      const createdDate = new Date(q.created_at).toLocaleDateString('pt-BR');
                      const serviceSummary = Array.isArray(q.items) && q.items.length > 0
                        ? q.items.map((it: any) => it.desc || it.nome).filter(Boolean).slice(0, 2).join(' + ')
                        : `${q.equipment_brand || 'Ar-Condicionado'}${q.equipment_btus ? ` ${q.equipment_btus} BTUs` : ''}`;
                      const whatsUrl = waLinkToCustomer(
                        q.customer_phone,
                        msgProposal({
                          customerName: q.customer_name,
                          quoteNumber: q.quote_number,
                          serviceSummary,
                          total: q.total,
                          totalPix: q.total_pix,
                          quoteToken: q.share_token,
                        })
                      );

                      const viewUrl = q.share_token
                        ? `/proposta?token=${q.share_token}`
                        : `/proposta?numero=${encodeURIComponent(q.quote_number)}`;

                      const clientResp = parseClientResponse(q);
                      const siteMeta = parseSiteMeta(q.notes);
                      const linkedWo = Array.isArray(q.work_orders) ? q.work_orders[0] : q.work_orders;
                      const woSchedule = linkedWo?.scheduled_for ? scheduleLabel(linkedWo.scheduled_for) : null;
                      const origin = getOriginTag(q);
                      const originLabel = origin === 'site' ? 'Site' : origin === 'whatsapp' ? 'WhatsApp' : 'ERP';

                      return (
                        <div key={q.id} className="px-4 py-3 hover:bg-slate-50/70 transition">
                          <div className="grid grid-cols-1 lg:grid-cols-[118px_minmax(0,1.25fr)_minmax(0,1fr)_104px_96px_192px] gap-2.5 lg:gap-3 items-center">
                            {/* Bloco 1: Número + Data + Origem */}
                            <div className="min-w-0">
                              <span className="font-bold text-slate-900 text-xs block whitespace-nowrap">
                                {q.quote_number}
                              </span>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-400">
                                <span>{createdDate}</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                                  {originLabel}
                                </span>
                              </div>
                            </div>

                            {/* Bloco 2: Cliente + Cidade */}
                            <div className="min-w-0">
                              <span className="font-semibold text-slate-900 text-sm block truncate">
                                {q.customer_name}
                              </span>
                              <span className="text-xs text-slate-500 flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                {q.customer_city || 'Indaiatuba'}
                                {q.customer_phone ? ` • ${q.customer_phone}` : ''}
                              </span>
                            </div>

                            {/* Bloco 3: Equipamento + OS/Retorno */}
                            <div className="min-w-0">
                              <span className="text-slate-800 font-medium text-xs block truncate">
                                {q.equipment_brand || 'Marca a definir'}
                                {q.equipment_btus ? ` • ${q.equipment_btus} BTUs` : ''}
                                {(q.quantity || 1) > 1 ? ` (${q.quantity} un.)` : ''}
                              </span>
                              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                {siteMeta.isUrgent && !isAprovado && !isRecusado && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold">
                                    Urgente / Hoje
                                  </span>
                                )}
                                {linkedWo && !isRecusado ? (
                                  <Link
                                    href="/agenda"
                                    className="text-[11px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 font-semibold capitalize truncate"
                                  >
                                    {linkedWo.order_number} • {woSchedule || 'Agendar'}
                                  </Link>
                                ) : clientResp.code && !isAprovado && !isRecusado ? (
                                  <span className={`text-[10px] border px-1.5 py-0.5 rounded font-semibold truncate ${clientResp.cls}`}>
                                    {clientResp.label}
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-slate-400 truncate" title={q.equipment_model || undefined}>
                                    {q.equipment_model || 'Padrão'}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Bloco 4: Status Pill Único */}
                            <div className="flex lg:justify-center">
                              <select
                                value={q.status}
                                onChange={(e) => handleUpdateStatus(q.id, e.target.value)}
                                disabled={loadingAction === q.id}
                                aria-label={`Status do orçamento ${q.quote_number}`}
                                className={`w-full lg:w-auto text-[11px] font-bold rounded-full px-3 py-1 border text-center cursor-pointer focus:outline-none ${
                                  isAprovado
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : isRecusado
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                <option value="Pendente">Pendente</option>
                                <option value="Aprovado">Aprovado</option>
                                <option value="Recusado">Recusado</option>
                              </select>
                            </div>

                            {/* Bloco 5: Valor */}
                            <div className="text-left lg:text-right min-w-0">
                              {q.total > 0 ? (
                                <>
                                  <span className="font-bold text-slate-900 text-xs block whitespace-nowrap">
                                    {formatBRL(q.total)}
                                  </span>
                                  {q.total_pix > 0 && q.total_pix < q.total && (
                                    <span className="text-[10px] text-emerald-600 block whitespace-nowrap">
                                      {formatBRL(q.total_pix)} PIX
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="text-xs text-slate-400 font-medium">—</span>
                              )}
                            </div>

                            {/* Bloco 6: Ações em 1 linha única */}
                            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleOpenRefine(q)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#0B2545] text-white hover:bg-[#102F59] transition"
                              >
                                <Wrench className="w-3 h-3 text-sky-300" />
                                <span>{q.total > 0 ? 'Refinar' : 'Precificar'}</span>
                              </button>

                              {!isAprovado && !isRecusado && q.total > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleSyncWhatsAppReply(q.id, '1')}
                                  disabled={loadingAction === q.id}
                                  title="Aprovar orçamento e gerar OS"
                                  className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <Link
                                href={viewUrl}
                                target="_blank"
                                title="Abrir proposta do cliente"
                                className="p-1.5 rounded-lg text-slate-600 hover:text-sky-700 hover:bg-sky-50 border border-slate-200 transition"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>

                              {whatsUrl && (
                                <a
                                  href={whatsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Enviar proposta no WhatsApp"
                                  className="p-1.5 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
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
      )}

      {/* MODAL DE REFINAMENTO HUMANO DO ORÇAMENTO (DESIGN SYSTEM DO ERP) */}
      {refiningQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            {/* Cabeçalho Fixo do Modal */}
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 shrink-0 bg-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
                    REFINAMENTO COMERCIAL
                  </span>
                  <span className="text-xs text-slate-400 font-mono">W.A. ERP & Central Técnica</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight mt-1 flex items-center gap-2">
                  Refinar Orçamento #{refiningQuote.quote_number}
                </h2>
              </div>
              <button
                onClick={handleCloseRefine}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Corpo Rolável */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">

            {/* Alerta de Sucesso */}
            {saveSuccessMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                {saveSuccessMessage}
              </div>
            )}

            {/* Solicitação Original do Site (Local, Urgência e Lista Completa de Aparelhos) */}
            {(() => {
              const meta = parseSiteMeta(refiningQuote.notes);
              if (!meta.tipoLocal && !meta.periodo && !meta.raw && !((refiningQuote.quantity || 1) > 1)) return null;
              return (
                <div className={`rounded-xl p-3.5 border text-xs space-y-2 ${meta.isUrgent ? 'bg-rose-50/70 border-rose-200' : 'bg-sky-50/60 border-sky-200'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                      Solicitação do Cliente
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {meta.tipoLocal && (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 font-semibold text-[11px]">
                          {meta.tipoLocal}
                        </span>
                      )}
                      {meta.periodo && (
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[11px] border ${meta.isUrgent ? 'bg-rose-600 text-white border-rose-600' : 'bg-white text-sky-800 border-sky-200'}`}>
                          {meta.periodo}
                        </span>
                      )}
                      {(refiningQuote.quantity || 1) > 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white font-bold text-[11px]">
                          {refiningQuote.quantity} aparelhos
                        </span>
                      )}
                    </div>
                  </div>
                  {meta.raw && (
                    <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-700 bg-white/80 rounded-lg p-2.5 border border-slate-200/70 max-h-32 overflow-y-auto">
                      {meta.raw}
                    </pre>
                  )}
                </div>
              );
            })()}

            {/* Dados Editáveis do Cliente & Equipamento + Rastreabilidade de Origem */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Dados do Cliente & Equipamento (Editável)
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white border border-slate-200 text-slate-600">
                  Origem:{' '}
                  {refiningQuote.operator_name === 'WhatsApp Direto'
                    ? 'WhatsApp Direto'
                    : refiningQuote.operator_name === 'Site W.A.' || refiningQuote.quote_number.startsWith('SITE-')
                    ? 'Formulário do Site'
                    : refiningQuote.operator_name || 'ERP Manual'}{' '}
                  • {new Date(refiningQuote.created_at).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">Nome do Cliente *</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nome completo do cliente"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="Ex: 11 98078-4670"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">Cidade / Região</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="Ex: Indaiatuba"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs pt-1 border-t border-slate-200/80">
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">Marca do Aparelho</label>
                  <input
                    type="text"
                    value={editBrand}
                    onChange={(e) => setEditBrand(e.target.value)}
                    placeholder="Ex: LG, Daikin, Midea"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">BTUs Exatos</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    list="wa-btus-exact"
                    value={editBtus}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setEditBtus(val);
                      const num = parseInt(val, 10);
                      setInstallCfg((c) => ({
                        ...c,
                        exactBtus: val || undefined,
                        btuTier: num >= 18000 ? '18k_24k' : '9k_12k',
                      }));
                    }}
                    placeholder="Ex: 12000"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="text-slate-500 block text-[10px] font-semibold mb-1">Modelo / Observações</label>
                  <input
                    type="text"
                    value={editModel}
                    onChange={(e) => setEditModel(e.target.value)}
                    placeholder="Modelo ou detalhes do local"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>
            </div>

            {/* Tabela de Itens e Precificação Humana */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-sky-600" /> Itens, Peças e Mão de Obra do Orçamento
                </h3>
                <span className="text-[11px] text-slate-400">Adicione ou ajuste os valores reais</span>
              </div>

              {/* Botões de Inserção Rápida */}
              {/* Configurador Simples de Instalação (Minimizável; recolhido em manutenção/limpeza) */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-slate-100/60">
                  <button
                    type="button"
                    onClick={() => setShowInstallConfig((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800"
                  >
                    {showInstallConfig ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    <span>Montagem Rápida de Instalação (Opcional)</span>
                  </button>
                  {showInstallConfig && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {(['9k_12k', '18k_24k'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, btuTier: tier }))}
                        className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                          installCfg.btuTier === tier
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {tier === '9k_12k' ? '9k / 12k BTUs' : '18k / 24k BTUs'}
                      </button>
                    ))}
                  </div>
                  )}
                </div>

                {showInstallConfig && (
                <div className="p-3.5 space-y-3">

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {/* Com / Sem Infra */}
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Infraestrutura</span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, hasInfra: false }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          !installCfg.hasInfra
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Sem Infra
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, hasInfra: true }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          installCfg.hasInfra
                            ? 'bg-sky-600 text-white border-sky-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Com Infra
                      </button>
                    </div>
                    {!installCfg.hasInfra && (
                      <div className="flex items-center justify-between gap-1 pt-1 text-[11px]">
                        <span className="text-slate-500">Tubulação (m):</span>
                        <input
                          type="number"
                          min="1"
                          max="30"
                          value={installCfg.copperMeters}
                          onChange={(e) =>
                            applyInstallConfig((c) => ({ ...c, copperMeters: Math.max(1, Number(e.target.value) || 1) }))
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 text-center font-bold"
                        />
                      </div>
                    )}
                  </div>

                  {/* Base da Condensadora */}
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Base Condensadora</span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, mountType: 'parede' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          installCfg.mountType === 'parede'
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Parede
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, mountType: 'piso' }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          installCfg.mountType === 'piso'
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Piso / Laje
                      </button>
                    </div>
                  </div>

                  {/* Com / Sem Elétrica + Distância */}
                  <div className="bg-white border border-slate-200 rounded-xl p-2.5 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Parte Elétrica</span>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, withElectrical: false }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          !installCfg.withElectrical
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Sem Elétrica
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInstallConfig((c) => ({ ...c, withElectrical: true }))}
                        className={`py-1.5 px-2 rounded-lg font-bold text-[11px] border transition ${
                          installCfg.withElectrical
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        Com Elétrica
                      </button>
                    </div>
                    {installCfg.withElectrical && (
                      <div className="flex items-center justify-between gap-1 pt-1 text-[11px]">
                        <span className="text-slate-500">Dist. Quadro (m):</span>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={installCfg.electricalMeters}
                          onChange={(e) =>
                            applyInstallConfig((c) => ({
                              ...c,
                              electricalMeters: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className="w-14 px-2 py-0.5 rounded border border-slate-300 text-center font-bold"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Prévia comparativa Com vs Sem Elétrica + Aplicar */}
                {(() => {
                  const totalNoElec = sumItems(buildInstallationItems({ ...installCfg, withElectrical: false }, pricing));
                  const totalWithElec = sumItems(buildInstallationItems({ ...installCfg, withElectrical: true }, pricing));
                  return (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-200">
                      <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-2">
                        <span>
                          Sem Elétrica: <strong className="text-slate-900">{formatBRL(totalNoElec)}</strong>
                        </span>
                        <span className="text-slate-300">|</span>
                        <span>
                          Com Elétrica ({installCfg.electricalMeters}m):{' '}
                          <strong className="text-amber-800">{formatBRL(totalWithElec)}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const txt = [
                              `Comparativo para instalação ${installCfg.hasInfra ? 'com infra pronta' : `completa (${installCfg.copperMeters}m cobre)`}:`,
                              `- Sem parte elétrica (ponto 220V pronto): ${formatBRL(totalNoElec)}`,
                              `- Com parte elétrica completa (${installCfg.electricalMeters}m até o quadro + disjuntor): ${formatBRL(totalWithElec)}`,
                            ].join('\n');
                            navigator.clipboard.writeText(txt);
                            setCopiedComp(true);
                            setTimeout(() => setCopiedComp(false), 2000);
                          }}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition"
                        >
                          {copiedComp ? 'Copiado!' : 'Copiar 2 Opções'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRefineItems(buildInstallationItems(installCfg, pricing))}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition"
                        >
                          Aplicar nos Itens
                        </button>
                      </div>
                    </div>
                  );
                })()}
                </div>
                )}
              </div>

              {/* Barra Limpa para Adicionar Item da Tabela de Preços ou Livre */}
              {(() => {
                const catalogExtras: Record<string, { label: string; desc: string; price: number; qty?: number }> = {
                  cleaning: { label: `Higienização Bactericida (${formatBRL(pricing.cleaning_split)})`, desc: 'Higienização e Limpeza Bactericida (Produto ANVISA)', price: pricing.cleaning_split },
                  copper9: { label: `Tubo Cobre 1/4 + 3/8 + PP (${formatBRL(pricing.piping_9k_12k_per_meter)}/m)`, desc: 'Tubulação de Cobre + Isolamento + Cabo PP (1/4 e 3/8)', price: pricing.piping_9k_12k_per_meter },
                  copper18: { label: `Tubo Cobre 1/4 + 1/2 + PP (${formatBRL(pricing.piping_18k_24k_per_meter)}/m)`, desc: 'Tubulação de Cobre + Isolamento + Cabo PP (1/4 e 1/2)', price: pricing.piping_18k_24k_per_meter },
                  wall9: { label: `Suporte Parede 9k/12k (${formatBRL(pricing.support_wall_9k_12k)})`, desc: 'Suporte Mão Francesa + Coxins (Base Condensadora)', price: pricing.support_wall_9k_12k },
                  floor: { label: `Base de Piso / Laje (${formatBRL(pricing.support_floor)})`, desc: 'Base de Piso / Laje + Coxins Antivibração', price: pricing.support_floor },
                  elecLabor: { label: `Mão de Obra Elétrica (${formatBRL(pricing.electrical_labor)})`, desc: 'Mão de Obra Elétrica Dedicada', price: pricing.electrical_labor },
                  elecCable: { label: `Cabo Flexível 3x2,5mm (${formatBRL(pricing.electrical_cable_9k_12k_per_meter)}/m)`, desc: 'Cabo Flexível 3x2,5mm (Fase/Neutro/Terra)', price: pricing.electrical_cable_9k_12k_per_meter, qty: 5 },
                  elecCable4: { label: `Cabo Flexível 3x4,0mm (${formatBRL(pricing.electrical_cable_18k_24k_per_meter)}/m)`, desc: 'Cabo Flexível 3x4,0mm (Fase/Neutro/Terra)', price: pricing.electrical_cable_18k_24k_per_meter, qty: 5 },
                  conduit: { label: `Eletroduto / Conduíte 3/4" (${formatBRL(pricing.electrical_conduit_per_meter)}/m)`, desc: 'Eletroduto / Conduíte 3/4"', price: pricing.electrical_conduit_per_meter, qty: 5 },
                  breakerDin: { label: `Disjuntor DIN Bipolar (${formatBRL(pricing.electrical_breaker_din)})`, desc: 'Disjuntor DIN Bipolar (16A / 20A / 25A)', price: pricing.electrical_breaker_din },
                  breaker: { label: `Caixa Sobrepor + Barramento (${formatBRL(pricing.electrical_breaker_box)})`, desc: 'Caixa de Sobrepor p/ Disjuntor + Barramento', price: pricing.electrical_breaker_box },
                  outlet20a: { label: `Tomada 20A + Caixa (${formatBRL(pricing.electrical_outlet_20a)})`, desc: 'Tomada 20A / Conjunto Caixa + Plugue', price: pricing.electrical_outlet_20a },
                  terminals: { label: `Kit Terminais + Fita 3M (${formatBRL(pricing.electrical_terminals_kit)})`, desc: 'Kit Terminais, Fita Isolante 3M e Abraçadeiras', price: pricing.electrical_terminals_kit },
                  gas: { label: `Carga de Gás (${formatBRL(pricing.gas_charge)})`, desc: 'Carga e Balanceamento de Fluido R410A / R32', price: pricing.gas_charge },
                  pump: { label: `Bomba de Dreno (${formatBRL(pricing.drain_pump)})`, desc: 'Bomba de Remoção de Dreno', price: pricing.drain_pump },
                  ladder: { label: `Escada Alta / Altura (${formatBRL(pricing.high_ladder)})`, desc: 'Adicional Trabalho em Altura (Escada Alta)', price: pricing.high_ladder },
                  uninstall: { label: `Desinstalar Antigo (${formatBRL(pricing.uninstall)})`, desc: 'Desinstalação com Recolhimento de Gás', price: pricing.uninstall },
                  trunking: { label: `Canaleta PVC (${formatBRL(pricing.trunking_per_meter)}/m)`, desc: 'Canaleta PVC Acabamento Aparente', price: pricing.trunking_per_meter },
                };
                return (
                  <div className="flex flex-wrap items-center gap-2 pb-1">
                    <select
                      value={selectedExtra}
                      onChange={(e) => setSelectedExtra(e.target.value)}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                    >
                      {Object.entries(catalogExtras).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const item = catalogExtras[selectedExtra];
                        if (item) handleAddItem(item.desc, item.price, item.qty || 1);
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition"
                    >
                      + Adicionar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddItem('Item / Peça Personalizada', 0)}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition"
                    >
                      + Item Livre
                    </button>
                  </div>
                );
              })()}

              {/* Tabela de Linhas de Itens */}
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                {refineItems.map((item, index) => (
                  <div key={index} className="p-2.5 sm:p-3 bg-white flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
                    <div className="flex-1 w-full sm:w-auto">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                        placeholder="Descrição do serviço ou material..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-sky-500 font-medium"
                      />
                    </div>
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">Qtd:</span>
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                          className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-center focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-slate-400">Unit (R$):</span>
                        <input
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => handleItemChange(index, 'unit_price', Number(e.target.value))}
                          className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono text-right focus:outline-none focus:border-sky-500"
                        />
                      </div>
                      <span className="w-20 text-right font-bold text-slate-800 font-mono text-xs">
                        {formatBRL(item.quantity * item.unit_price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                        title="Remover Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Campo Livre de Observações Comerciais / Técnicas */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">
                Observações Livres / Condições Específicas (Opcional)
              </label>
              <textarea
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Ex: Instalação prevista para fachada com andaime do cliente; ponto 220V a confirmar no local..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Resumo Financeiro & Condições Comerciais */}
            <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-1">
                <span className="text-xs text-slate-400 block">Condição de Pagamento Especial</span>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-emerald-400 font-semibold">Desconto à vista no PIX:</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="0"
                      max="30"
                      value={pixDiscountPct}
                      onChange={(e) => setPixDiscountPct(Number(e.target.value))}
                      className="w-12 px-1.5 py-0.5 rounded bg-slate-800 text-white text-center font-bold text-xs border border-slate-700"
                    />
                    <span>%</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <span className="text-slate-400">Status do Orçamento:</span>
                  <select
                    value={refineStatus}
                    onChange={(e) => setRefineStatus(e.target.value)}
                    className="bg-slate-800 text-white text-xs rounded px-2 py-0.5 border border-slate-700 font-semibold"
                  >
                    <option value="Pendente">Pendente (Enviar para o Cliente)</option>
                    <option value="Aprovado">Aprovado (Já negociado e aceito)</option>
                    <option value="Recusado">Recusado</option>
                  </select>
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs text-slate-400">
                  Subtotal (Cartão até 3x): <span className="font-mono">{formatBRL(subtotal)}</span>
                </div>
                <div className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                  {formatBRL(totalPix)}{' '}
                  <span className="text-xs font-normal text-slate-400 font-sans">no PIX</span>
                </div>
                <div className="text-[10px] text-slate-500">Validade da proposta: 7 dias úteis</div>
              </div>
            </div>

            {/* Sincronização Direta de Resposta do WhatsApp */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-3.5 space-y-2.5">
              <div>
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                  O que o cliente respondeu no WhatsApp?
                </span>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Marque a opção que o cliente digitou para registrar na tabela e liberar o próximo passo:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '1')}
                  disabled={loadingAction === refiningQuote.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition"
                >
                  1 - Aprovou (Gerar OS)
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '2')}
                  disabled={loadingAction === refiningQuote.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 transition"
                >
                  2 - Dúvida técnica
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '3')}
                  disabled={loadingAction === refiningQuote.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-orange-100 hover:bg-orange-200 text-orange-900 border border-orange-300 transition"
                >
                  3 - Negociar valor/pgto
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '4')}
                  disabled={loadingAction === refiningQuote.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-100 hover:bg-indigo-200 text-indigo-900 border border-indigo-300 transition"
                >
                  4 - Pediu visita técnica
                </button>
                <button
                  type="button"
                  onClick={() => handleSyncWhatsAppReply(refiningQuote.id, '5')}
                  disabled={loadingAction === refiningQuote.id}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-rose-100 hover:bg-rose-200 text-rose-900 border border-rose-300 transition"
                >
                  5 - Adiou / Recusou
                </button>
              </div>
            </div>

            </div>

            {/* Rodapé Fixo com Ações */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50/90 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 w-full sm:w-auto">
                {/* Link Direto para Ver a Proposta (Sem 404) */}
                <Link
                  href={
                    refiningQuote.share_token
                      ? `/proposta?token=${refiningQuote.share_token}`
                      : `/proposta?numero=${encodeURIComponent(refiningQuote.quote_number)}`
                  }
                  target="_blank"
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                  title="Abrir prévia da proposta nesta aba"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Ver Proposta
                </Link>

                {/* Copiar Link Oficial */}
                {refiningQuote.share_token && (
                  <button
                    type="button"
                    onClick={() => {
                      const link = `https://waarcondicionado.com.br/manual/proposta?token=${refiningQuote.share_token}`;
                      navigator.clipboard.writeText(link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
                    title="Copiar link oficial da proposta para enviar ao cliente"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-slate-500" />
                        <span>Copiar Link</span>
                      </>
                    )}
                  </button>
                )}

                {/* Botão WhatsApp curto e limpo */}
                {(() => {
                  const summary = refineItems
                    .map((it) => `${it.quantity}x ${it.description}`)
                    .slice(0, 2)
                    .join(' + ') || 'Serviço técnico especializado';
                  const waHref = waLinkToCustomer(
                    refiningQuote.customer_phone,
                    msgProposal({
                      customerName: refiningQuote.customer_name,
                      quoteNumber: refiningQuote.quote_number,
                      serviceSummary: summary,
                      total: subtotal,
                      totalPix,
                      quoteToken: refiningQuote.share_token,
                    })
                  );
                  if (!waHref) return null;
                  return (
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                      title="Enviar proposta limpa no WhatsApp do cliente"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Enviar WhatsApp
                    </a>
                  );
                })()}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleCloseRefine}
                  className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 transition"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  onClick={handleSaveRefinement}
                  disabled={isSaving}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-md shadow-sky-600/20 transition disabled:opacity-50"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando...
                    </>
                  ) : (
                    <>
                      <FileCheck className="w-3.5 h-3.5" /> Salvar & Gerar Proposta Oficial
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL DE CADASTRO RÁPIDO (CLIENTE DIRETO DO WHATSAPP / TELEFONE) */}
      {newLeadOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <form
            onSubmit={handleCreateDirectLead}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wider block">
                  Contato Direto (WhatsApp / Telefone)
                </span>
                <h2 className="text-lg font-black text-slate-900">
                  Cadastrar Novo Cliente & Orçamento
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setNewLeadOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Nome do Cliente (Opcional se tiver fone)</label>
                <input
                  type="text"
                  value={newLeadForm.nome}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, nome: e.target.value })}
                  placeholder="Ex: Marcos Oliveira"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">WhatsApp / Telefone *</label>
                <input
                  type="tel"
                  required
                  value={newLeadForm.telefone}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, telefone: e.target.value })}
                  placeholder="Ex: 11 98078-4670"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Cidade</label>
                <select
                  value={newLeadForm.cidade}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, cidade: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Indaiatuba">Indaiatuba</option>
                  <option value="Salto">Salto</option>
                  <option value="Itu">Itu</option>
                  <option value="Elias Fausto">Elias Fausto</option>
                  <option value="Monte Mor">Monte Mor</option>
                  <option value="Outra cidade">Outra cidade</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Tipo de Serviço</label>
                <select
                  value={newLeadForm.servico}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, servico: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Instalação Padrão Fabricante">Instalação</option>
                  <option value="Higienização e Limpeza Bactericida">Higienização / Limpeza</option>
                  <option value="Conserto / Manutenção">Conserto / Manutenção</option>
                  <option value="Infraestrutura / Cobre">Infraestrutura / Obra</option>
                  <option value="Contrato PMOC">Contrato PMOC</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Marca (Opcional)</label>
                <input
                  type="text"
                  value={newLeadForm.marca}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, marca: e.target.value })}
                  placeholder="Ex: LG, Daikin, Midea..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">BTUs Exatos</label>
                <input
                  type="text"
                  inputMode="numeric"
                  list="wa-btus-exact"
                  value={newLeadForm.btus}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, btus: e.target.value.replace(/\D/g, '') })}
                  placeholder="Ex: 12000, 18000, 30000"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Detalhes da Conversa (Opcional)
              </label>
              <textarea
                rows={2}
                value={newLeadForm.detalhes}
                onChange={(e) => setNewLeadForm({ ...newLeadForm, detalhes: e.target.value })}
                placeholder="Ex: Parede branca/verde, precisa parte elétrica, condensadora na parede..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setNewLeadOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={newLeadSaving}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm disabled:opacity-50"
              >
                {newLeadSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                Cadastrar & Precificar
              </button>
            </div>
          </form>
        </div>
      )}
      <datalist id="wa-btus-exact">
        <option value="9000">9.000 BTUs</option>
        <option value="12000">12.000 BTUs</option>
        <option value="18000">18.000 BTUs</option>
        <option value="22000">22.000 BTUs</option>
        <option value="24000">24.000 BTUs</option>
        <option value="30000">30.000 BTUs</option>
        <option value="36000">36.000 BTUs</option>
        <option value="48000">48.000 BTUs</option>
        <option value="60000">60.000 BTUs</option>
      </datalist>
    </div>
  );
}
