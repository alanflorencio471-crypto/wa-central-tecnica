'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  Sun,
  Sunset,
  Moon,
  MapPin,
  Loader2,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  PERIODS,
  EXACT_TIME_SLOTS,
  PeriodId,
  DaySlots,
  formatDateShort,
  formatDateLong,
  fromScheduledIso,
  periodFromTime,
  periodInfo,
  SLOT_CAPACITY,
} from '@/lib/agenda';
import { msgClientBooked } from '@/lib/whatsapp-messages';

interface PublicOrg {
  company_name: string;
  whatsapp: string;
  logo_url: string | null;
  primary_color: string;
  segment: string | null;
}

const PERIOD_ICON: Record<PeriodId, any> = { manha: Sun, tarde: Sunset, noite: Moon };

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function waDigits(raw?: string | null) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  return d.startsWith('55') ? d : `55${d}`;
}

export default function AgendarClient({ token }: { token: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<any>(null);
  const [workOrder, setWorkOrder] = useState<any>(null);
  const [org, setOrg] = useState<PublicOrg | null>(null);
  const [slots, setSlots] = useState<DaySlots[]>([]);
  const [bookedTimes, setBookedTimes] = useState<Record<string, string[]>>({});
  const [editing, setEditing] = useState(false);

  const [date, setDate] = useState<string>('');
  const [period, setPeriod] = useState<PeriodId | ''>('');
  const [exactTime, setExactTime] = useState<string>('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/agenda?token=${encodeURIComponent(token)}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível carregar a agenda.');
      setQuote(json.quote);
      setWorkOrder(json.workOrder);
      setOrg(json.org || null);
      setSlots(json.slots || []);
      setBookedTimes(json.bookedTimes || {});
      setAddress(json.workOrder?.customer_address || json.quote?.customer_address || '');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) load();
    else {
      setLoading(false);
      setError('Link de agendamento inválido.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const selectedDay = useMemo(() => slots.find((d) => d.date === date), [slots, date]);
  const scheduled = fromScheduledIso(workOrder?.scheduled_for);
  const showConfirmation = !!scheduled && !editing;

  const isExactTimeSegment =
    org?.segment === 'educacao' || org?.segment === 'saude_estetica';

  async function handleConfirm() {
    const effectivePeriod = isExactTimeSegment && exactTime ? periodFromTime(exactTime) : period;
    if (!date || (!effectivePeriod && !exactTime)) return;
    if (!address.trim()) {
      setSaveError('Informe o endereço completo do atendimento antes de confirmar.');
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/public/agenda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          date,
          period: effectivePeriod,
          exactTime: isExactTimeSegment ? exactTime : undefined,
          address: address.trim(),
          source: 'cliente',
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Não foi possível agendar.');
      setWorkOrder(json.workOrder);
      setEditing(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      setSaveError(e.message || 'Não foi possível confirmar o agendamento.');
    } finally {
      setSaving(false);
    }
  }

  const companyName = org?.company_name || '';
  const companyWa = waDigits(org?.whatsapp);
  const isHvac = org?.segment === 'climatizacao';
  const brandColor = org?.primary_color || '#0B2545';
  const waHref = (text: string) =>
    companyWa
      ? `https://wa.me/${companyWa}?text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

  const header = (
    <div className="text-white px-5 pt-6 pb-16" style={{ backgroundColor: brandColor }}>
      <div className="max-w-lg mx-auto flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center overflow-hidden">
          {org?.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={org.logo_url} alt={companyName} className="w-full h-full object-contain p-1" />
          ) : (
            <CalendarCheck className="w-5 h-5" style={{ color: brandColor }} />
          )}
        </div>
        <div>
          <p className="font-black tracking-tight">{companyName || 'Agendamento'}</p>
          <p className="text-xs text-white/75">Agendamento do atendimento</p>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100">
        {header}
        <div className="max-w-lg mx-auto -mt-10 px-4">
          <div className="bg-white rounded-2xl p-10 shadow-sm flex flex-col items-center gap-3 text-slate-500 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
            Carregando horários disponíveis...
          </div>
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen bg-slate-100">
        {header}
        <div className="max-w-lg mx-auto -mt-10 px-4">
          <div className="bg-white rounded-2xl p-8 shadow-sm text-center space-y-4">
            <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
            <p className="font-bold text-slate-900">{error || 'Orçamento não encontrado.'}</p>
            <a
              href={waHref('Olá! Preciso de ajuda para agendar meu atendimento.')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm"
            >
              <MessageSquare className="w-4 h-4" /> Agendar pelo WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  const serviceLine =
    quote.items?.length > 0
      ? quote.items.map((it: any) => it.desc).filter(Boolean).slice(0, 2).join(' + ')
      : 'Atendimento';

  const summaryCard = (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Orçamento {quote.quote_number}</p>
          <p className="font-bold text-slate-900 mt-1">{serviceLine}</p>
          <p className="text-xs text-slate-500 mt-0.5">
            {[
              isHvac ? quote.equipment_brand : null,
              isHvac && quote.equipment_btus ? `${quote.equipment_btus} BTUs` : null,
              quote.customer_city || null,
            ]
              .filter(Boolean)
              .join(' • ')}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-black text-slate-900">{brl(quote.total)}</p>
          {quote.total_pix > 0 && quote.total_pix < quote.total && (
            <p className="text-[11px] font-semibold text-emerald-600">{brl(quote.total_pix)} no PIX</p>
          )}
        </div>
      </div>
      {isHvac && (
        <p className="mt-3 text-[11px] text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
          Condição: sinal de 20% na confirmação e 80% restantes na entrega após testes.
        </p>
      )}
    </div>
  );

  // ---------- CONFIRMAÇÃO ----------
  if (showConfirmation && scheduled) {
    const p = periodInfo(scheduled.period);
    const notifyUrl = waHref(
      msgClientBooked({ quoteNumber: quote.quote_number, date: scheduled.date, period: scheduled.period })
    );
    return (
      <div className="min-h-screen bg-slate-100 pb-10">
        {header}
        <div className="max-w-lg mx-auto -mt-10 px-4 space-y-4">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-200 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto">
              <CalendarCheck className="w-7 h-7" />
            </div>
            <div>
              <p className="text-lg font-black text-slate-900">Atendimento agendado!</p>
              <p className="text-sm text-slate-600 mt-1 capitalize">{formatDateLong(scheduled.date)}</p>
              <p className="text-sm font-semibold text-slate-800">
                {p.label} ({p.hours})
              </p>
              {workOrder?.technician_name && (
                <p className="text-xs text-slate-500 mt-1">Profissional: {workOrder.technician_name}</p>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {companyName ? `A equipe da ${companyName}` : 'Nossa equipe'} confirma pelo WhatsApp.
              {isHvac ? ' No dia, você acompanha o técnico a caminho.' : ''}
            </p>
            <div className="grid gap-2 pt-1">
              <a
                href={notifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm"
              >
                <MessageSquare className="w-4 h-4" /> {companyName ? `Avisar ${companyName} no WhatsApp` : 'Avisar no WhatsApp'}
              </a>
              {workOrder?.share_token && (
                <Link
                  href={`/acompanhar?token=${workOrder.share_token}`}
                  className="inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0B2545] hover:bg-[#102F59] text-white font-semibold text-sm"
                >
                  Acompanhar atendimento <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setDate('');
                  setPeriod('');
                }}
                className="py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Preciso mudar a data
              </button>
            </div>
          </div>
          {summaryCard}
        </div>
      </div>
    );
  }

  // ---------- ESCOLHA DE DATA ----------
  return (
    <div className="min-h-screen bg-slate-100 pb-32">
      {header}
      <div className="max-w-lg mx-auto -mt-10 px-4 space-y-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
          <p className="text-lg font-black text-slate-900">
            Olá, {(quote.customer_name || '').split(' ')[0]}!
          </p>
          <p className="text-sm text-slate-500">
            {quote.status === 'Aprovado'
              ? 'Seu orçamento está aprovado. Escolha o melhor dia e horário para o atendimento.'
              : 'Escolha o melhor dia e horário para o atendimento. Ao confirmar, seu orçamento fica aprovado.'}
          </p>
        </div>

        {summaryCard}

        {/* Dia */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3">
          <p className="text-sm font-bold text-slate-900">1. Escolha o dia</p>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
            {slots.map((d) => {
              const full = d.periods.every((p) => !p.available);
              const { weekday, dayMonth } = formatDateShort(d.date);
              const active = date === d.date;
              return (
                <button
                  key={d.date}
                  type="button"
                  disabled={full}
                  onClick={() => {
                    setDate(d.date);
                    setPeriod('');
                    setExactTime('');
                  }}
                  className={`rounded-xl border py-2.5 text-center transition ${
                    active
                      ? 'bg-sky-600 border-sky-600 text-white'
                      : full
                      ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400'
                  }`}
                >
                  <span className="block text-[11px] font-semibold">{weekday}</span>
                  <span className="block text-sm font-black">{dayMonth}</span>
                  {full && <span className="block text-[9px] font-bold uppercase">Lotado</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Período ou Horário Exato */}
        {isExactTimeSegment ? (
          <div className={`bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3 ${!date ? 'opacity-50' : ''}`}>
            <p className="text-sm font-bold text-slate-900">2. Escolha o horário disponível</p>
            {!date ? (
              <p className="text-xs text-slate-400">Selecione um dia primeiro.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {EXACT_TIME_SLOTS.map((t) => {
                  const occupied = (bookedTimes[date] || []).includes(t);
                  const active = exactTime === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={occupied}
                      onClick={() => {
                        setExactTime(t);
                        setPeriod(periodFromTime(t));
                      }}
                      className={`rounded-xl border py-2.5 text-center transition ${
                        active
                          ? 'bg-sky-600 border-sky-600 text-white'
                          : occupied
                          ? 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed line-through'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-sky-400'
                      }`}
                    >
                      <span className="block text-sm font-bold tabular-nums">{t}</span>
                      <span className={`block text-[10px] ${active ? 'text-sky-100' : occupied ? 'text-slate-300' : 'text-emerald-600'}`}>
                        {occupied ? 'Ocupado' : 'Livre'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
        <div className={`bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3 ${!date ? 'opacity-50' : ''}`}>
          <p className="text-sm font-bold text-slate-900">2. Escolha o período</p>
          {!date && <p className="text-xs text-slate-400">Selecione um dia primeiro.</p>}
          <div className="grid gap-2">
            {PERIODS.map((p) => {
              const slot = selectedDay?.periods.find((s) => s.id === p.id);
              if (date && !slot) return null;
              const Icon = PERIOD_ICON[p.id];
              const available = !!slot?.available;
              const left = slot ? SLOT_CAPACITY - slot.booked : 0;
              const active = period === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!date || !available}
                  onClick={() => setPeriod(p.id)}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left transition ${
                    active
                      ? 'bg-sky-50 border-sky-500 ring-1 ring-sky-500'
                      : available
                      ? 'bg-white border-slate-200 hover:border-sky-400'
                      : 'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className={`w-5 h-5 ${available ? 'text-sky-600' : 'text-slate-300'}`} />
                    <span>
                      <span className="block text-sm font-bold">{p.label}</span>
                      <span className="block text-xs text-slate-500">{p.hours}</span>
                    </span>
                  </span>
                  <span className={`text-[11px] font-bold ${available ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {!date ? '' : available ? (left === 1 ? 'Última vaga' : 'Disponível') : 'Lotado'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        )}

        {/* Endereço */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-2">
          <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-slate-400" /> 3. Endereço do atendimento
          </p>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Rua, número, bairro, apto ou ponto de referência"
            className="w-full text-sm px-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {saveError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl px-4 py-3">{saveError}</div>
        )}
      </div>

      {/* Barra fixa de confirmação */}
      <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <div className="max-w-lg mx-auto">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!date || (isExactTimeSegment ? !exactTime : !period) || saving}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-black text-sm flex items-center justify-center gap-2 transition"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Agendando...
              </>
            ) : date && (isExactTimeSegment ? exactTime : period) ? (
              <>
                <CheckCircle2 className="w-5 h-5" /> Confirmar {formatDateShort(date).dayMonth} •{' '}
                {isExactTimeSegment ? exactTime : periodInfo(period).label}
              </>
            ) : (
              isExactTimeSegment ? 'Escolha o dia e o horário' : 'Escolha o dia e o período'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
