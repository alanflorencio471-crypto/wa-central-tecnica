'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  MapPin,
  Phone,
  AlertCircle,
} from 'lucide-react';

interface Props {
  tenantSlug: string;
  companyName: string;
  tradeName?: string;
  logoUrl?: string;
  primaryColor: string;
  city?: string;
  state?: string;
  phone?: string;
  whatsapp?: string;
  serviceRegions?: string[];
  segment?: string;
  serviceOptions?: string[];
  subtitle?: string;
  itemLabel?: string;
  itemPlaceholder?: string;
}

const DEFAULT_SERVICE_OPTIONS = [
  'Instalação',
  'Manutenção / Conserto',
  'Higienização / Limpeza',
  'Infraestrutura / Obra',
  'Contrato Mensal / PMOC',
  'Outro Serviço Técnico',
];

export function SolicitarOrcamentoForm({
  tenantSlug,
  companyName,
  tradeName,
  logoUrl,
  primaryColor,
  city,
  state,
  phone,
  whatsapp,
  serviceRegions = [],
  segment,
  serviceOptions,
  subtitle,
  itemLabel,
  itemPlaceholder,
}: Props) {
  const isEdu = segment === 'educacao';
  const isHealth = segment === 'saude_estetica';
  const isAdega = tenantSlug.includes('adega') || tenantSlug.includes('delivery');

  const localFieldLabel = isEdu || isHealth ? 'Modalidade' : isAdega ? 'Entrega' : 'Local';
  const localOptions = isEdu
    ? ['Presencial', 'Online', 'Em domicílio']
    : isHealth
    ? ['Presencial', 'Online']
    : isAdega
    ? ['Entrega (Delivery)', 'Retirada no Balcão']
    : ['Residencial', 'Comercial / Empresa', 'Industrial / Corporativo'];

  const qtyFieldLabel = isEdu ? 'Aulas / Sem.' : isHealth ? 'Sessões' : isAdega ? 'Qtd. Itens' : 'Qtd. Pontos';
  const extraFieldLabel = isEdu ? 'Matéria / Série' : isHealth ? 'Convênio / Obs.' : isAdega ? 'Bebida / Combo' : 'Marca / Tipo';
  const extraFieldPlaceholder = isEdu
    ? 'Ex: Mat. 7º ano'
    : isHealth
    ? 'Particular / Conv.'
    : isAdega
    ? 'Ex: Heineken + Gelo'
    : 'Opcional';
  const detailsPlaceholder = isEdu
    ? 'Ex.: Gostaria de reforço de Matemática e Português para meu filho (6º ano), 2x por semana no período da tarde...'
    : isHealth
    ? 'Ex.: Gostaria de agendar minha primeira sessão, preferência no período da noite...'
    : isAdega
    ? 'Ex.: Quero 2 fardos de Heineken gelada + 1 Gin + gelo para entrega no endereço...'
    : itemPlaceholder || 'Ex.: Descreva o serviço desejado e sua preferência de horário...';
  const submitLabel = isEdu
    ? 'Solicitar Horário / Informações'
    : isHealth
    ? 'Solicitar Agendamento'
    : isAdega
    ? 'Enviar Pedido'
    : 'Solicitar Orçamento Grátis';

  const optionsList =
    serviceOptions && serviceOptions.length > 0 ? serviceOptions : DEFAULT_SERVICE_OPTIONS;
  const SERVICE_OPTIONS = optionsList.map((label) => ({
    id: label.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_'),
    label,
  }));

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [cidade, setCidade] = useState(city || '');
  const [tipoLocal, setTipoLocal] = useState(localOptions[0]);
  const [servico, setServico] = useState(SERVICE_OPTIONS[0]?.id || 'manutencao');
  const [quantidade, setQuantidade] = useState('1');
  const [marca, setMarca] = useState('');
  const [detalhes, setDetalhes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    quoteNumber: string;
    companyName: string;
    companyWhatsapp: string;
  } | null>(null);

  const initials = companyName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const sp =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const tracking = sp
        ? {
            utm_source: sp.get('utm_source') || undefined,
            utm_medium: sp.get('utm_medium') || undefined,
            utm_campaign: sp.get('utm_campaign') || undefined,
            gclid: sp.get('gclid') || undefined,
            fbclid: sp.get('fbclid') || undefined,
          }
        : undefined;

      const res = await fetch('/manual/api/public/solicitar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantSlug,
          nome,
          telefone,
          cidade,
          tipoLocal,
          servico,
          quantidade: Number(quantidade) || 1,
          marca,
          detalhes,
          tracking,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Verifique os campos e tente novamente.');
        setSubmitting(false);
        return;
      }
      setResult({
        quoteNumber: data.quoteNumber,
        companyName: data.companyName || companyName,
        companyWhatsapp: data.companyWhatsapp || (whatsapp || phone || '').replace(/\D/g, ''),
      });
    } catch {
      setError('Erro de conexão ao enviar pedido. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  }

  const serviceLabel =
    SERVICE_OPTIONS.find((s) => s.id === servico)?.label || servico;

  const waDigits = (result?.companyWhatsapp || whatsapp || phone || '').replace(/\D/g, '');
  const waNumber = waDigits.length >= 10 ? (waDigits.startsWith('55') ? waDigits : `55${waDigits}`) : '';
  const waConfirmText = result
    ? `Olá, ${result.companyName}! Acabei de enviar a solicitação de orçamento *${result.quoteNumber}* (${serviceLabel} · ${nome}).`
    : '';
  const waUrl = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waConfirmText)}`
    : '';

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Cabeçalho White-Label da Empresa */}
        <div className="px-6 py-6 text-white" style={{ backgroundColor: primaryColor }}>
          <div className="flex items-center gap-3.5">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={companyName}
                className="h-12 w-12 rounded-xl bg-white p-1 object-contain shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center font-bold text-base shrink-0">
                {initials || 'CT'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.16em] text-white/80 font-semibold">
                Solicitação de Orçamento
              </p>
              <h1 className="text-lg font-bold leading-snug truncate">{companyName}</h1>
              {tradeName && tradeName !== companyName && (
                <p className="text-xs text-white/80 truncate">{tradeName}</p>
              )}
            </div>
          </div>

          {(city || phone) && (
            <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/85">
              {city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {city}
                  {state ? `/${state}` : ''}
                </span>
              )}
              {phone && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5" />
                  {phone}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Conteúdo */}
        <div className="p-6">
          {result ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Pedido Recebido com Sucesso
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  Protocolo {result.quoteNumber}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Sua solicitação já está na fila comercial da{' '}
                  <strong>{result.companyName}</strong>. Em breve nossa equipe retorna pelo seu
                  WhatsApp.
                </p>
              </div>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm"
                >
                  <MessageSquare className="w-4 h-4" />
                  Agilizar pelo WhatsApp
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setNome('');
                  setTelefone('');
                  setDetalhes('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 underline"
              >
                Enviar nova solicitação
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Seu Nome ou Empresa *
                  </label>
                  <input
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: João Silva ou Clínica Vida"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    WhatsApp (com DDD) *
                  </label>
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cidade *
                  </label>
                  <input
                    required
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                    placeholder={city || 'Sua cidade'}
                    list="tenant-cities-list"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                  {serviceRegions.length > 0 && (
                    <datalist id="tenant-cities-list">
                      {serviceRegions.map((reg) => (
                        <option key={reg} value={reg} />
                      ))}
                    </datalist>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tipo de Serviço *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {SERVICE_OPTIONS.map((opt) => {
                    const active = servico === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setServico(opt.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition ${
                          active
                            ? 'text-white border-transparent shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                        style={active ? { backgroundColor: primaryColor } : undefined}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {localFieldLabel}
                  </label>
                  <select
                    value={tipoLocal}
                    onChange={(e) => setTipoLocal(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-xs bg-white text-slate-900"
                  >
                    {localOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {qtyFieldLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    value={quantidade}
                    onChange={(e) => setQuantidade(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {extraFieldLabel}
                  </label>
                  <input
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder={extraFieldPlaceholder}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Descreva o que você precisa
                </label>
                <textarea
                  rows={3}
                  value={detalhes}
                  onChange={(e) => setDetalhes(e.target.value)}
                  placeholder={detailsPlaceholder}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-700">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-white font-semibold text-sm transition shadow-sm disabled:opacity-60"
                style={{ backgroundColor: primaryColor }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Enviando solicitação...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Solicitar Orçamento Grátis
                  </>
                )}
              </button>

              <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Seus dados são enviados diretamente para {companyName}.</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
