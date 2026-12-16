'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Wrench,
  CheckCircle2,
  MessageSquare,
  ExternalLink,
  Bot,
  Camera,
  AlertTriangle,
  Truck,
  Upload,
  Loader2,
  FileText,
  Image as ImageIcon,
  Calendar,
  MapPin,
  AirVent,
  Send,
  Copy,
  Check,
} from 'lucide-react';
import { setActiveEquipment } from '@/lib/active-equipment';
import { SignaturePadModal } from '@/components/SignaturePadModal';
import { compressImage } from '@/lib/image-compress';
import { scheduleLabel, waLinkToCustomer } from '@/lib/agenda';
import {
  fieldAccessUrl,
  msgOnTheWay,
  msgReportReady,
  msgTechFieldDispatch,
  waLinkToTech,
} from '@/lib/whatsapp-messages';
import { SlideOverDrawer } from '@/components/ui/SlideOverDrawer';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge, StatusTone } from '@/components/ui/StatusBadge';
import { useTenant } from '@/components/tenant/TenantProvider';
import { getBusinessSkill } from '@/lib/business-skills';

interface WorkOrder {
  id: string;
  order_number: string;
  quote_id?: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  customer_city?: string;
  equipment_brand?: string;
  equipment_model?: string;
  service_type: string;
  status: string;
  total_service: number;
  total_additionals: number;
  share_token?: string;
  created_at: string;
  scheduled_for?: string;
  technician_id?: string | null;
  technician_name?: string;
  technician_notes?: string;
}

interface WorkOrderEvent {
  id: string;
  work_order_id: string;
  event_type: string;
  title: string;
  media_urls?: string[];
  created_at: string;
}

function statusMeta(status: string): { label: string; tone: StatusTone } {
  if (status === 'concluida') return { label: 'Concluída', tone: 'success' };
  if (status === 'em_andamento') return { label: 'Em Execução', tone: 'warning' };
  if (status === 'em_deslocamento') return { label: 'A Caminho', tone: 'info' };
  return { label: 'Pendente', tone: 'neutral' };
}

function formatBRL(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function OrdensServicoManager({
  initialOrders,
  initialEvents = [],
  userRole = 'admin',
  technicianPhones = {},
}: {
  initialOrders: WorkOrder[];
  initialEvents?: WorkOrderEvent[];
  userRole?: string;
  technicianPhones?: Record<string, string>;
}) {
  const router = useRouter();
  const { tenant } = useTenant();
  const skill = getBusinessSkill(tenant?.segment, tenant?.slug);
  const [orders, setOrders] = useState<WorkOrder[]>(initialOrders);
  const [events, setEvents] = useState<WorkOrderEvent[]>(initialEvents);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [scheduleFilter, setScheduleFilter] = useState<'todos' | 'agendadas' | 'sem_data'>('todos');

  // Drawer lateral de execução
  const [activeWO, setActiveWO] = useState<WorkOrder | null>(null);
  const [drawerTab, setDrawerTab] = useState<'fotos' | 'imprevisto' | 'detalhes'>('fotos');
  const [photoStage, setPhotoStage] = useState<'foto_antes' | 'foto_depois'>('foto_antes');
  const [showOptionalNotes, setShowOptionalNotes] = useState(false);

  const [eventTitle, setEventTitle] = useState('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventAmount, setEventAmount] = useState('0');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [signatureModalWO, setSignatureModalWO] = useState<WorkOrder | null>(null);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const hidePrices = userRole === 'technician';

  function getTechWhatsAppUrl(wo: WorkOrder): string | null {
    if (!wo.share_token) return null;
    const phone = wo.technician_id ? technicianPhones[wo.technician_id] : undefined;
    return waLinkToTech(
      phone,
      msgTechFieldDispatch({
        orderNumber: wo.order_number,
        customerName: wo.customer_name,
        customerCity: wo.customer_city,
        customerAddress: wo.customer_address,
        scheduledFor: wo.scheduled_for,
        equipmentBrand: wo.equipment_brand,
        equipmentModel: wo.equipment_model,
        technicianName: wo.technician_name,
        workOrderToken: wo.share_token,
      })
    );
  }

  async function handleCopyFieldLink(wo: WorkOrder) {
    if (!wo.share_token) return;
    const url = fieldAccessUrl(wo.share_token);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLinkId(wo.id);
      setTimeout(() => setCopiedLinkId((prev) => (prev === wo.id ? null : prev)), 2500);
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível copiar o link.' });
    }
  }

  useEffect(() => {
    if (uploadFiles.length === 0) {
      setPreviewUrls([]);
      return;
    }
    const urls = uploadFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [uploadFiles]);

  const cities = useMemo(
    () => Array.from(new Set(orders.map((o) => o.customer_city).filter(Boolean) as string[])).sort(),
    [orders]
  );

  // Contadores dinâmicos em tempo real
  const counts = useMemo(() => {
    return {
      todos: orders.length,
      pendente: orders.filter((o) => o.status === 'pendente').length,
      em_deslocamento: orders.filter((o) => o.status === 'em_deslocamento').length,
      em_andamento: orders.filter((o) => o.status === 'em_andamento').length,
      concluida: orders.filter((o) => o.status === 'concluida').length,
    };
  }, [orders]);

  function clearSelectedFile() {
    setUploadFiles([]);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  }

  function handleAddFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    setUploadFiles((prev) => [...prev, ...incoming]);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  }

  function removeSelectedFile(idx: number) {
    setUploadFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  function openExecutionDrawer(wo: WorkOrder) {
    const woEvents = events.filter((ev) => ev.work_order_id === wo.id);
    const hasAntes = woEvents.some((ev) => ev.event_type === 'foto_antes');
    const hasDepois = woEvents.some((ev) => ev.event_type === 'foto_depois');
    setPhotoStage(hasAntes && !hasDepois ? 'foto_depois' : 'foto_antes');
    setDrawerTab('fotos');
    setShowOptionalNotes(false);
    setEventTitle('');
    setEventDesc('');
    setEventAmount('0');
    setFeedback(null);
    clearSelectedFile();
    setActiveWO(wo);
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetOs = params.get('os');
    if (!targetOs) return;
    const match = initialOrders.find(
      (o) => o.order_number.toLowerCase() === targetOs.trim().toLowerCase()
    );
    if (match) {
      setSearch(match.order_number);
      openExecutionDrawer(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'todos' && o.status !== statusFilter) return false;
      if (cityFilter !== 'all' && (o.customer_city || '') !== cityFilter) return false;
      if (scheduleFilter === 'agendadas' && !o.scheduled_for) return false;
      if (scheduleFilter === 'sem_data' && o.scheduled_for) return false;
      if (!term) return true;
      return (
        o.order_number.toLowerCase().includes(term) ||
        o.customer_name.toLowerCase().includes(term) ||
        (o.customer_city || '').toLowerCase().includes(term) ||
        (o.equipment_brand || '').toLowerCase().includes(term) ||
        (o.equipment_model || '').toLowerCase().includes(term)
      );
    });
  }, [orders, statusFilter, cityFilter, scheduleFilter, search]);

  function handleCarregarNoApp(order: WorkOrder) {
    if (order.equipment_model || order.equipment_brand) {
      setActiveEquipment({
        brand: order.equipment_brand || '',
        model_code: order.equipment_model || '',
        scanned_at: new Date().toISOString(),
      });
      router.push('/assistente');
    }
  }

  async function handleMudarStatus(workOrderId: string, novoStatus: string) {
    setStatusUpdating(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/work-orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workOrderId, status: novoStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === workOrderId ? { ...o, status: novoStatus } : o))
        );
        if (activeWO && activeWO.id === workOrderId) {
          setActiveWO((prev) => (prev ? { ...prev, status: novoStatus } : null));
        }
        setFeedback({ type: 'success', text: `Status atualizado para "${statusMeta(novoStatus).label}".` });
      } else {
        setFeedback({ type: 'error', text: 'Não foi possível atualizar o status.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Erro de conexão ao atualizar status.' });
    } finally {
      setStatusUpdating(false);
    }
  }

  async function handleEnviarEvento(e: React.FormEvent) {
    e.preventDefault();
    if (!activeWO) return;

    const actionType = drawerTab === 'imprevisto' ? 'imprevisto_adicional' : photoStage;

    if (actionType !== 'imprevisto_adicional' && uploadFiles.length === 0) {
      setFeedback({ type: 'error', text: 'Selecione ou tire ao menos uma foto antes de enviar.' });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);
    try {
      if (actionType === 'imprevisto_adicional') {
        const formData = new FormData();
        formData.append('workOrderId', activeWO.id);
        formData.append('eventType', actionType);
        formData.append('title', eventTitle.trim() || 'Serviço Adicional');
        formData.append('description', eventDesc);
        formData.append('additionalAmount', eventAmount);
        if (uploadFiles[0]) {
          const compressedFile = await compressImage(uploadFiles[0]);
          formData.append('file', compressedFile);
        }

        const res = await fetch('/api/work-orders/upload', {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (data.event) setEvents((prev) => [...prev, data.event]);
          clearSelectedFile();
          setEventTitle('');
          setEventDesc('');
          setEventAmount('0');
          setFeedback({ type: 'success', text: 'Imprevisto / adicional registrado na OS.' });
        } else {
          const err = await res.json().catch(() => ({}));
          setFeedback({ type: 'error', text: err.error || 'Erro ao salvar registro.' });
        }
        return;
      }

      // Upload múltiplo sem limite de fotos (comprime e envia uma a uma com progresso)
      const existingStageCount = events.filter(
        (ev) => ev.work_order_id === activeWO.id && ev.event_type === actionType
      ).length;
      let okCount = 0;
      let lastError: string | null = null;

      for (let i = 0; i < uploadFiles.length; i++) {
        setUploadProgress(`Enviando foto ${i + 1} de ${uploadFiles.length}...`);
        const seqNum = existingStageCount + i + 1;
        const finalTitle = eventTitle.trim()
          ? uploadFiles.length > 1
            ? `${eventTitle.trim()} (${i + 1}/${uploadFiles.length})`
            : eventTitle.trim()
          : actionType === 'foto_antes'
          ? `Foto Antes #${seqNum}`
          : `Foto Depois #${seqNum}`;

        const formData = new FormData();
        formData.append('workOrderId', activeWO.id);
        formData.append('eventType', actionType);
        formData.append('title', finalTitle);
        formData.append('description', eventDesc);
        formData.append('additionalAmount', '0');

        const compressedFile = await compressImage(uploadFiles[i]);
        formData.append('file', compressedFile);

        const res = await fetch('/api/work-orders/upload', {
          method: 'POST',
          body: formData,
        });

        if (res.ok) {
          const data = await res.json();
          if (data.event) {
            setEvents((prev) => [...prev, data.event]);
          }
          okCount += 1;
        } else {
          const err = await res.json().catch(() => ({}));
          lastError = err.error || `Erro ao salvar foto ${i + 1}.`;
        }
      }

      clearSelectedFile();
      setEventTitle('');
      setEventDesc('');
      setEventAmount('0');

      if (okCount > 0 && !lastError) {
        setFeedback({
          type: 'success',
          text: `${okCount} foto(s) ${actionType === 'foto_antes' ? 'ANTES' : 'DEPOIS'} salva(s) na OS! Pode enviar quantas mais precisar.`,
        });
      } else if (okCount > 0 && lastError) {
        setFeedback({
          type: 'error',
          text: `${okCount} foto(s) salva(s), mas houve erro em uma delas: ${lastError}`,
        });
      } else {
        setFeedback({ type: 'error', text: lastError || 'Erro ao salvar fotos.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Erro de conexão ao enviar registro.' });
    } finally {
      setUploadProgress(null);
      setIsSubmitting(false);
    }
  }

  const activeWoEvents = useMemo(
    () => (activeWO ? events.filter((ev) => ev.work_order_id === activeWO.id) : []),
    [events, activeWO]
  );

  return (
    <div className="space-y-4">
      {/* Barra única superior: Abas dinâmicas + busca + filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {([
            { id: 'todos', label: `Todas (${counts.todos})` },
            { id: 'pendente', label: `Pendentes (${counts.pendente})` },
            { id: 'em_deslocamento', label: `A Caminho (${counts.em_deslocamento})` },
            { id: 'em_andamento', label: `Em Execução (${counts.em_andamento})` },
            { id: 'concluida', label: `Concluídas (${counts.concluida})` },
          ] as const).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                statusFilter === st.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Buscar ${skill.labels.order.toLowerCase()} ou ${skill.labels.customer.toLowerCase()}...`}
              className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filtrar por cidade"
            className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <option value="all">Cidades</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={scheduleFilter}
            onChange={(e) => setScheduleFilter(e.target.value as any)}
            aria-label="Filtrar por agenda"
            className="h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-white text-slate-700"
          >
            <option value="todos">Agenda</option>
            <option value="agendadas">Com data</option>
            <option value="sem_data">Sem data</option>
          </select>
        </div>
      </div>

      {/* Lista limpa em 1 único container branco */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench className="w-5 h-5" />}
          title={`Nenhum registro em ${skill.labels.orders}`}
          description="Ajuste o status ou a busca para visualizar os atendimentos."
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {filtered.map((o) => {
            const meta = statusMeta(o.status);
            const woEvs = events.filter((ev) => ev.work_order_id === o.id);
            const antesCount = woEvs.filter((ev) => ev.event_type === 'foto_antes').length;
            const depoisCount = woEvs.filter((ev) => ev.event_type === 'foto_depois').length;
            const sched = o.scheduled_for ? scheduleLabel(o.scheduled_for) : null;

            const rowAccent =
              o.status === 'em_andamento'
                ? 'border-l-4 border-l-amber-500 bg-amber-50/25 hover:bg-amber-50/50'
                : o.status === 'em_deslocamento'
                ? 'border-l-4 border-l-sky-500 bg-sky-50/25 hover:bg-sky-50/50'
                : o.status === 'concluida'
                ? 'border-l-4 border-l-emerald-500 hover:bg-slate-50/80'
                : !sched
                ? 'border-l-4 border-l-amber-400 bg-amber-50/20 hover:bg-amber-50/40'
                : 'hover:bg-slate-50/80';

            return (
              <div
                key={o.id}
                onClick={() => openExecutionDrawer(o)}
                className={`px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer transition ${rowAccent}`}
              >
                {/* Bloco 1: OS + Status + Cliente */}
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-900">
                      {o.order_number}
                    </span>
                    <StatusBadge label={meta.label} tone={meta.tone} />
                    <span className={`text-[11px] inline-flex items-center gap-1 ${sched ? 'text-slate-600 capitalize' : 'text-amber-700 font-medium'}`}>
                      <Calendar className="w-3 h-3 text-slate-400" />
                      {sched || 'Sem data definida'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-800 font-medium truncate">
                    {o.customer_name}
                    <span className="text-slate-400 font-normal">
                      {' '}· {o.customer_city || 'Indaiatuba'}
                      {o.equipment_brand ? ` · ${o.equipment_brand}` : ''}
                      {o.technician_name ? ` · Téc: ${o.technician_name}` : ''}
                    </span>
                  </p>
                </div>

                {/* Bloco 2: Progresso minimalista + Valor + Botão único */}
                <div
                  className="flex items-center justify-between md:justify-end gap-4 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className={antesCount > 0 ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      Antes {antesCount > 0 ? '✓' : '○'}
                    </span>
                    <span className={depoisCount > 0 ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      Depois {depoisCount > 0 ? '✓' : '○'}
                    </span>
                  </div>

                  {!hidePrices && (
                    <span className="text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatBRL((o.total_service || 0) + (o.total_additionals || 0))}
                    </span>
                  )}

                  {!hidePrices && o.share_token && o.status !== 'concluida' && (() => {
                    const techUrl = getTechWhatsAppUrl(o);
                    if (!techUrl) return null;
                    return (
                      <a
                        href={techUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Enviar link de campo (sem login) p/ técnico no WhatsApp"
                        className="h-8 px-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium inline-flex items-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Link Técnico</span>
                      </a>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => openExecutionDrawer(o)}
                    className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition whitespace-nowrap"
                  >
                    Executar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SLIDE-OVER DRAWER DE EXECUÇÃO EM CAMPO */}
      <SlideOverDrawer
        open={Boolean(activeWO)}
        onClose={() => setActiveWO(null)}
        title={activeWO ? `${activeWO.order_number} · ${activeWO.customer_name}` : 'Ordem de Serviço'}
        subtitle={
          activeWO
            ? `${activeWO.customer_city || 'Indaiatuba'}${activeWO.customer_address ? ` — ${activeWO.customer_address}` : ''}`
            : undefined
        }
        headerExtra={activeWO ? <StatusBadge {...statusMeta(activeWO.status)} /> : null}
      >
        {activeWO && (
          <div className="space-y-5">
            {feedback && (
              <InlineAlert variant={feedback.type} onDismiss={() => setFeedback(null)}>
                {feedback.text}
              </InlineAlert>
            )}

            {/* Stepper horizontal de etapas */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => handleMudarStatus(activeWO.id, 'em_deslocamento')}
                  className={`py-2.5 px-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition ${
                    activeWO.status === 'em_deslocamento'
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  <span>A Caminho</span>
                </button>

                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => handleMudarStatus(activeWO.id, 'em_andamento')}
                  className={`py-2.5 px-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition ${
                    activeWO.status === 'em_andamento'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  <span>Em Execução</span>
                </button>

                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => setSignatureModalWO(activeWO)}
                  className={`py-2.5 px-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition ${
                    activeWO.status === 'concluida'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{activeWO.status === 'concluida' ? 'Concluída' : 'Concluir & Assinar'}</span>
                </button>
              </div>

              {/* Envio rápido de link sem login para o técnico (visão gestão/comercial) */}
              {!hidePrices && activeWO.share_token && activeWO.status !== 'concluida' && (() => {
                const techUrl = getTechWhatsAppUrl(activeWO);
                if (!techUrl) return null;
                return (
                  <div className="flex items-center gap-2">
                    <a
                      href={techUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition"
                    >
                      <Send className="w-3.5 h-3.5" /> Enviar Link p/ Técnico (WhatsApp)
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyFieldLink(activeWO)}
                      title="Copiar link de campo sem login"
                      className="py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0"
                    >
                      {copiedLinkId === activeWO.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" /> Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-slate-500" /> Copiar
                        </>
                      )}
                    </button>
                  </div>
                );
              })()}

              {/* Ação contextual de WhatsApp conforme etapa */}
              {activeWO.status === 'em_deslocamento' && (() => {
                const url = waLinkToCustomer(
                  activeWO.customer_phone,
                  msgOnTheWay({
                    customerName: activeWO.customer_name,
                    technicianName: activeWO.technician_name || tenant?.company_name || skill.labels.professional,
                    workOrderToken: activeWO.share_token,
                  })
                );
                if (!url) return null;
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Avisar cliente que estou a caminho
                  </a>
                );
              })()}

              {activeWO.status === 'concluida' && (() => {
                const url = waLinkToCustomer(
                  activeWO.customer_phone,
                  msgReportReady({
                    customerName: activeWO.customer_name,
                    orderNumber: activeWO.order_number,
                    workOrderToken: activeWO.share_token,
                  })
                );
                if (!url) return null;
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Enviar laudo no WhatsApp do cliente
                  </a>
                );
              })()}
            </div>

            {/* 3 Abas internas do Drawer */}
            <div className="sticky -top-4 z-10 bg-white -mx-5 px-5 pt-2 pb-2.5 flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto">
              {([
                { id: 'fotos', label: 'Fotos (Antes / Depois)' },
                { id: 'imprevisto', label: 'Imprevistos / Adicionais' },
                { id: 'detalhes', label: 'Detalhes & Atalhos' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setDrawerTab(t.id);
                    setFeedback(null);
                  }}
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

            {/* ABA 1: FOTOS */}
            {drawerTab === 'fotos' && (
              <form onSubmit={handleEnviarEvento} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setPhotoStage('foto_antes')}
                    className={`py-1.5 rounded-md font-medium transition ${
                      photoStage === 'foto_antes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    1. Fotos Antes ({activeWoEvents.filter((e) => e.event_type === 'foto_antes').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhotoStage('foto_depois')}
                    className={`py-1.5 rounded-md font-medium transition ${
                      photoStage === 'foto_depois' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    2. Fotos Depois ({activeWoEvents.filter((e) => e.event_type === 'foto_depois').length})
                  </button>
                </div>

                {/* Inputs ocultos de câmera e galeria (múltiplas fotos sem limite) */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleAddFiles(e.target.files)}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleAddFiles(e.target.files)}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="py-3.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium flex flex-col items-center gap-1.5 transition"
                  >
                    <Camera className="w-5 h-5 text-sky-600" />
                    <span>Tirar Foto</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="py-3.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium flex flex-col items-center gap-1.5 transition"
                  >
                    <ImageIcon className="w-5 h-5 text-emerald-600" />
                    <span>Galeria (Várias Fotos)</span>
                  </button>
                </div>

                {previewUrls.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span className="font-semibold">
                        {previewUrls.length} {previewUrls.length === 1 ? 'foto selecionada' : 'fotos selecionadas'} (sem limite)
                      </span>
                      <button
                        type="button"
                        onClick={clearSelectedFile}
                        className="text-rose-600 hover:underline font-medium"
                      >
                        Limpar todas
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {previewUrls.map((url, idx) => (
                        <div
                          key={url}
                          className="relative rounded-lg border border-slate-200 overflow-hidden bg-slate-50 aspect-square"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt={`Prévia ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeSelectedFile(idx)}
                            className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[10px]"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <button
                    type="button"
                    onClick={() => setShowOptionalNotes((v) => !v)}
                    className="text-[11px] font-medium text-sky-700 hover:underline"
                  >
                    {showOptionalNotes ? 'Ocultar legenda opcional' : '+ Adicionar legenda ou observação (opcional)'}
                  </button>
                  {showOptionalNotes && (
                    <div className="mt-2 space-y-2">
                      <input
                        type="text"
                        value={eventTitle}
                        onChange={(e) => setEventTitle(e.target.value)}
                        placeholder="Legenda da foto (ex: Máquina 01 - Recepção)"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200"
                      />
                      <textarea
                        rows={2}
                        value={eventDesc}
                        onChange={(e) => setEventDesc(e.target.value)}
                        placeholder="Observação técnica..."
                        className="w-full p-2.5 rounded-lg border border-slate-200"
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || uploadFiles.length === 0}
                  className="w-full h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-medium inline-flex items-center justify-center gap-1.5 transition"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {isSubmitting
                    ? uploadProgress || 'Enviando...'
                    : `Salvar ${uploadFiles.length > 1 ? `${uploadFiles.length} Fotos` : 'Foto'} ${
                        photoStage === 'foto_antes' ? 'Antes' : 'Depois'
                      }`}
                </button>

                {/* Galeria de fotos já enviadas */}
                {activeWoEvents.filter((e) => e.event_type === 'foto_antes' || e.event_type === 'foto_depois').length > 0 && (
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Fotos registradas nesta OS
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {activeWoEvents
                        .filter((e) => (e.event_type === 'foto_antes' || e.event_type === 'foto_depois') && e.media_urls?.[0])
                        .map((ev) => (
                          <a
                            key={ev.id}
                            href={ev.media_urls![0]}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group relative rounded-lg overflow-hidden border border-slate-200 aspect-square bg-slate-100"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={ev.media_urls![0]} alt={ev.title} className="w-full h-full object-cover" />
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-slate-900/75 text-white text-[10px]">
                              {ev.event_type === 'foto_antes' ? 'Antes' : 'Depois'}
                            </span>
                          </a>
                        ))}
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* ABA 2: IMPREVISTOS / ADICIONAIS */}
            {drawerTab === 'imprevisto' && (
              <form onSubmit={handleEnviarEvento} className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Descrição do imprevisto / serviço extra <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder={skill.labels.additionalPlaceholder}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Valor adicional (R$)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={eventAmount}
                    onChange={(e) => setEventAmount(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Detalhes para o cliente</label>
                  <textarea
                    rows={2}
                    value={eventDesc}
                    onChange={(e) => setEventDesc(e.target.value)}
                    placeholder="Explique o motivo técnico para aprovação transparente..."
                    className="w-full p-2.5 rounded-lg border border-slate-200 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {uploadFiles[0] ? `Foto anexada: ${uploadFiles[0].name}` : 'Anexar foto de evidência (opcional)'}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !eventTitle.trim()}
                  className="w-full h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white font-medium inline-flex items-center justify-center gap-1.5 transition"
                >
                  {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                  {isSubmitting ? 'Registrando...' : 'Registrar Adicional na OS'}
                </button>
              </form>
            )}

            {/* ABA 3: DETALHES & ATALHOS */}
            {drawerTab === 'detalhes' && (
              <div className="space-y-4 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <AirVent className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      <strong>{skill.labels.itemLabel}:</strong> {activeWO.equipment_brand || 'Não informado'}{' '}
                      {activeWO.equipment_model ? `• ${activeWO.equipment_model}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>
                      <strong>Local:</strong> {activeWO.customer_address || 'Endereço não informado'} ·{' '}
                      {activeWO.customer_city || 'Indaiatuba'}
                    </span>
                  </div>
                  {!hidePrices && (
                    <div className="pt-1 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500">Valor total (serviço + adicionais)</span>
                      <strong className="text-slate-900 text-sm">
                        {formatBRL((activeWO.total_service || 0) + (activeWO.total_additionals || 0))}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {activeWO.share_token && (
                    <Link
                      href={`/ordem-servico?token=${activeWO.share_token}`}
                      target="_blank"
                      className="h-9 px-3 rounded-lg bg-[#0B2545] hover:bg-[#133563] text-white font-semibold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5" /> Ver OS do Cliente (PDF)
                    </Link>
                  )}

                  {!hidePrices && activeWO.share_token && (
                    <a
                      href={
                        waLinkToCustomer(
                          activeWO.customer_phone,
                          `Olá, ${activeWO.customer_name}! Aqui é da *${
                            tenant?.company_name || 'W.A. Climatização'
                          }*.\n\nSegue a Ordem de Serviço *${activeWO.order_number}* com o escopo técnico programado para conferência e acompanhamento:\n\n${
                            typeof window !== 'undefined' ? window.location.origin : 'https://www.sfsolution.com.br'
                          }/ordem-servico?token=${activeWO.share_token}`
                        ) ||
                        `https://wa.me/?text=${encodeURIComponent(
                          `Olá, ${activeWO.customer_name}! Aqui é da *${
                            tenant?.company_name || 'W.A. Climatização'
                          }*.\n\nSegue a Ordem de Serviço *${activeWO.order_number}* com o escopo técnico programado:\n\n${
                            typeof window !== 'undefined' ? window.location.origin : 'https://www.sfsolution.com.br'
                          }/ordem-servico?token=${activeWO.share_token}`
                        )}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <Send className="w-3.5 h-3.5" /> Enviar OS p/ Cliente (WhatsApp)
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCarregarNoApp(activeWO)}
                    className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Bot className="w-3.5 h-3.5" /> Abrir na IA Técnica
                  </button>

                  {activeWO.share_token && (
                    <Link
                      href={`/laudo?token=${activeWO.share_token}`}
                      target="_blank"
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-slate-500" /> Ver Laudo PDF
                    </Link>
                  )}

                  {!hidePrices && activeWO.share_token && (
                    <Link
                      href={`/acompanhar?token=${activeWO.share_token}`}
                      target="_blank"
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" /> Portal do Cliente
                    </Link>
                  )}

                  {!hidePrices && activeWO.share_token && (() => {
                    const techUrl = getTechWhatsAppUrl(activeWO);
                    if (!techUrl) return null;
                    return (
                      <a
                        href={techUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-medium inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <Send className="w-3.5 h-3.5" /> Enviar Link p/ Técnico
                      </a>
                    );
                  })()}

                  {activeWO.customer_phone && (
                    <a
                      href={waLinkToCustomer(
                        activeWO.customer_phone,
                        `Olá ${activeWO.customer_name}! Contato referente à OS ${activeWO.order_number}.`
                      ) || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp do Cliente
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </SlideOverDrawer>

      {/* MODAL DE ASSINATURA */}
      {signatureModalWO && (
        <SignaturePadModal
          isOpen={Boolean(signatureModalWO)}
          onClose={() => setSignatureModalWO(null)}
          workOrderId={signatureModalWO.id}
          orderNumber={signatureModalWO.order_number}
          customerName={signatureModalWO.customer_name}
          onSuccess={() => {
            setOrders((prev) =>
              prev.map((o) => (o.id === signatureModalWO.id ? { ...o, status: 'concluida' } : o))
            );
            if (activeWO && activeWO.id === signatureModalWO.id) {
              setActiveWO((prev) => (prev ? { ...prev, status: 'concluida' } : null));
            }
            setFeedback({ type: 'success', text: 'OS concluída e assinada com sucesso! Laudo PDF liberado.' });
          }}
        />
      )}
    </div>
  );
}
