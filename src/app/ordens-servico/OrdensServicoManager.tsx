'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  MapPin, 
  AirVent, 
  Clock, 
  Wrench, 
  CheckCircle2, 
  MessageSquare, 
  ExternalLink, 
  Bot, 
  Camera, 
  AlertTriangle, 
  Truck, 
  PlusCircle, 
  X, 
  Upload, 
  Loader2, 
  DollarSign, 
  ChevronRight, 
  FileText, 
  PenTool,
  Image as ImageIcon,
  Calendar
} from 'lucide-react';
import { setActiveEquipment } from '@/lib/active-equipment';
import { SignaturePadModal } from '@/components/SignaturePadModal';
import { compressImage } from '@/lib/image-compress';
import { scheduleLabel, waLinkToCustomer } from '@/lib/agenda';
import { msgOnTheWay, msgReportReady } from '@/lib/whatsapp-messages';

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

export default function OrdensServicoManager({
  initialOrders,
  initialEvents = [],
  userRole = 'admin',
}: {
  initialOrders: WorkOrder[];
  initialEvents?: WorkOrderEvent[];
  userRole?: string;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<WorkOrder[]>(initialOrders);
  const [events, setEvents] = useState<WorkOrderEvent[]>(initialEvents);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [scheduleFilter, setScheduleFilter] = useState<'todos' | 'agendadas' | 'sem_data'>('todos');
  const [activeModalWO, setActiveModalWO] = useState<WorkOrder | null>(null);
  const hidePrices = userRole === 'technician';

  const cities = Array.from(new Set(orders.map((o) => o.customer_city).filter(Boolean) as string[])).sort();

  // Estados do formulário de upload / imprevisto
  const [actionType, setActionType] = useState<'foto_antes' | 'foto_depois' | 'imprevisto_adicional'>('foto_antes');
  const [eventTitle, setEventTitle] = useState('Foto de início / Antes');
  const [eventDesc, setEventDesc] = useState('');
  const [eventAmount, setEventAmount] = useState('0');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [signatureModalWO, setSignatureModalWO] = useState<WorkOrder | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  function clearSelectedFile() {
    setUploadFile(null);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  }

  function openExecutionModal(wo: WorkOrder) {
    const woEvents = events.filter((ev) => ev.work_order_id === wo.id);
    const hasAntes = woEvents.some((ev) => ev.event_type === 'foto_antes');
    const hasDepois = woEvents.some((ev) => ev.event_type === 'foto_depois');
    if (hasAntes && !hasDepois) {
      setActionType('foto_depois');
      setEventTitle('Foto concluída / Depois');
    } else {
      setActionType('foto_antes');
      setEventTitle('Foto de início / Antes');
    }
    setEventDesc('');
    setEventAmount('0');
    setUploadFeedback(null);
    clearSelectedFile();
    setActiveModalWO(wo);
  }

  // Abre automaticamente a OS específica quando vier via link direto (?os=OS-xxx)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetOs = params.get('os');
    if (!targetOs) return;
    const match = initialOrders.find(
      (o) => o.order_number.toLowerCase() === targetOs.trim().toLowerCase()
    );
    if (match) {
      setSearch(match.order_number);
      openExecutionModal(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'todos' || o.status === statusFilter;
    const matchesCity = cityFilter === 'all' || (o.customer_city || '') === cityFilter;
    const matchesSchedule =
      scheduleFilter === 'todos' ||
      (scheduleFilter === 'agendadas' && !!o.scheduled_for) ||
      (scheduleFilter === 'sem_data' && !o.scheduled_for);
    const term = search.toLowerCase();
    const matchesSearch =
      !term ||
      o.order_number.toLowerCase().includes(term) ||
      o.customer_name.toLowerCase().includes(term) ||
      (o.customer_city && o.customer_city.toLowerCase().includes(term)) ||
      (o.equipment_brand && o.equipment_brand.toLowerCase().includes(term)) ||
      (o.equipment_model && o.equipment_model.toLowerCase().includes(term));

    return matchesStatus && matchesCity && matchesSchedule && matchesSearch;
  });

  function handleCarregarNoApp(order: WorkOrder) {
    if (order.equipment_model || order.equipment_brand) {
      setActiveEquipment({
        brand: order.equipment_brand || '',
        model_code: order.equipment_model || '',
        scanned_at: new Date().toISOString(),
      });
      alert(`Equipamento ${order.equipment_brand} ${order.equipment_model || ''} ativado na sessão técnica! Você já pode consultar a IA, Manuais ou Scanner.`);
      router.push('/assistente');
    }
  }

  async function handleMudarStatus(workOrderId: string, novoStatus: string) {
    setStatusUpdating(true);
    try {
      const res = await fetch('/manual/api/work-orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workOrderId, status: novoStatus }),
      });

      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === workOrderId ? { ...o, status: novoStatus } : o))
        );
        if (activeModalWO && activeModalWO.id === workOrderId) {
          setActiveModalWO((prev) => (prev ? { ...prev, status: novoStatus } : null));
        }
      } else {
        alert('Erro ao atualizar status.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão ao atualizar status.');
    } finally {
      setStatusUpdating(false);
    }
  }

  async function handleEnviarEvento(e: React.FormEvent) {
    e.preventDefault();
    if (!activeModalWO) return;

    const finalTitle =
      eventTitle.trim() ||
      (actionType === 'foto_antes'
        ? 'Foto de início / Antes'
        : actionType === 'foto_depois'
        ? 'Foto concluída / Depois'
        : 'Serviço Adicional');

    if (actionType !== 'imprevisto_adicional' && !uploadFile) {
      alert('Selecione ou tire uma foto antes de salvar.');
      return;
    }

    setIsSubmitting(true);
    setUploadFeedback(null);
    try {
      const formData = new FormData();
      formData.append('workOrderId', activeModalWO.id);
      formData.append('eventType', actionType);
      formData.append('title', finalTitle);
      formData.append('description', eventDesc);
      formData.append('additionalAmount', eventAmount);
      if (uploadFile) {
        const compressedFile = await compressImage(uploadFile);
        formData.append('file', compressedFile);
      }

      const res = await fetch('/manual/api/work-orders/upload', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        if (data.event) {
          setEvents((prev) => [...prev, data.event]);
        }
        clearSelectedFile();
        setEventDesc('');
        setEventAmount('0');

        if (actionType === 'foto_antes') {
          setActionType('foto_depois');
          setEventTitle('Foto concluída / Depois');
          setUploadFeedback('Foto Antes salva! Agora você já pode tirar ou escolher a Foto Depois.');
        } else if (actionType === 'foto_depois') {
          setUploadFeedback('Foto Depois salva com sucesso na linha do tempo!');
        } else {
          setUploadFeedback('Registro adicional enviado com sucesso!');
        }
      } else {
        const err = await res.json();
        alert(`Erro ao registrar: ${err.error || 'Falha no envio'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao enviar registro.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function formatBRL(val: number) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Busca e Filtros */}
      <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por cliente, cidade, OS ou modelo..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'todos', label: 'Todas as OS' },
              { id: 'pendente', label: 'Pendentes' },
              { id: 'em_deslocamento', label: 'A Caminho' },
              { id: 'em_andamento', label: 'Em Andamento' },
              { id: 'concluida', label: 'Concluídas' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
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
            value={scheduleFilter}
            onChange={(e) => setScheduleFilter(e.target.value as 'todos' | 'agendadas' | 'sem_data')}
            aria-label="Filtrar por agendamento"
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium focus:outline-none focus:border-sky-500"
          >
            <option value="todos">Agenda: Todas</option>
            <option value="agendadas">Agendadas</option>
            <option value="sem_data">Aguardando agenda</option>
          </select>

          {(search || statusFilter !== 'todos' || cityFilter !== 'all' || scheduleFilter !== 'todos') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('todos');
                setCityFilter('all');
                setScheduleFilter('todos');
              }}
              className="px-2.5 py-1.5 rounded-lg text-sky-700 hover:bg-sky-50 font-semibold transition"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Lista */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center text-slate-400">
          <p className="text-sm">Nenhuma ordem de serviço encontrada.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filtered.map((o) => {
            const cleanPhone = (o.customer_phone || '').replace(/\D/g, '');
            const whatsUrl = cleanPhone
              ? `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(
                  `Olá, ${o.customer_name}! Sou o técnico da W.A. Climatização responsável pelo seu atendimento (${o.order_number}).`
                )}`
              : null;

            const clientTrackingUrl = `/acompanhar?token=${o.share_token}`;
            const woEvents = events.filter((ev) => ev.work_order_id === o.id);
            const antesCount = woEvents.filter((ev) => ev.event_type === 'foto_antes').length;
            const depoisCount = woEvents.filter((ev) => ev.event_type === 'foto_depois').length;

            return (
              <div key={o.id} className="p-4 sm:p-5 hover:bg-slate-50/70 transition flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-base">{o.order_number}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        o.status === 'concluida'
                          ? 'bg-emerald-100 text-emerald-800'
                          : o.status === 'em_andamento'
                          ? 'bg-amber-100 text-amber-800'
                          : o.status === 'em_deslocamento'
                          ? 'bg-sky-100 text-sky-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {o.status === 'concluida' ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {o.status.replace('_', ' ')}
                    </span>
                    {o.scheduled_for ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 capitalize">
                        <Calendar className="w-3 h-3 text-indigo-600" />
                        {scheduleLabel(o.scheduled_for)}
                      </span>
                    ) : (
                      <Link
                        href="/agenda"
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition"
                      >
                        <Calendar className="w-3 h-3" /> Aguardando Agenda
                      </Link>
                    )}
                    {o.technician_name && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-800 border border-sky-200">
                        Técnico: {o.technician_name}
                      </span>
                    )}
                  </div>

                  <div className="text-sm">
                    <span className="font-semibold text-slate-800">{o.customer_name}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      <MapPin className="w-3 h-3 inline text-slate-400 mr-0.5" />
                      {o.customer_city || 'Indaiatuba'}
                      {o.customer_address ? ` • ${o.customer_address}` : ''}
                      {o.customer_phone ? ` • ${o.customer_phone}` : ''}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1">
                    <span className="bg-slate-100 px-2.5 py-1 rounded-md font-medium flex items-center gap-1">
                      <AirVent className="w-3.5 h-3.5 text-sky-600" />
                      {o.equipment_brand || 'Marca n/i'} {o.equipment_model ? `• ${o.equipment_model}` : ''}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[11px] border ${
                        antesCount > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {antesCount > 0 ? `✓ Foto Antes (${antesCount})` : 'Foto Antes: Pendente'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[11px] border ${
                        depoisCount > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {depoisCount > 0 ? `✓ Foto Depois (${depoisCount})` : 'Foto Depois: Pendente'}
                    </span>
                    {!hidePrices && (
                      <span className="font-semibold text-slate-900">
                        Total: {formatBRL((o.total_service || 0) + (o.total_additionals || 0))}
                      </span>
                    )}
                  </div>
                </div>

                {/* Ações Técnicas */}
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openExecutionModal(o)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2545] hover:bg-[#102F59] text-white font-bold text-xs transition shadow-sm"
                  >
                    <Wrench className="w-3.5 h-3.5 text-sky-400" />
                    <span>Executar / Fotos</span>
                  </button>

                  {whatsUrl && (
                    <a
                      href={whatsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition border border-emerald-200 text-xs font-semibold"
                      title="Chamar cliente no WhatsApp"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}

                  <Link
                    href={`/laudo?token=${o.share_token}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-slate-700 hover:text-emerald-700 hover:bg-emerald-50 transition border border-slate-200 text-xs font-semibold"
                    title="Ver Laudo Técnico Fotográfico & PDF"
                  >
                    <FileText className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Laudo</span>
                  </Link>

                  {!hidePrices && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCarregarNoApp(o)}
                        className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs transition border border-sky-200"
                        title="Carregar modelo no Assistente Técnico"
                      >
                        <Bot className="w-4 h-4" />
                      </button>

                      <Link
                        href={clientTrackingUrl}
                        target="_blank"
                        className="p-2 rounded-xl text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition border border-slate-200"
                        title="Ver Portal do Cliente ao Vivo"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL DE EXECUÇÃO DE CAMPO DO TÉCNICO */}
      {activeModalWO && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
            
            {/* Topo do Modal */}
            <div className="flex items-start justify-between gap-2 pb-4 border-b border-slate-100">
              <div className="min-w-0">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Painel de Execução em Campo
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="whitespace-nowrap">{activeModalWO.order_number}</span>
                  <span className="text-xs font-semibold text-slate-500 truncate">
                    ({activeModalWO.customer_name})
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalWO(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Informações de Agendamento e Acesso */}
            {activeModalWO.scheduled_for && (
              <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-3.5 text-xs text-indigo-950 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold text-indigo-950 block capitalize">
                    Data Agendada: {scheduleLabel(activeModalWO.scheduled_for)}
                  </span>
                  {activeModalWO.customer_address && (
                    <span className="text-slate-600 block">
                      📍 Endereço / Acesso: <strong>{activeModalWO.customer_address}</strong>
                    </span>
                  )}
                  {activeModalWO.technician_notes && (
                    <span className="text-slate-500 block italic text-[11px] pt-0.5">
                      {activeModalWO.technician_notes}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Ações de Deslocamento e Status */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                1. Atualizar Status para o Cliente
              </span>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => handleMudarStatus(activeModalWO.id, 'em_deslocamento')}
                  className={`py-2.5 px-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 border transition ${
                    activeModalWO.status === 'em_deslocamento'
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                  }`}
                >
                  <Truck className="w-4 h-4" />
                  <span>A Caminho</span>
                </button>

                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => handleMudarStatus(activeModalWO.id, 'em_andamento')}
                  className={`py-2.5 px-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 border transition ${
                    activeModalWO.status === 'em_andamento'
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  <Wrench className="w-4 h-4" />
                  <span>Em Execução</span>
                </button>

                <button
                  type="button"
                  disabled={statusUpdating}
                  onClick={() => setSignatureModalWO(activeModalWO)}
                  className={`py-2.5 px-3 rounded-xl font-bold flex flex-col items-center justify-center gap-1 border transition ${
                    activeModalWO.status === 'concluida'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                  }`}
                  title="Concluir serviço e coletar assinatura"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{activeModalWO.status === 'concluida' ? 'Concluída' : 'Concluir & Assinar'}</span>
                </button>
              </div>

              {/* Aviso rápido no WhatsApp conforme etapa */}
              {activeModalWO.status === 'em_deslocamento' && (() => {
                const url = waLinkToCustomer(
                  activeModalWO.customer_phone,
                  msgOnTheWay({
                    customerName: activeModalWO.customer_name,
                    technicianName: activeModalWO.technician_name || 'William Andrade',
                    workOrderToken: activeModalWO.share_token,
                  })
                );
                if (!url) return null;
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Avisar Cliente no WhatsApp (Estou a caminho + Link)</span>
                  </a>
                );
              })()}

              {activeModalWO.status === 'concluida' && (() => {
                const url = waLinkToCustomer(
                  activeModalWO.customer_phone,
                  msgReportReady({
                    customerName: activeModalWO.customer_name,
                    orderNumber: activeModalWO.order_number,
                    workOrderToken: activeModalWO.share_token,
                  })
                );
                if (!url) return null;
                return (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Enviar Laudo Técnico no WhatsApp</span>
                  </a>
                );
              })()}

              {/* Ações Rápidas de Laudo e Assinatura */}
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSignatureModalWO(activeModalWO)}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs border border-emerald-200 flex items-center justify-center gap-1.5 transition"
                >
                  <PenTool className="w-3.5 h-3.5" /> Assinatura do Cliente
                </button>
                <Link
                  href={`/laudo?token=${activeModalWO.share_token}`}
                  target="_blank"
                  className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs border border-slate-200 flex items-center justify-center gap-1.5 transition"
                >
                  <FileText className="w-3.5 h-3.5" /> Ver Laudo / PDF
                </Link>
              </div>
            </div>

            {/* Formulário de Fotos ou Imprevisto */}
            <form onSubmit={handleEnviarEvento} className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  2. Fotos do Atendimento
                </span>
                {(() => {
                  const woEvs = events.filter((ev) => ev.work_order_id === activeModalWO.id);
                  const nAntes = woEvs.filter((ev) => ev.event_type === 'foto_antes').length;
                  const nDepois = woEvs.filter((ev) => ev.event_type === 'foto_depois').length;
                  return (
                    <div className="flex items-center gap-1.5 text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full ${nAntes > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        Antes: {nAntes}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full ${nDepois > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                        Depois: {nDepois}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {uploadFeedback && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold px-3 py-2.5 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{uploadFeedback}</span>
                </div>
              )}

              {/* Miniaturas já enviadas */}
              {(() => {
                const sentPhotos = events.filter(
                  (ev) => ev.work_order_id === activeModalWO.id && ev.media_urls && ev.media_urls.length > 0
                );
                if (sentPhotos.length === 0) return null;
                return (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {sentPhotos.map((ev) => (
                      <div key={ev.id} className="shrink-0 text-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ev.media_urls![0]}
                          alt={ev.title}
                          className="w-12 h-12 rounded-lg object-cover border border-slate-200"
                        />
                        <span className="text-[9px] font-bold text-slate-500 block mt-0.5">
                          {ev.event_type === 'foto_antes' ? 'Antes' : ev.event_type === 'foto_depois' ? 'Depois' : 'Extra'}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Seletor de Tipo */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold text-slate-600">
                <button
                  type="button"
                  onClick={() => {
                    setActionType('foto_antes');
                    setEventTitle('Foto de início / Antes');
                  }}
                  className={`py-2 rounded-lg transition ${
                    actionType === 'foto_antes' ? 'bg-white text-slate-900 shadow-sm' : ''
                  }`}
                >
                  Foto Antes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionType('foto_depois');
                    setEventTitle('Foto concluída / Depois');
                  }}
                  className={`py-2 rounded-lg transition ${
                    actionType === 'foto_depois' ? 'bg-white text-slate-900 shadow-sm' : ''
                  }`}
                >
                  Foto Depois
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionType('imprevisto_adicional');
                    setEventTitle('Serviço Adicional Não Orçado');
                  }}
                  className={`py-2 rounded-lg transition text-amber-800 ${
                    actionType === 'imprevisto_adicional' ? 'bg-amber-100 text-amber-900 shadow-sm' : ''
                  }`}
                >
                  ⚠️ Imprevisto
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Título do Registro
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Ex: Troca de capacitor, limpeza da serpentina..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Descrição Explicativa (Visível ao Cliente)
                </label>
                <textarea
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Explique o que foi verificado para dar total segurança ao cliente..."
                  rows={2}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 resize-none"
                />
              </div>

              {actionType === 'imprevisto_adicional' && (
                <div className="bg-amber-50 p-3.5 rounded-xl border border-amber-200 space-y-1">
                  <label className="text-xs font-bold text-amber-900 block">
                    Valor Adicional Cobrado (R$)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="0"
                    value={eventAmount}
                    onChange={(e) => setEventAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-sm font-bold text-amber-900 focus:outline-none"
                    required
                  />
                  <span className="text-[11px] text-amber-800 block">
                    O cliente receberá este valor para aprovar na tela do celular dele com 1 clique.
                  </span>
                </div>
              )}

              {/* Upload da Foto com Câmera ou Galeria */}
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1.5">
                  Anexar Foto da Ocorrência *
                </label>

                {/* Inputs invisíveis: um para câmera direta e outro para galeria */}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  ref={cameraInputRef}
                  className="hidden"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />
                <input
                  type="file"
                  accept="image/*"
                  ref={galleryInputRef}
                  className="hidden"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                />

                {!uploadFile ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="py-3 px-3 rounded-2xl bg-sky-50 hover:bg-sky-100 text-sky-850 font-bold text-xs border border-sky-200 flex flex-col items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
                    >
                      <Camera className="w-5 h-5 text-sky-600" />
                      <span>📸 Tirar Foto (Câmera)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="py-3 px-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-850 font-bold text-xs border border-emerald-200 flex flex-col items-center justify-center gap-1.5 transition active:scale-95 shadow-sm"
                    >
                      <ImageIcon className="w-5 h-5 text-emerald-600" />
                      <span>🖼️ Escolher da Galeria</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3 animate-in fade-in duration-200">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <div className="w-12 h-12 rounded-xl bg-slate-200 overflow-hidden shrink-0 border border-slate-300">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={URL.createObjectURL(uploadFile)}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="overflow-hidden">
                        <span className="text-xs font-bold text-slate-900 truncate block">
                          {uploadFile.name}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Foto selecionada e pronta
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelectedFile}
                      className="text-xs text-rose-600 hover:text-rose-700 font-bold px-2 py-1 rounded-lg hover:bg-rose-50 transition shrink-0"
                    >
                      Trocar Foto
                    </button>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3 px-4 rounded-xl font-bold text-sm text-white shadow-md transition flex items-center justify-center gap-2 cursor-pointer ${
                  actionType === 'imprevisto_adicional'
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : 'bg-sky-600 hover:bg-sky-500'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>
                      {actionType === 'imprevisto_adicional'
                        ? 'Enviar Notificação de Adicional ao Cliente'
                        : 'Salvar Foto na Linha do Tempo'}
                    </span>
                  </>
                )}
              </button>
            </form>

          </div>
        </div>
      )}
      {/* MODAL DE ASSINATURA DIGITAL DO CLIENTE */}
      {signatureModalWO && (
        <SignaturePadModal
          isOpen={!!signatureModalWO}
          onClose={() => setSignatureModalWO(null)}
          workOrderId={signatureModalWO.id}
          orderNumber={signatureModalWO.order_number}
          customerName={signatureModalWO.customer_name}
          onSuccess={() => {
            alert('✅ Atendimento concluído com sucesso e assinatura coletada! O Laudo Fotográfico com Garantia de 90 dias já está emitido.');
            setActiveModalWO((prev) => prev ? { ...prev, status: 'concluida' } : null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
