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
  CreditCard,
  Calendar,
  Clock,
  Sun,
  Sunset,
  Moon,
  MapPin,
  Send,
  CalendarCheck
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
  customerPhone,
  customerName = 'Cliente',
  customerCity = 'Indaiatuba',
  customerAddress = '',
  initialNotes = '',
  pixKey = '54.075.847/0001-64',
  pixReceiver = 'William Andrade Mata',
  whatsapp = '5519971011131',
}: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [loading, setLoading] = useState(false);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [pixCopiado, setPixCopiado] = useState(false);
  
  // Estados de Agendamento
  // Gera opções de dias úteis (próximos 5 dias)
  const today = new Date();
  const dateOptions = Array.from({ length: 5 }).map((_, i) => {
    const d = new Date();
    d.setDate(today.getDate() + (i + 1));
    const iso = d.toISOString().split('T')[0];
    const weekday = d.toLocaleDateString('pt-BR', { weekday: 'short' });
    const dayMonth = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return { iso, label: `${weekday.toUpperCase()}, ${dayMonth}` };
  });

  const [selectedDate, setSelectedDate] = useState<string>(dateOptions[0].iso);
  const [selectedPeriod, setSelectedPeriod] = useState<'manha' | 'tarde' | 'noite'>('tarde');
  const [addressNotes, setAddressNotes] = useState<string>(customerAddress || '');
  const [scheduleConfirmed, setScheduleConfirmed] = useState<boolean>(
    initialStatus === 'Aprovado' && initialNotes.includes('Agendamento')
  );

  const PIX_CHAVE = pixKey;

  // 1. Aprovação inicial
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
        alert('Não foi possível registrar automaticamente. Por favor, confirme pelo WhatsApp.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão. Por favor, confirme pelo WhatsApp.');
    } finally {
      setLoading(false);
    }
  }

  // 2. Confirmação do Agendamento e envio do WhatsApp
  async function handleConfirmSchedule() {
    setSavingSchedule(true);
    try {
      await fetch('/manual/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteId,
          status: 'Aprovado',
          scheduledDate: selectedDate,
          scheduledPeriod: selectedPeriod,
          accessNotes: addressNotes,
        }),
      });

      setScheduleConfirmed(true);

      // Dispara a mensagem no WhatsApp para o cliente e empresa ficarem sincronizados
      const periodName = selectedPeriod === 'manha' 
        ? 'Manhã (08:30 às 12:00)' 
        : selectedPeriod === 'noite' 
        ? 'Noite (Após 18h)' 
        : 'Tarde (13:00 às 17:30)';

      const formattedSelectedDate = selectedDate.split('-').reverse().join('/');

      const whatsMessage = `Olá, equipe da W.A. Climatização! ❄️
Acabei de APROVAR a proposta comercial #${quoteNumber} (R$ ${totalPix.toFixed(2)} no PIX).

📅 *Solicitação de Agendamento:*
• Data desejada: *${formattedSelectedDate}*
• Período: *${periodName}*
• Local: *${customerCity}*${addressNotes ? `\n• Endereço / Acesso: ${addressNotes}` : ''}

Por favor, confirmem se este horário está disponível na escala do técnico. Obrigado!`;

      const targetWaUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(whatsMessage)}`;
      window.open(targetWaUrl, '_blank');
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar agendamento.');
    } finally {
      setSavingSchedule(false);
    }
  }

  function handleCopiarPix() {
    navigator.clipboard.writeText(PIX_CHAVE);
    setPixCopiado(true);
    setTimeout(() => setPixCopiado(false), 3000);
  }

  const whatsDirectUrl = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    `Olá! Estou com a proposta ${quoteNumber} em mãos e gostaria de tirar uma dúvida sobre o orçamento.`
  )}`;

  const parcelado12x = (total / 12).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const liveTrackingUrl = shareToken ? `/acompanhar?token=${shareToken}` : null;

  return (
    <div className="mt-8 space-y-5 pt-6 border-t border-slate-100">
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

      {/* BLOCO PRINCIPAL: APROVAÇÃO OU AGENDAMENTO */}
      {status !== 'Aprovado' ? (
        // PASSO 1: BOTÃO DE APROVAÇÃO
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
      ) : scheduleConfirmed ? (
        // PASSO 3: COMPROVANTE DE AGENDAMENTO CONFIRMADO
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-300 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto shadow-md shadow-emerald-700/20">
            <CalendarCheck className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-black text-emerald-950 text-lg">Agendamento Pré-Confirmado!</h3>
            <p className="text-xs text-emerald-800 mt-1 max-w-md mx-auto leading-relaxed">
              Recebemos sua solicitação para <strong>{selectedDate.split('-').reverse().join('/')}</strong> no período da <strong>{selectedPeriod === 'manha' ? 'Manhã (08:30-12h)' : selectedPeriod === 'noite' ? 'Noite (após 18h)' : 'Tarde (13h-17:30)'}</strong>. Nossa equipe técnica já inseriu na escala.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              onClick={() => setScheduleConfirmed(false)}
              className="py-2.5 px-4 rounded-xl text-xs font-semibold bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 transition"
            >
              Alterar Data / Período
            </button>
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                `Olá, equipe W.A.! Gostaria de verificar meu agendamento da proposta #${quoteNumber} para ${selectedDate.split('-').reverse().join('/')}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 transition"
            >
              <MessageSquare className="w-4 h-4" /> Conversar no WhatsApp
            </a>
          </div>

          {liveTrackingUrl && (
            <div className="pt-2 border-t border-emerald-200/60">
              <Link
                href={liveTrackingUrl}
                className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-[#0B2545] hover:bg-[#102F59] text-white font-semibold text-xs shadow transition"
              >
                <span>Acompanhar Deslocamento da Van no Dia</span>
                <ArrowRight className="w-4 h-4 text-sky-400" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        // PASSO 2: SELETOR DE DATA E PERÍODO DE AGENDAMENTO (O TÉCNICO NÃO SAI IMEDIATAMENTE)
        <div className="p-5 sm:p-6 rounded-2xl bg-white border-2 border-emerald-500 shadow-lg space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 mb-1">
                <Check className="w-3 h-3" /> Orçamento Aprovado
              </div>
              <h3 className="font-bold text-slate-900 text-base">
                Escolha o melhor dia e horário para o atendimento
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nossa equipe não sai imediatamente. Selecione quando deseja receber o técnico:
              </p>
            </div>
          </div>

          {/* Seleção de Dias */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Data Desejada:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {dateOptions.map((opt) => (
                <button
                  key={opt.iso}
                  type="button"
                  onClick={() => setSelectedDate(opt.iso)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border text-center transition ${
                    selectedDate === opt.iso
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="pt-1 flex items-center gap-2">
              <span className="text-[11px] text-slate-400">Ou escolha outra data:</span>
              <input
                type="date"
                value={selectedDate}
                min={today.toISOString().split('T')[0]}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="text-xs px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-700 font-medium"
              />
            </div>
          </div>

          {/* Seleção de Período */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Período Preferencial:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setSelectedPeriod('manha')}
                className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  selectedPeriod === 'manha'
                    ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold ring-1 ring-amber-400'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                <div className="text-xs">
                  <span className="block font-semibold">Manhã</span>
                  <span className="text-[10px] text-slate-500">08:30 às 12:00</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPeriod('tarde')}
                className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  selectedPeriod === 'tarde'
                    ? 'bg-sky-50 border-sky-400 text-sky-950 font-bold ring-1 ring-sky-400'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Sunset className="w-4 h-4 text-sky-500 shrink-0" />
                <div className="text-xs">
                  <span className="block font-semibold">Tarde</span>
                  <span className="text-[10px] text-slate-500">13:00 às 17:30</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPeriod('noite')}
                className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                  selectedPeriod === 'noite'
                    ? 'bg-indigo-50 border-indigo-400 text-indigo-950 font-bold ring-1 ring-indigo-400'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Moon className="w-4 h-4 text-indigo-500 shrink-0" />
                <div className="text-xs">
                  <span className="block font-semibold">Noite</span>
                  <span className="text-[10px] text-slate-500">Após as 18:00</span>
                </div>
              </button>
            </div>
          </div>

          {/* Endereço / Ponto de Referência */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              Instruções de Acesso / Endereço (Opcional):
            </label>
            <input
              type="text"
              value={addressNotes}
              onChange={(e) => setAddressNotes(e.target.value)}
              placeholder="Ex: Rua, número, interfone, portaria ou horário exato..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Botão de Confirmação & Disparo do WhatsApp */}
          <button
            type="button"
            onClick={handleConfirmSchedule}
            disabled={savingSchedule}
            className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {savingSchedule ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Registrando Agendamento...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Confirmar Agendamento & Abrir no WhatsApp</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Ações Rápidas de Apoio */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={whatsDirectUrl}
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
