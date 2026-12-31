'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  MessageSquare,
  Loader2,
  ArrowRight,
  CreditCard,
  Calendar,
  Copy,
  Check,
} from 'lucide-react';
import { InlineAlert } from '@/components/ui/InlineAlert';

interface Props {
  quoteId: string;
  quoteNumber: string;
  shareToken?: string;
  status: string;
  total: number;
  totalPix: number;
  customerPhone?: string;
  customerName?: string;
  customerCity?: string;
  customerAddress?: string;
  initialNotes?: string;
  pixKey?: string;
  pixReceiver?: string;
  whatsapp?: string;
  paymentToArrange?: boolean;
}

export default function PropostaClientActions({
  quoteId,
  quoteNumber,
  shareToken,
  status: initialStatus,
  total,
  totalPix,
  pixKey = '',
  pixReceiver = '',
  whatsapp = '',
  paymentToArrange = false,
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [copiedPix, setCopiedPix] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleCopyPix() {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2200);
    } catch {
      setErrorMsg('Não foi possível copiar automaticamente. Selecione a chave PIX manualmente.');
    }
  }

  async function handleAprovar() {
    if (status === 'Aprovado') {
      if (shareToken) router.push(`/agendar?token=${shareToken}`);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, shareToken, status: 'Aprovado' }),
      });

      if (res.ok) {
        setStatus('Aprovado');
        if (shareToken) {
          router.push(`/agendar?token=${shareToken}`);
        }
      } else {
        setErrorMsg('Não foi possível registrar automaticamente. Por favor, confirme pelo WhatsApp.');
      }
    } catch {
      setErrorMsg('Erro de conexão. Por favor, confirme pelo WhatsApp.');
    } finally {
      setLoading(false);
    }
  }

  const whatsDirectUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Olá! Estou com a proposta ${quoteNumber} em mãos e gostaria de tirar uma dúvida.`
  )}`;

  const basePix = totalPix > 0 ? totalPix : total;
  const sinal20 = basePix * 0.2;
  const restante80 = basePix * 0.8;
  const parcelado12x = (total / 12).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  return (
    <div className="mt-6 space-y-4 pt-5 border-t border-slate-200">
      {errorMsg && (
        <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </InlineAlert>
      )}

      {/* Condições de Pagamento limpas */}
      {paymentToArrange ? (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex items-center justify-between gap-3">
          <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-slate-500" />
            Condições de Pagamento
          </span>
          <span className="text-slate-800 bg-white border border-slate-200 px-3 py-1 rounded-full text-xs font-semibold">
            A combinar
          </span>
        </div>
      ) : (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-slate-500" />
            Condições de Pagamento
          </span>
          <span className="text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px] font-medium">
            20% Sinal + 80% na Entrega
          </span>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 divide-y divide-slate-100">
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Sinal na aprovação (20% PIX)</span>
            <strong className="text-slate-900">
              {sinal20.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Restante após entrega testada (80%)</span>
            <strong className="text-slate-900">
              {restante80.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-slate-600">Cartão de crédito</span>
            <strong className="text-slate-900">até 12x de ~{parcelado12x}</strong>
          </div>
        </div>

        <div className="bg-white p-3 rounded-lg border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] text-slate-500 block">Chave PIX (CNPJ) • {pixReceiver}</span>
            <span className="font-mono text-xs font-semibold text-slate-900 select-all">{pixKey}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyPix}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-medium shrink-0 transition"
          >
            {copiedPix ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" /> Copiado!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" /> Copiar PIX
              </>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Ação Principal */}
      {status !== 'Aprovado' ? (
        <button
          type="button"
          onClick={handleAprovar}
          disabled={loading}
          className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm sm:text-base transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Aprovando e abrindo agenda...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span className="text-center">Aprovar e Escolher Data</span>
            </>
          )}
        </button>
      ) : (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Proposta Aprovada!
          </div>
          {shareToken && (
            <div>
              <Link
                href={`/agendar?token=${shareToken}`}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs transition"
              >
                <Calendar className="w-4 h-4" /> Escolher ou Ver Data Agendada <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      <a
        href={whatsDirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs flex items-center justify-center gap-2 transition"
      >
        <MessageSquare className="w-4 h-4 text-emerald-600" />
        <span>Tirar dúvida no WhatsApp</span>
      </a>
    </div>
  );
}
