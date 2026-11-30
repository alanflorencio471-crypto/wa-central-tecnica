'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  CheckCircle2, 
  MessageSquare, 
  Copy, 
  Check, 
  Loader2, 
  ArrowRight, 
  CreditCard
} from 'lucide-react';

interface Props {
  quoteId: string;
  quoteNumber: string;
  shareToken?: string;
  status: string;
  total: number;
  totalPix: number;
  customerPhone?: string;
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
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [pixCopiado, setPixCopiado] = useState(false);
  const PIX_CHAVE = pixKey;

  async function handleAprovar() {
    if (status === 'Aprovado') return;
    setLoading(true);
    try {
      const res = await fetch('/manual/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId,
          status: 'Aprovado',
        }),
      });

      if (res.ok) {
        setStatus('Aprovado');
        const pill = document.getElementById('prop-status-pill');
        if (pill) {
          pill.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300';
          pill.innerText = 'Aprovado';
        }
      } else {
        alert('Não foi possível registrar automaticamente. Por favor, envie uma mensagem pelo WhatsApp.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão. Por favor, confirme pelo WhatsApp.');
    } finally {
      setLoading(false);
    }
  }

  function handleCopiarPix() {
    navigator.clipboard.writeText(PIX_CHAVE);
    setPixCopiado(true);
    setTimeout(() => setPixCopiado(false), 3000);
  }

  const whatsUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Olá! Estou com a proposta ${quoteNumber} em mãos e gostaria de agendar a data do atendimento.`
  )}`;

  const parcelado12x = (total / 12).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  // Corrigido: /acompanhar sem prefixo /manual duplicado pelo <Link>
  const liveTrackingUrl = shareToken ? `/acompanhar?token=${shareToken}` : null;

  return (
    <div className="mt-8 space-y-4 pt-6 border-t border-slate-100">
      {/* Informações de Pagamento Facilitado */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 text-xs text-slate-600 space-y-2.5">
        <div className="flex items-center justify-between font-bold text-slate-800 text-sm">
          <span className="flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-sky-600" />
            Condições de Pagamento
          </span>
          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[11px]">
            Pagamento Somente no Final
          </span>
        </div>
        <p className="text-slate-500 leading-relaxed">
          Você não paga nada antecipado. O pagamento é realizado diretamente ao técnico somente após o serviço concluído e testado.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 font-medium text-slate-700">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>PIX com Desconto:</span>
            <strong className="text-emerald-600 font-bold">
              {totalPix.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </strong>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between">
            <span>Cartão de Crédito:</span>
            <span className="text-slate-900 font-semibold">até 12x de ~{parcelado12x}</span>
          </div>
        </div>
      </div>

      {status === 'Aprovado' ? (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-300 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-700/20">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-black text-emerald-950 text-lg">Proposta Aprovada com Sucesso!</h3>
            <p className="text-xs text-emerald-800 mt-1 max-w-md mx-auto leading-relaxed">
              Nossa equipe técnica já reservou seu equipamento e horário prioritário. Em instantes entraremos em contato para confirmar a data.
            </p>
          </div>

          {liveTrackingUrl && (
            <div className="pt-2">
              <Link
                href={liveTrackingUrl}
                className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 rounded-xl bg-[#0B2545] hover:bg-[#102F59] text-white font-bold text-sm shadow-md transition"
              >
                <span>Acompanhar Atendimento em Tempo Real</span>
                <ArrowRight className="w-4 h-4 text-sky-400" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={handleAprovar}
          disabled={loading}
          className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-base sm:text-lg shadow-xl shadow-emerald-700/20 transition flex items-center justify-center gap-2.5 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Registrando sua Aprovação...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-6 h-6 text-emerald-200" />
              <span>Aprovar Este Orçamento</span>
            </>
          )}
        </button>
      )}

      {/* Ações Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={whatsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 border border-slate-200 shadow-sm"
        >
          <MessageSquare className="w-4 h-4 text-emerald-600" />
          <span>Falar no WhatsApp com o Técnico</span>
        </a>

        <button
          type="button"
          onClick={handleCopiarPix}
          className="py-3 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 border border-slate-200 shadow-sm cursor-pointer"
        >
          {pixCopiado ? (
            <>
              <Check className="w-4 h-4 text-emerald-600" />
              <span className="text-emerald-700 font-bold">Chave PIX Copiada!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 text-slate-400" />
              <span>Copiar Chave PIX (CNPJ)</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
