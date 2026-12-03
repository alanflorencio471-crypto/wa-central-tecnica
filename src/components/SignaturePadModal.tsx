'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Eraser, CheckCircle2, PenTool, Loader2 } from 'lucide-react';
import { ModalShell } from '@/components/ui/ModalShell';
import { InlineAlert } from '@/components/ui/InlineAlert';

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrderId: string;
  orderNumber: string;
  customerName: string;
  onSuccess: (signatureUrl?: string) => void;
}

const DEFAULT_CHECKLIST = [
  { id: 'teste_operacao', label: 'Equipamento testado e operando nas funções padrão', checked: true },
  { id: 'estanqueidade', label: 'Estanqueidade e vácuo conforme boas práticas de refrigeração', checked: true },
  { id: 'dreno', label: 'Dreno testado sem vazamentos e com fluxo livre', checked: true },
  { id: 'acabamento', label: 'Tubulações isoladas e acabamento limpo no local', checked: true },
  { id: 'orientacoes', label: 'Orientações de uso entregues ao cliente', checked: true },
];

export function SignaturePadModal({
  isOpen,
  onClose,
  workOrderId,
  orderNumber,
  customerName,
  onSuccess,
}: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);
  const [signedBy, setSignedBy] = useState(customerName || '');
  const [technicianNotes, setTechnicianNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checklist, setChecklist] = useState(DEFAULT_CHECKLIST);

  useEffect(() => {
    if (isOpen) {
      setSignedBy(customerName || '');
      setTechnicianNotes('');
      setHasSignature(false);
      setErrorMsg(null);
      setChecklist(DEFAULT_CHECKLIST.map((item) => ({ ...item })));
      const timer = setTimeout(() => {
        initCanvas();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen, customerName]);

  function initCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    ctx.scale(2, 2);

    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
  }

  function getCanvasPos(e: React.MouseEvent | React.TouchEvent) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();

    if ('touches' in e && e.touches.length > 0) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    }
    const mouseEvent = e as React.MouseEvent;
    return {
      x: mouseEvent.clientX - rect.left,
      y: mouseEvent.clientY - rect.top,
    };
  }

  function startDrawing(e: React.MouseEvent | React.TouchEvent) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
    setErrorMsg(null);
  }

  function draw(e: React.MouseEvent | React.TouchEvent) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);
    setHasSignature(false);
  }

  function toggleChecklistItem(id: string) {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  }

  async function handleFinalizar() {
    setErrorMsg(null);
    if (!signedBy.trim()) {
      setErrorMsg('Informe o nome do responsável que está recebendo o serviço.');
      return;
    }

    if (!hasSignature) {
      setErrorMsg('Colete a assinatura do cliente no quadro abaixo para concluir a OS.');
      return;
    }

    const canvas = canvasRef.current;
    const signatureDataUrl = canvas ? canvas.toDataURL('image/png') : '';

    setIsSubmitting(true);
    try {
      const res = await fetch('/manual/api/work-orders/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workOrderId,
          status: 'concluida',
          signature: signatureDataUrl,
          signedBy: signedBy.trim(),
          technicianNotes: technicianNotes.trim(),
          checklist: {
            items: checklist,
            signed_by: signedBy.trim(),
          },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        onSuccess(data.signatureUrl);
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
        setErrorMsg(err.error || 'Falha ao salvar assinatura.');
      }
    } catch {
      setErrorMsg('Erro de conexão ao concluir a ordem de serviço.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const checkedCount = checklist.filter((i) => i.checked).length;
  const canSubmit = Boolean(signedBy.trim() && hasSignature && !isSubmitting);

  return (
    <ModalShell
      open={isOpen}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
      title={`${orderNumber} — Termo de Entrega`}
      subtitle="Ativa a garantia técnica de 90 dias e libera o laudo fotográfico em PDF."
      maxWidth="lg"
      zIndexClass="z-[60]"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={handleFinalizar}
            disabled={!canSubmit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition disabled:opacity-40"
          >
            {isSubmitting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            {isSubmitting ? 'Concluindo...' : 'Concluir e Assinar'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {errorMsg && (
          <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
            {errorMsg}
          </InlineAlert>
        )}

        {/* Checklist de Entrega */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Checklist de Conformidade Técnica
            </span>
            <span className="text-[11px] font-medium text-slate-500">
              {checkedCount}/{checklist.length} verificados
            </span>
          </div>
          <div className="space-y-1.5">
            {checklist.map((item) => (
              <label
                key={item.id}
                className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => toggleChecklistItem(item.id)}
                  className="mt-0.5 rounded text-sky-600 focus:ring-sky-500 w-4 h-4 border-slate-300"
                />
                <span className={item.checked ? 'text-slate-900' : 'text-slate-500'}>
                  {item.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Nome do Responsável */}
        <div>
          <label htmlFor="sig-signed-by" className="block text-xs font-medium text-slate-700 mb-1">
            Nome do responsável pelo recebimento <span className="text-rose-500">*</span>
          </label>
          <input
            id="sig-signed-by"
            type="text"
            value={signedBy}
            onChange={(e) => setSignedBy(e.target.value)}
            placeholder="Ex: Alan Florêncio / Sra. Mariana"
            className="w-full h-9 text-xs font-medium px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        {/* Área de Assinatura Touch */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-slate-500" />
              Assinatura do cliente <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={clearCanvas}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
            >
              <Eraser className="w-3 h-3" /> Limpar
            </button>
          </div>
          <div className="relative rounded-xl border border-dashed border-slate-300 bg-white overflow-hidden touch-none">
            <canvas
              ref={canvasRef}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              className="w-full h-36 cursor-crosshair block"
            />
            {!hasSignature && (
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                Assine aqui com o dedo ou mouse
              </span>
            )}
          </div>
        </div>

        {/* Observações Finais */}
        <div>
          <label htmlFor="sig-notes" className="block text-xs font-medium text-slate-700 mb-1">
            Observações técnicas finais (opcional)
          </label>
          <input
            id="sig-notes"
            type="text"
            value={technicianNotes}
            onChange={(e) => setTechnicianNotes(e.target.value)}
            placeholder="Ex: Pressão estabilizada em 125 PSI, superaquecimento ok"
            className="w-full h-9 text-xs px-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>
      </div>
    </ModalShell>
  );
}
