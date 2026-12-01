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
} from 'lucide-react';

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
}

export default function PropostaClientActions({
  quoteId,
  quoteNumber,
  shareToken,
  status: initialStatus,
  total,
  totalPix,
  pixKey = '54.075.847/0001-64',
  pixReceiver = 'William Andrade Mata',
  whatsapp = '5519971011131',
}: Props) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);

  async function handleAprovar() {
    if (status === 'Aprovado') {
      if (shareToken) router.push(`/agendar?token=${shareToken}`);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/manual/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, status: 'Aprovado' }),
      });

      if (res.ok) {
        setStatus('Aprovado');
        const pill = document.getElementById('prop-status-pill');
        if (pill) {
          pill.className =
            'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300';
          pill.innerText = 'Aprovado';
        }
        if (shareToken) {
          router.push(`/agendar?token=${shareToken}`);
        }
      } else {
        alert('Não foi possível registrar automaticamente. Por favor, confirme pelo WhatsApp.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão. Por favor, confirme pelo WhatsApp.');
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
    <div className="mt-8 space-y-5 pt-6 border-t border-slate-100">
      {/* Condições de Pagamento */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 text-xs text-slate-600 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-800 text-sm">
          <span className="flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-sky-600" />
            Condições de Pagamento
          </span>
          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px]">
            Sinal 20% + 80% na Entrega
          </span>
        </div>
        <p className="text-slate-500 leading-relaxed">
          Pagamento facilitado: <strong className="text-slate-700">sinal de 20% na aprovação</strong> para reserva de agenda e materiais, e os <strong className="text-slate-700">80% restantes na entrega</strong> após o serviço concluído e testado.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-medium text-slate-700">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>Sinal (20% no PIX):</span>
            <strong className="text-sky-700 font-bold">
              {sinal20.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>Na Entrega (80%):</span>
            <strong className="text-emerald-700 font-bold">
              {restante80.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>Total à vista no PIX:</span>
            <strong className="text-emerald-600 font-bold">
              {basePix.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>Cartão de Crédito:</span>
            <span className="text-slate-900 font-semibold">até 12x de ~{parcelado12x}</span>
          </div>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span>
            <strong>Chave PIX (CNPJ):</strong> <span className="font-mono text-slate-900 select-all">{pixKey}</span>
          </span>
          <span className="text-[11px] text-slate-500">Favorecido: {pixReceiver}</span>
        </div>
      </div>

      {/* Ação Principal */}
      {status !== 'Aprovado' ? (
        <button
          type="button"
          onClick={handleAprovar}
          disabled={loading}
          className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-base sm:text-lg shadow-xl shadow-emerald-700/20 transition flex items-center justify-center gap-2.5 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Aprovando e abrindo agenda...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-6 h-6 text-emerald-200" />
              <span>Aprovar e Escolher Data do Atendimento</span>
            </>
          )}
        </button>
      ) : (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
          <div className="inline-flex items-center gap-2 text-emerald-900 font-bold text-base">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Orçamento Aprovado!</span>
          </div>
          <p className="text-xs text-emerald-800">
            Agora escolha o melhor dia e período para receber nossa equipe técnica.
          </p>
          {shareToken && (
            <Link
              href={`/agendar?token=${shareToken}`}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition inline-flex items-center justify-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>Escolher Dia e Horário</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      )}

      {/* Ação de Apoio */}
      <a
        href={whatsDirectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 border border-slate-200 shadow-sm"
      >
        <MessageSquare className="w-4 h-4 text-emerald-600" />
        <span>Falar no WhatsApp com o Técnico</span>
      </a>
    </div>
  );
}
