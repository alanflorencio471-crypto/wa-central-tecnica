'use client';

import React, { useRef, useState, useEffect } from 'react';
import { X, Eraser, CheckCircle2, ShieldCheck, PenTool, Loader2 } from 'lucide-react';

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrderId: string;
  orderNumber: string;
  customerName: string;
  onSuccess: (signatureUrl?: string) => void;
}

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

  const defaultChecklist = [
    { id: 'teste_operacao', label: 'Equipamento testado e operando nas funções padrão', checked: true },
    { id: 'estanqueidade', label: 'Estanqueidade e vácuo conforme boas práticas de refrigeração', checked: true },
    { id: 'dreno', label: 'Dreno testado sem vazamentos e com fluxo livre', checked: true },
    { id: 'acabamento', label: 'Tubulações isoladas e acabamento limpo no local', checked: true },
    { id: 'orientacoes', label: 'Orientações de uso entregues ao cliente', checked: true },
  ];

  const [checklist, setChecklist] = useState(defaultChecklist);

  useEffect(() => {
    if (isOpen) {
      setSignedBy(customerName || '');
      setHasSignature(false);
      setChecklist(defaultChecklist);
      // Aguarda montar o modal para resetar o canvas
      setTimeout(() => {
        initCanvas();
      }, 100);
    }
  }, [isOpen, customerName]);

  function initCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ajusta resolução do canvas para o tamanho exibido
    const rect = canvas.getBoundingClientRect();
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
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasSignature(true);
  }

  function draw(e: React.MouseEvent | React.TouchEvent) {
    if (!isDrawing) return;
    e.preventDefault();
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
    if (!signedBy.trim()) {
      alert('Por favor, informe o nome do responsável que está recebendo o serviço.');
      return;
    }

    if (!hasSignature) {
      alert('Por favor, colete a assinatura do cliente na tela para emitir o laudo com garantia.');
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
        const err = await res.json();
        alert(`Erro ao finalizar: ${err.error || 'Falha ao salvar assinatura'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao concluir a ordem de serviço.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 relative my-8 animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          type="button"
          disabled={isSubmitting}
          className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-600/30">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider block">
              Conclusão & Aceite do Cliente
            </span>
            <h2 className="text-xl font-black text-slate-900">
              {orderNumber} — Termo de Entrega
            </h2>
          </div>
        </div>

        <p className="text-xs text-slate-600 mb-5 leading-relaxed">
          Para ativar a <strong>Garantia Técnica W.A. de 90 dias</strong> e gerar o Laudo Fotográfico oficial em PDF, colete a assinatura do cliente abaixo.
        </p>

        {/* Checklist de Entrega */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-4 space-y-2.5">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">
            Checklist de Conformidade Técnica
          </span>
          {checklist.map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleChecklistItem(item.id)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 border-slate-300"
              />
              <span className={item.checked ? 'text-slate-900 font-medium' : 'text-slate-500'}>
                {item.label}
              </span>
            </label>
          ))}
        </div>

        {/* Nome do Responsável */}
        <div className="mb-4">
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Nome do Responsável pelo Recebimento *
          </label>
          <input
            type="text"
            value={signedBy}
            onChange={(e) => setSignedBy(e.target.value)}
            placeholder="Ex: Alan Florêncio / Sra. Mariana"
            className="w-full text-sm font-semibold px-4 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Área de Assinatura Touch */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-slate-700 uppercase flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-emerald-600" />
              Assinatura do Cliente na Tela *
            </label>
            <button
              type="button"
              onClick={clearCanvas}
              className="text-[11px] font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 transition"
            >
              <Eraser className="w-3 h-3" /> Limpar
            </button>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-2xl bg-white overflow-hidden touch-none relative">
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
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center text-slate-400 text-xs font-medium">
                Assine aqui com o dedo ou caneta touch ✍️
              </div>
            )}
          </div>
          <span className="text-[10px] text-slate-400 mt-1 block">
            A assinatura é criptografada e vinculada à data, hora e fotos do atendimento.
          </span>
        </div>

        {/* Observações finais */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Observações Técnicas Finais (Opcional)
          </label>
          <input
            type="text"
            value={technicianNotes}
            onChange={(e) => setTechnicianNotes(e.target.value)}
            placeholder="Ex: Disjuntor dedicado de 16A mantido. Controle com pilhas novas."
            className="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* Botão de Finalizar */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={handleFinalizar}
            disabled={isSubmitting}
            className="flex-1 py-3 px-4 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Concluindo...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Concluir e Assinar
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
