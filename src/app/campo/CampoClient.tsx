'use client';

import { useRef, useState } from 'react';
import {
  Truck,
  Wrench,
  CheckCircle2,
  Camera,
  Image as ImageIcon,
  AlertTriangle,
  Loader2,
  MapPin,
  Clock,
  FileText,
  Eraser,
  X,
} from 'lucide-react';
import { compressImage } from '@/lib/image-compress';

interface WorkOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_address?: string;
  customer_city?: string;
  equipment_brand?: string;
  equipment_model?: string;
  service_type?: string;
  status: string;
  scheduled_for?: string;
  technician_notes?: string;
  total_service?: number | null;
}

interface WoEvent {
  id: string;
  event_type: string;
  title?: string;
  description?: string;
  media_urls?: string[];
  additional_amount?: number;
  created_at: string;
}

interface ApprovedQuote {
  id: string;
  quote_number: string;
  service_type?: string | null;
  equipment_brand?: string | null;
  equipment_model?: string | null;
  equipment_btus?: string | null;
  items?: any[];
  total?: number | null;
  total_pix?: number | null;
  notes?: string | null;
}

interface Props {
  workOrder: WorkOrder;
  initialEvents: WoEvent[];
  approvedQuote?: ApprovedQuote | null;
  token: string;
  companyName: string;
  primaryColor: string;
}

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pendente: { label: 'Pendente', cls: 'bg-slate-100 text-slate-700' },
  em_deslocamento: { label: 'A Caminho', cls: 'bg-sky-100 text-sky-800' },
  em_andamento: { label: 'Em Execução', cls: 'bg-amber-100 text-amber-800' },
  aguardando_aprovacao: { label: 'Aguardando Aprovação', cls: 'bg-violet-100 text-violet-800' },
  concluida: { label: 'Concluída', cls: 'bg-emerald-100 text-emerald-800' },
};

export function CampoClient({
  workOrder,
  initialEvents,
  approvedQuote = null,
  token,
  companyName,
  primaryColor,
}: Props) {
  const [status, setStatus] = useState(workOrder.status);
  const [events, setEvents] = useState<WoEvent[]>(initialEvents);
  const [photoStage, setPhotoStage] = useState<'foto_antes' | 'foto_depois'>('foto_antes');
  const [caption, setCaption] = useState('');
  const [busyStatus, setBusyStatus] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Imprevisto
  const [showImprevisto, setShowImprevisto] = useState(false);
  const [impDesc, setImpDesc] = useState('');
  const [impAmount, setImpAmount] = useState('');
  const [impBusy, setImpBusy] = useState(false);

  // Assinatura / Conclusão
  const [showFinish, setShowFinish] = useState(false);
  const [signedBy, setSignedBy] = useState('');
  const [finalNotes, setFinalNotes] = useState('');
  const [finishing, setFinishing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasDrawnRef = useRef(false);

  const cameraRef = useRef<HTMLInputElement | null>(null);
  const galleryRef = useRef<HTMLInputElement | null>(null);

  async function updateStatus(next: string) {
    setBusyStatus(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/work-orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: workOrder.id,
          workOrderToken: token,
          status: next,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'Erro ao atualizar status.' });
      } else {
        setStatus(next);
        setFeedback({
          type: 'ok',
          text: `Status atualizado para "${STATUS_LABEL[next]?.label || next}"!`,
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Erro de conexão. Tente novamente.' });
    } finally {
      setBusyStatus(false);
    }
  }

  async function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setFeedback(null);
    let okCount = 0;

    const existingStageCount = events.filter((e) => e.event_type === photoStage).length;

    for (let i = 0; i < list.length; i++) {
      setUploadProgress(`Enviando foto ${i + 1} de ${list.length}...`);
      const seqNum = existingStageCount + i + 1;
      try {
        const compressed = await compressImage(list[i]);
        const fd = new FormData();
        fd.append('workOrderId', workOrder.id);
        fd.append('workOrderToken', token);
        fd.append('eventType', photoStage);
        fd.append(
          'title',
          caption.trim()
            ? list.length > 1
              ? `${caption.trim()} (${i + 1}/${list.length})`
              : caption.trim()
            : photoStage === 'foto_antes'
            ? `Foto Antes #${seqNum}`
            : `Foto Depois #${seqNum}`
        );
        fd.append('description', caption.trim());
        fd.append('file', compressed);

        const res = await fetch('/api/work-orders/upload', {
          method: 'POST',
          body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.event) {
          setEvents((prev) => [...prev, data.event]);
          okCount += 1;
        } else {
          setFeedback({
            type: 'err',
            text: data?.error || `Falha ao enviar foto ${i + 1}.`,
          });
        }
      } catch {
        setFeedback({ type: 'err', text: `Erro de conexão na foto ${i + 1}.` });
      }
    }

    setUploadProgress(null);
    if (cameraRef.current) cameraRef.current.value = '';
    if (galleryRef.current) galleryRef.current.value = '';
    setCaption('');

    if (okCount > 0) {
      setFeedback({
        type: 'ok',
        text: `${okCount} foto(s) ${photoStage === 'foto_antes' ? 'ANTES' : 'DEPOIS'} salva(s) na OS!`,
      });
    }
  }

  async function handleSaveImprevisto(e: React.FormEvent) {
    e.preventDefault();
    if (!impDesc.trim()) return;
    setImpBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('workOrderId', workOrder.id);
      fd.append('workOrderToken', token);
      fd.append('eventType', 'imprevisto_adicional');
      fd.append('title', 'Imprevisto / Serviço Adicional');
      fd.append('description', impDesc.trim());
      fd.append('additionalAmount', String(Number(impAmount.replace(',', '.')) || 0));

      const res = await fetch('/api/work-orders/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.event) {
        setEvents((prev) => [...prev, data.event]);
        setImpDesc('');
        setImpAmount('');
        setShowImprevisto(false);
        setFeedback({ type: 'ok', text: 'Imprevisto registrado na OS!' });
      } else {
        setFeedback({ type: 'err', text: data?.error || 'Erro ao registrar imprevisto.' });
      }
    } finally {
      setImpBusy(false);
    }
  }

  // Canvas assinatura touch + mouse
  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    hasDrawnRef.current = true;
    const { x, y } = getPoint(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function onPointerUp() {
    drawingRef.current = false;
  }

  function clearSignature() {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    hasDrawnRef.current = false;
  }

  async function handleFinishOrder(e: React.FormEvent) {
    e.preventDefault();
    setFinishing(true);
    setFeedback(null);
    try {
      const signature =
        hasDrawnRef.current && canvasRef.current
          ? canvasRef.current.toDataURL('image/png')
          : undefined;
      const res = await fetch('/api/work-orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId: workOrder.id,
          workOrderToken: token,
          status: 'concluida',
          signedBy: signedBy.trim() || undefined,
          signature,
          technicianNotes: finalNotes.trim()
            ? `${workOrder.technician_notes || ''}\n[Conclusão em campo]: ${finalNotes.trim()}`.trim()
            : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'err', text: data?.error || 'Erro ao concluir OS.' });
      } else {
        setStatus('concluida');
        setShowFinish(false);
        setFeedback({ type: 'ok', text: 'Ordem de Serviço concluída e assinada com sucesso!' });
      }
    } finally {
      setFinishing(false);
    }
  }

  const fotosAntes = events.filter((e) => e.event_type === 'foto_antes');
  const fotosDepois = events.filter((e) => e.event_type === 'foto_depois');
  const stBadge = STATUS_LABEL[status] || STATUS_LABEL.pendente;

  return (
    <div className="min-h-screen bg-slate-100 pb-10">
      {/* Cabeçalho compacto da OS */}
      <header className="px-4 py-4 text-white shadow-sm" style={{ backgroundColor: primaryColor }}>
        <div className="max-w-xl mx-auto flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
              {companyName} · Atendimento em Campo
            </p>
            <h1 className="text-base font-bold leading-snug mt-0.5">
              {workOrder.order_number} · {workOrder.customer_name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/85 mt-1">
              {workOrder.customer_city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {workOrder.customer_city}
                </span>
              )}
              {workOrder.scheduled_for && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />{' '}
                  {new Date(workOrder.scheduled_for).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>
          <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${stBadge.cls}`}>
            {stBadge.label}
          </span>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 pt-4 space-y-4">
        {feedback && (
          <div
            className={`rounded-xl px-4 py-3 text-xs font-semibold flex items-center justify-between border ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 0. Dados da Instalação & Escopo Original Aprovado */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Dados da Visita & Escopo Aprovado
            </p>
            {approvedQuote?.quote_number && (
              <span className="font-mono text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Proposta {approvedQuote.quote_number}
              </span>
            )}
          </div>

          {/* Endereço da instalação + Contato */}
          <div className="space-y-2">
            {(workOrder.customer_address || workOrder.customer_city) && (
              <div className="flex items-start justify-between gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                    Endereço da instalação
                  </span>
                  <span className="font-semibold text-slate-900 block mt-0.5">
                    {workOrder.customer_address || 'Endereço não informado'}
                    {workOrder.customer_city ? ` · ${workOrder.customer_city}` : ''}
                  </span>
                </div>
                {workOrder.customer_address && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${workOrder.customer_address} ${workOrder.customer_city || ''}`.trim()
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-sky-600 text-white font-semibold text-[11px]"
                  >
                    Maps
                  </a>
                )}
              </div>
            )}

            {workOrder.customer_phone && (
              <div className="flex items-center justify-between gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-200/70">
                <div className="min-w-0">
                  <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                    Contato do cliente
                  </span>
                  <span className="font-semibold text-slate-900">{workOrder.customer_phone}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={`tel:${workOrder.customer_phone.replace(/\D/g, '')}`}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold text-[11px]"
                  >
                    Ligar
                  </a>
                  <a
                    href={`https://wa.me/55${workOrder.customer_phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-[11px]"
                  >
                    WhatsApp
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Serviço & Equipamento */}
          {(workOrder.service_type || workOrder.equipment_brand || workOrder.equipment_model) && (
            <div className="border-t border-slate-100 pt-2.5">
              <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                Serviço & Equipamento
              </span>
              <p className="font-semibold text-slate-900 mt-0.5">
                {workOrder.service_type || 'Atendimento técnico'}
                {workOrder.equipment_brand ? ` · ${workOrder.equipment_brand}` : ''}
                {workOrder.equipment_model ? ` · ${workOrder.equipment_model}` : ''}
                {approvedQuote?.equipment_btus ? ` (${approvedQuote.equipment_btus} BTUs)` : ''}
              </p>
            </div>
          )}

          {/* Itens Originais Aprovados + Condições */}
          {approvedQuote && Array.isArray(approvedQuote.items) && approvedQuote.items.length > 0 && (
            <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
              <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                Escopo Original Aprovado (preservado)
              </span>
              <ul className="space-y-1">
                {approvedQuote.items.map((it: any, idx: number) => (
                  <li key={idx} className="flex items-start justify-between gap-2 text-slate-700">
                    <span>
                      • {it.qtd || it.quantity || 1}x {it.desc || it.description || 'Serviço'}
                    </span>
                    {Number(workOrder.total_service || 0) > 0 && Number(it.total || 0) > 0 && (
                      <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                        {Number(it.total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {Number(workOrder.total_service || 0) > 0 && Number(approvedQuote.total || 0) > 0 && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-emerald-950">
                  <span>
                    Total aprovado:{' '}
                    <strong>
                      {Number(approvedQuote.total).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </strong>
                  </span>
                  <span className="text-emerald-800">Condição: 20% sinal + 80% na entrega</span>
                </div>
              )}
            </div>
          )}

          {/* Notas / Instruções de acesso */}
          {workOrder.technician_notes && (
            <div className="border-t border-slate-100 pt-2.5">
              <span className="text-[10px] font-semibold uppercase text-slate-500 block">
                Instruções & Observações
              </span>
              <p className="text-slate-700 whitespace-pre-line mt-0.5 leading-relaxed">
                {workOrder.technician_notes}
              </p>
            </div>
          )}
        </div>

        {/* 1. Botões grandes de Status */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            1. Etapa do Atendimento
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={busyStatus}
              onClick={() => updateStatus('em_deslocamento')}
              className={`py-3 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                status === 'em_deslocamento'
                  ? 'bg-sky-600 text-white border-sky-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Truck className="w-5 h-5" />
              A Caminho
            </button>
            <button
              type="button"
              disabled={busyStatus}
              onClick={() => updateStatus('em_andamento')}
              className={`py-3 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                status === 'em_andamento'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Wrench className="w-5 h-5" />
              Em Execução
            </button>
            <button
              type="button"
              disabled={busyStatus}
              onClick={() => setShowFinish(true)}
              className={`py-3 px-2 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                status === 'concluida'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              {status === 'concluida' ? 'Concluída' : 'Concluir'}
            </button>
          </div>
        </div>

        {/* 2. Fotos (suporta MÚLTIPLAS fotos de uma vez!) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              2. Fotos do Serviço (pode enviar várias!)
            </p>
            <span className="text-[11px] text-slate-500 font-semibold">
              Antes: {fotosAntes.length} · Depois: {fotosDepois.length}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPhotoStage('foto_antes')}
              className={`py-2 rounded-lg transition ${
                photoStage === 'foto_antes' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              1. Fotos ANTES ({fotosAntes.length})
            </button>
            <button
              type="button"
              onClick={() => setPhotoStage('foto_depois')}
              className={`py-2 rounded-lg transition ${
                photoStage === 'foto_depois' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              2. Fotos DEPOIS ({fotosDepois.length})
            </button>
          </div>

          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Legenda opcional (ex.: Piso Teto 01 — Sala Reunião)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
          />

          {/* Inputs ocultos: Câmera + Galeria MÚLTIPLA */}
          <input
            ref={cameraRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={Boolean(uploadProgress)}
              onClick={() => cameraRef.current?.click()}
              className="py-3.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Camera className="w-4 h-4" /> Tirar Foto
            </button>
            <button
              type="button"
              disabled={Boolean(uploadProgress)}
              onClick={() => galleryRef.current?.click()}
              className="py-3.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4" /> Galeria (Várias)
            </button>
          </div>

          {uploadProgress && (
            <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900 flex items-center gap-2 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin" /> {uploadProgress}
            </div>
          )}

          {/* Miniaturas das fotos já salvas */}
          {(photoStage === 'foto_antes' ? fotosAntes : fotosDepois).length > 0 && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(photoStage === 'foto_antes' ? fotosAntes : fotosDepois).map((ev) => {
                const url = ev.media_urls?.[0];
                if (!url) return null;
                return (
                  <a
                    key={ev.id}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block rounded-lg overflow-hidden border border-slate-200 bg-slate-50"
                  >
                    <img
                      src={url}
                      alt={ev.title || 'Foto OS'}
                      className="w-full h-24 object-cover"
                    />
                    <p className="text-[10px] text-slate-600 px-1.5 py-1 truncate">
                      {ev.title || 'Foto salva'}
                    </p>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Imprevisto / Observação */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              3. Imprevisto / Adicional
            </p>
            <button
              type="button"
              onClick={() => setShowImprevisto((v) => !v)}
              className="text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-1"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              {showImprevisto ? 'Fechar' : '+ Registrar Imprevisto'}
            </button>
          </div>

          {showImprevisto && (
            <form onSubmit={handleSaveImprevisto} className="space-y-2.5 pt-1">
              <textarea
                required
                rows={2}
                value={impDesc}
                onChange={(e) => setImpDesc(e.target.value)}
                placeholder="Descreva o problema encontrado ou peça necessária..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.01"
                value={impAmount}
                onChange={(e) => setImpAmount(e.target.value)}
                placeholder="Valor adicional R$ (opcional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={impBusy}
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
              >
                {impBusy ? 'Salvando...' : 'Salvar Imprevisto na OS'}
              </button>
            </form>
          )}
        </div>

        {/* 4. Escopo e Notas da OS */}
        {workOrder.technician_notes && (
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5" /> Escopo & Orientações da OS
            </p>
            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
              {workOrder.technician_notes}
            </p>
          </div>
        )}
      </div>

      {/* Modal Concluir & Assinar */}
      {showFinish && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-emerald-700 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Concluir & Colher Assinatura</h3>
              <button type="button" onClick={() => setShowFinish(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleFinishOrder} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Nome de quem acompanhou (Cliente)
                </label>
                <input
                  value={signedBy}
                  onChange={(e) => setSignedBy(e.target.value)}
                  placeholder="Ex.: Responsável local da PGL"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Assinatura na tela</label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="text-[11px] text-slate-500 hover:text-slate-800 inline-flex items-center gap-1"
                  >
                    <Eraser className="w-3 h-3" /> Limpar
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={400}
                  height={140}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerLeave={onPointerUp}
                  className="w-full h-36 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 touch-none"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Observação final (opcional)
                </label>
                <textarea
                  rows={2}
                  value={finalNotes}
                  onChange={(e) => setFinalNotes(e.target.value)}
                  placeholder="Ex.: Todas as 7 máquinas higienizadas e testadas OK."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={finishing}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                {finishing && <Loader2 className="w-4 h-4 animate-spin" />}
                Finalizar Atendimento
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
