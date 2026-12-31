import { Metadata } from 'next';
import Link from 'next/link';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { 
  Snowflake, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Calendar, 
  MapPin, 
  Phone, 
  MessageSquare,
  Copy,
  AirVent,
  Star,
  Check,
  Award,
  Sparkles
} from 'lucide-react';
import PropostaClientActions from './PropostaClientActions';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string; numero?: string };
}): Promise<Metadata> {
  try {
    const resolved = await Promise.resolve(searchParams);
    const supabase = createAdminSupabase();
    let query = supabase.from('quotes').select('quote_number, customer_name, service_type, tenant_id, share_token');
    if (resolved?.token) query = query.eq('share_token', resolved.token);
    else if (resolved?.numero) query = query.eq('quote_number', resolved.numero);
    else return { title: 'Proposta Comercial' };
    const { data: q } = await query.maybeSingle();
    if (!q) return { title: 'Proposta Comercial' };
    const org = await getOrganizationSettings(q.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(q.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = `${company} — Proposta ${q.quote_number}`;
    const description = `Orçamento e condições comerciais para ${q.customer_name}`;
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: `${baseUrl}/proposta?token=${encodeURIComponent(q.share_token || resolved?.token || '')}`,
        title,
        description,
        siteName: company,
        ...(org.logo_url ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] } : {}),
      },
    };
  } catch {
    return { title: 'Proposta Comercial' };
  }
}

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function formatBRL(val: number) {
  return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function PropostaPage({
  searchParams,
}: {
  searchParams: { token?: string; numero?: string };
}) {
  const resolvedParams = await Promise.resolve(searchParams);
  const token = resolvedParams?.token;
  const numero = resolvedParams?.numero;

  const supabase = createAdminSupabase();
  let query = supabase.from('quotes').select('*');

  if (token) {
    query = query.eq('share_token', token);
  } else if (numero) {
    query = query.eq('quote_number', numero);
  } else {
    // Se não passou token ou número, carrega a proposta ativa mais recente
    query = query.order('created_at', { ascending: false }).limit(1);
  }

  const { data: quote, error } = await query.maybeSingle();

  const org = await getOrganizationSettings(quote?.tenant_id);
  const isHvac = (org as any)?.segment === 'climatizacao' || !(org as any)?.segment;

  if (!quote) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4 animate-pulse" />
          <h1 className="text-xl font-bold mb-2">Proposta Não Encontrada</h1>
          <p className="text-slate-400 text-sm mb-6">
            O link de acesso à proposta é inválido ou expirou. Por favor, solicite um novo link à nossa equipe.
          </p>
          <a
            href={`https://wa.me/${org.whatsapp}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition text-sm"
          >
            <MessageSquare className="w-4 h-4" />
            Falar com a {org.company_name} no WhatsApp
          </a>
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Orçamento Não Localizado</h1>
          <p className="text-slate-400 text-sm mb-6">
            Não encontramos um orçamento ativo correspondente a estes dados.
          </p>
          <a
            href={`https://wa.me/${org.whatsapp}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition text-sm"
          >
            <MessageSquare className="w-4 h-4" />
            Falar com {org.company_name}
          </a>
        </div>
      </div>
    );
  }

  const items = Array.isArray(quote.items) ? quote.items : [];
  const isAprovado = quote.status === 'Aprovado';
  const createdDate = new Date(quote.created_at).toLocaleDateString('pt-BR');

  return (
    <div className="min-h-screen bg-slate-100 py-6 sm:py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">

        {/* Card Principal da Proposta */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
          
          {/* Cabeçalho da Empresa */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="flex items-center gap-3.5">
              <div
                style={{ backgroundColor: org.primary_color || '#0B2545' }}
                className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shadow-md shadow-sky-950/20 shrink-0 p-3"
              >
                {org.logo_url ? (
                  <img src={org.logo_url} alt={org.company_name} className="h-8 w-auto object-contain" />
                ) : (
                  <Snowflake className="w-7 h-7 text-sky-400" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-black tracking-tight" style={{ color: org.primary_color || '#0B2545' }}>
                    {org.company_name.toUpperCase()}
                  </h1>
                  <span className="bg-sky-50 text-sky-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-sky-200">
                    Oficial
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Atendimento: {org.phone} • {org.city} & Região
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center bg-slate-50 sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-slate-100">
              <span className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">Proposta</span>
              <span className="text-base font-black text-sky-700">{quote.quote_number}</span>
              <span className="text-[11px] text-slate-400">{createdDate}</span>
            </div>
          </div>

          {/* Selo de Avaliações / Confiança */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/60 text-xs">
            <div className="flex items-center gap-1.5 text-amber-900 font-semibold">
              <div className="flex text-amber-500">
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
                <Star className="w-3.5 h-3.5 fill-current" />
              </div>
              <span>4.9 de avaliação de clientes atendidos</span>
            </div>
            <span className="text-slate-500 font-medium text-[11px]">Empresa Especializada em Climatização</span>
          </div>

          {/* Status Badge */}
          <div className="mt-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Status:</span>
              <span
                id="prop-status-pill"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                  isAprovado
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : quote.status === 'Recusado'
                    ? 'bg-rose-100 text-rose-800 border border-rose-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}
              >
                {isAprovado ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Clock className="w-3.5 h-3.5" />}
                {quote.status}
              </span>
            </div>

            {quote.operator_name && (
              <span className="text-xs text-slate-400">Responsável: <b>{quote.operator_name}</b></span>
            )}
          </div>

          {/* Dados do Cliente */}
          <div className="mt-4 bg-slate-50 rounded-2xl p-4 border border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-xs font-semibold text-slate-400 block">Cliente</span>
              <span className="font-bold text-slate-800 text-sm">{quote.customer_name}</span>
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-400 block">Cidade / Local</span>
              <span className="font-medium text-slate-700 flex items-center gap-1 text-sm">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {quote.customer_city || '—'}
              </span>
            </div>
          </div>

          {/* Resumo do Equipamento (apenas Climatização) */}
          {isHvac && (quote.equipment_brand || quote.equipment_model || quote.equipment_btus) && (
            <div className="mt-4 bg-sky-50/70 border border-sky-200/60 rounded-2xl p-4 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <AirVent className="w-5 h-5" />
              </div>
              <div className="text-xs flex-1">
                <span className="font-bold text-sky-950 block text-sm">Equipamento Especificado</span>
                <span className="text-slate-600 block mt-0.5 leading-relaxed">
                  Marca: <b>{quote.equipment_brand || 'Geral'}</b> 
                  {quote.equipment_model ? ` • Modelo: ${quote.equipment_model}` : ''}
                  {quote.equipment_btus ? ` • ${quote.equipment_btus} BTUs` : ''}
                  {quote.quantity > 1 ? ` • (${quote.quantity} máquinas)` : ''}
                </span>
              </div>
            </div>
          )}

          {/* Itens do Orçamento */}
          <div className="mt-6">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              {isHvac ? '1. Descrição dos Serviços & Materiais' : '1. Descrição dos Itens & Serviços'}
            </h2>
            <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-2xl overflow-hidden bg-white">
              {items.length === 0 ? (
                <div className="p-4 text-sm text-slate-600 flex justify-between">
                  <span>{isHvac && quote.service_type === 'instalacao' ? 'Instalação de Ar-Condicionado' : (quote.service_type || 'Atendimento Especializado')}</span>
                  <span className="font-bold text-slate-900">{formatBRL(quote.total || 0)}</span>
                </div>
              ) : (
                items.map((it: any, idx: number) => (
                  <div key={idx} className="p-3.5 sm:p-4 text-sm flex items-start justify-between gap-4 hover:bg-slate-50/60 transition">
                    <div>
                      <span className="font-semibold text-slate-800 block">{it.desc || it.nome}</span>
                      {it.qtd && it.qtd > 1 && (
                        <span className="text-xs text-slate-400 block mt-0.5">Quantidade: {it.qtd}x</span>
                      )}
                    </div>
                    <span className="font-bold text-slate-900 shrink-0">
                      {formatBRL(it.total || it.valorFinal || it.preco || (it.unit_price ? it.unit_price * (it.qtd || 1) : 0))}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Checklist de Qualidade (apenas Climatização) */}
          {isHvac && (
          <div className="mt-6 bg-slate-50 border border-slate-200/70 rounded-2xl p-4 sm:p-5">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-sky-600" />
              Padrão de Execução {org.company_name} Incluso
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Tubulação 100% Cobre puro</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Isolamento térmico blindado</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Vácuo digital aferido (&lt; 500u)</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Teste de dreno e estanqueidade</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Suporte e coxins antivibração</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Limpeza do local após o serviço</span>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-200/80 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-bold text-slate-700 mr-1">Equipe Certificada (NRs):</span>
              {['NR-01', 'NR-06', 'NR-10', 'NR-11', 'NR-18', 'NR-33', 'NR-35'].map((nr) => (
                <span
                  key={nr}
                  className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-bold"
                >
                  {nr}
                </span>
              ))}
            </div>
          </div>
          )}

          {/* Observações Técnicas / Condições Específicas / Proposta Estruturada */}
          {(() => {
            let obsText = '';
            let details: any = null;
            if (quote.notes) {
              const cleanedNotes = String(quote.notes)
                .replace(/\|?\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*/g, '')
                .replace(/\|?\s*❓[^|]*/g, '')
                .trim();
              if (cleanedNotes) {
                try {
                  const parsed = JSON.parse(cleanedNotes);
                  if (parsed && typeof parsed === 'object') {
                    obsText = String(parsed.obs_comercial || '').trim();
                    if (parsed.proposal_details && typeof parsed.proposal_details === 'object') {
                      details = parsed.proposal_details;
                    }
                  }
                } catch {
                  if (!cleanedNotes.startsWith('{') && !cleanedNotes.startsWith('[')) {
                    obsText = cleanedNotes;
                  }
                }
              }
            }

            if (details) {
              return (
                <div className="mt-6 space-y-5 text-xs">
                  {Array.isArray(details.scope) && details.scope.length > 0 && (
                    <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4 sm:p-5 space-y-2.5">
                      <h3 className="font-bold uppercase tracking-wider text-[11px] text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                        2. Escopo Contemplado no Valor Global
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-700">
                        {details.scope.map((item: string, i: number) => (
                          <div key={i} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(details.premises) && details.premises.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-2.5">
                      <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-800">
                        Premissas do Cenário Ideal
                      </h3>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-600 list-disc pl-4">
                        {details.premises.map((p: string, i: number) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {Array.isArray(details.additionals) && details.additionals.length > 0 && (
                    <div className="space-y-2.5">
                      <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-800">
                        4. Possíveis Complicadores &amp; Valores Adicionais (Referência Comercial)
                      </h3>
                      <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-600">
                              <th className="py-2.5 px-3 font-bold">Serviço adicional / Condição</th>
                              <th className="py-2.5 px-3 font-bold text-right">Valor de referência</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-700">
                            {details.additionals.map((row: any, i: number) => (
                              <tr key={i}>
                                <td className="py-2 px-3">{row.service}</td>
                                <td className="py-2 px-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                                  {row.price}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {details.additionalsNote && (
                        <p className="text-[11px] text-slate-500 italic">{details.additionalsNote}</p>
                      )}
                    </div>
                  )}

                  {Array.isArray(details.nonIncludedFactors) && details.nonIncludedFactors.length > 0 && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
                      <h3 className="font-bold uppercase tracking-wider text-[11px] text-amber-900">
                        Complicadores Não Inclusos (Sujeitos a Orçamento Complementar)
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        {details.nonIncludedFactors.map((f: string, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-white border border-amber-200/80 text-[11px] font-medium text-amber-950"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {Array.isArray(details.protectionClauses) && details.protectionClauses.length > 0 && (
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2 text-slate-700">
                      <h3 className="font-bold uppercase tracking-wider text-[11px] text-slate-800">
                        Condições de Execução &amp; Proteção Comercial
                      </h3>
                      <ul className="space-y-1.5 leading-relaxed list-disc pl-4">
                        {details.protectionClauses.map((c: string, i: number) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            }

            if (!obsText) return null;
            return (
              <div className="mt-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-950">
                <span className="font-bold block uppercase tracking-wider text-[11px] text-amber-800 mb-1">
                  Observações & Condições Específicas
                </span>
                <p className="whitespace-pre-line leading-relaxed">{obsText}</p>
              </div>
            );
          })()}

          {/* Resumo Financeiro */}
          <div className="mt-6 bg-[#0B2545] text-white rounded-3xl p-6 sm:p-7 shadow-lg shadow-sky-950/15">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-bold text-sky-300 uppercase tracking-wider">Valor do Serviço</span>
              <span className="text-2xl sm:text-3xl font-black text-white">{formatBRL(quote.total || 0)}</span>
            </div>

            {quote.total_pix > 0 && quote.total_pix < quote.total && (
              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-emerald-400 font-semibold text-sm">
                <span>À vista no PIX ({quote.pix_discount_pct || 5}% de economia):</span>
                <span className="text-lg sm:text-xl font-black text-emerald-300">{formatBRL(quote.total_pix)}</span>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-white/10 text-xs text-slate-300 space-y-1.5">
              {isHvac && Number(org.warranty_days) > 0 && (
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Garantia de {org.warranty_days} dias em toda a mão de obra especializada.</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Validade desta proposta: {quote.validity_days || 7} dias corridos.</span>
              </div>
            </div>
          </div>

          {/* Ações do Cliente (Aprovar / WhatsApp / Copiar PIX) */}
          <PropostaClientActions 
            quoteId={quote.id}
            quoteNumber={quote.quote_number}
            shareToken={quote.share_token}
            status={quote.status}
            total={quote.total}
            totalPix={quote.total_pix || quote.total}
            customerPhone={quote.customer_phone}
            customerName={quote.customer_name}
            customerCity={quote.customer_city || ''}
            customerAddress={quote.customer_address || ''}
            initialNotes={quote.notes || ''}
            pixKey={org.pix_key}
            pixReceiver={org.pix_receiver}
            whatsapp={org.whatsapp}
            paymentToArrange={(() => {
              try {
                const raw = String(quote.notes || '').replace(/\|?\s*\[WA:[^\]]*\][^|]*/g, '').trim();
                const parsed = JSON.parse(raw);
                return Boolean(parsed?.proposal_details?.paymentToArrange);
              } catch {
                return false;
              }
            })()}
          />
        </div>

        {/* Rodapé da Proposta */}
        <div className="text-center text-xs text-slate-400 space-y-1 py-4">
          <p>{[org.company_name, org.cnpj ? `CNPJ: ${org.cnpj}` : null, org.pix_receiver || null].filter(Boolean).join(' • ')}</p>
          {(org.city || (org.service_regions && org.service_regions.length > 0)) && (
            <p>
              {[
                org.city ? `Sede em ${org.city}${org.state ? ` - ${org.state}` : ''}` : null,
                org.service_regions?.length ? `Atendimento: ${org.service_regions.join(', ')}` : null,
              ]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
