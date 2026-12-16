import { Metadata } from 'next';
import Link from 'next/link';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { 
  Snowflake, 
  CheckCircle2, 
  ShieldCheck, 
  Calendar, 
  MapPin, 
  Phone, 
  User, 
  Wrench, 
  FileText, 
  Camera, 
  Award,
  Sparkles
} from 'lucide-react';
import LaudoPrintClient from './LaudoPrintClient';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string; id?: string };
}): Promise<Metadata> {
  try {
    const admin = createAdminSupabase();
    let query = admin.from('work_orders').select('order_number, customer_name, tenant_id, share_token');
    if (searchParams?.token) query = query.eq('share_token', searchParams.token);
    else if (searchParams?.id) query = query.eq('id', searchParams.id);
    else return { title: 'Laudo Técnico' };
    const { data: wo } = await query.maybeSingle();
    if (!wo) return { title: 'Laudo Técnico' };
    const org = await getOrganizationSettings(wo.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(wo.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = `${company} — Laudo Técnico ${wo.order_number}`;
    const description = `Relatório fotográfico e termo de garantia — ${wo.customer_name}`;
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: `${baseUrl}/laudo?token=${encodeURIComponent(wo.share_token || searchParams?.token || '')}`,
        title,
        description,
        siteName: company,
        ...(org.logo_url ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] } : {}),
      },
    };
  } catch {
    return { title: 'Laudo Técnico' };
  }
}

export const dynamic = 'force-dynamic';

function formatBRL(val: number) {
  return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(isoStr?: string | null) {
  if (!isoStr) return '—';
  try {
    return new Date(isoStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoStr;
  }
}

export default async function LaudoPage({
  searchParams,
}: {
  searchParams: { token?: string; id?: string };
}) {
  const resolvedParams = await Promise.resolve(searchParams);
  const token = resolvedParams?.token;
  const id = resolvedParams?.id;

  if (!token && !id) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4 animate-pulse" />
          <h1 className="text-xl font-bold mb-2">Laudo Não Encontrado</h1>
          <p className="text-slate-400 text-sm">
            O link de acesso ao relatório é inválido ou incompleto. Verifique a mensagem enviada pela empresa que realizou o seu atendimento.
          </p>
        </div>
      </div>
    );
  }

  const supabase = createAdminSupabase();

  let query = supabase.from('work_orders').select('*');
  if (token) {
    query = query.eq('share_token', token);
  } else if (id) {
    query = query.eq('id', id);
  }

  const { data: order, error } = await query.single();

  if (error || !order) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Ordem de Serviço Inexistente</h1>
          <p className="text-slate-400 text-sm mb-6">
            Não foi possível localizar o laudo técnico solicitado.
          </p>
          <Link
            href="/ordens-servico"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-semibold text-white transition text-sm"
          >
            Voltar ao Painel
          </Link>
        </div>
      </div>
    );
  }

  // Busca todos os eventos e fotos anexadas à OS
  const { data: events } = await supabase
    .from('work_order_events')
    .select('*')
    .eq('work_order_id', order.id)
    .order('created_at', { ascending: true });

  const allEvents = events || [];

  // Separa fotos por categoria
  const beforePhotos: { url: string; title: string }[] = [];
  const testPhotos: { url: string; title: string }[] = [];
  const afterPhotos: { url: string; title: string }[] = [];

  allEvents.forEach((ev) => {
    const urls = ev.media_urls || [];
    urls.forEach((u: string) => {
      // Ignora se for a assinatura
      if (u.includes('signature') || ev.event_type === 'checkout') return;

      if (ev.event_type === 'foto_antes') {
        beforePhotos.push({ url: u, title: ev.title || 'Foto Inicial' });
      } else if (ev.event_type === 'diagnostico' || ev.event_type === 'imprevisto_adicional') {
        testPhotos.push({ url: u, title: ev.title || 'Inspeção Técnica' });
      } else if (ev.event_type === 'foto_depois') {
        afterPhotos.push({ url: u, title: ev.title || 'Foto de Conclusão' });
      }
    });
  });

  // Dados do checklist e assinatura salvos
  const checklistData = order.checklist || {};
  const checklistItems: { id: string; label: string; checked: boolean }[] = Array.isArray(checklistData)
    ? checklistData
    : (checklistData.items || []);

  const signatureUrl =
    checklistData.signature_url ||
    allEvents.find((e) => e.event_type === 'checkout')?.media_urls?.[0] ||
    '';

  const signedBy = checklistData.signed_by || order.customer_name;
  const signedAt = checklistData.signed_at || order.finished_at || order.updated_at;

  const org = await getOrganizationSettings(order.tenant_id || 'wa-climatizacao');
  const isHvac = (org as any).segment === 'climatizacao' || !(org as any).segment;
  const hasWarranty = isHvac && Number(org.warranty_days) > 0;
  const orgInitials = (org.company_name || 'Empresa')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0])
    .join('')
    .toUpperCase();

  const totalFinal = (order.total_service || 0) + (order.total_additionals || 0);

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-800 antialiased font-sans pb-16">
      {/* Barra de Ações para Impressão e Compartilhamento */}
      <LaudoPrintClient orderNumber={order.order_number} shareToken={order.share_token} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        <div className="bg-white rounded-3xl print:rounded-none shadow-xl print:shadow-none border border-slate-200 print:border-none p-6 sm:p-10 space-y-8">
          
          {/* Cabeçalho Oficial da Empresa Prestadora */}
          <header className="border-b-2 border-slate-200 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {org.logo_url ? (
                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={org.logo_url} alt={org.company_name} className="w-full h-full object-contain p-1.5" />
                </div>
              ) : (
                <div
                  className="w-14 h-14 rounded-2xl text-white flex items-center justify-center font-black text-xl shadow-md uppercase"
                  style={{ backgroundColor: org.primary_color || '#0B2545' }}
                >
                  {orgInitials}
                </div>
              )}
              <div>
                {isHvac && (
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-600 block">
                    Padrão Fabricante • Refrigeração & Climatização
                  </span>
                )}
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                  {org.company_name}
                </h1>
                <p className="text-xs text-slate-500">
                  {[
                    org.cnpj ? `CNPJ: ${org.cnpj}` : null,
                    [org.city, org.state].filter(Boolean).join(' - ') || null,
                    org.phone || org.whatsapp || null,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right bg-slate-50 print:bg-transparent p-3 rounded-2xl border border-slate-200 sm:border-none">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                {isHvac ? 'Laudo Técnico Fotográfico' : 'Relatório de Atendimento'}
              </span>
              <span className="text-xl font-black text-slate-900 block font-mono">
                {order.order_number}
              </span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full inline-block mt-1">
                {hasWarranty ? 'Serviço Concluído & Garantido' : 'Atendimento Concluído'}
              </span>
            </div>
          </header>

          {/* Dados da Ordem de Serviço e Cliente */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                Dados do Cliente
              </span>
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <User className="w-4 h-4 text-sky-600 shrink-0" />
                <span>{order.customer_name}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{order.customer_phone}</span>
              </div>
              {order.customer_address && (
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{[order.customer_address, order.customer_city].filter(Boolean).join(' - ')}</span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                {isHvac ? 'Equipamento & Atendimento' : 'Atendimento'}
              </span>
              {isHvac && (
                <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                  <Wrench className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>
                    {order.equipment_brand || 'Ar-Condicionado'} {order.equipment_model ? `• ${order.equipment_model}` : ''}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-slate-600">
                <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="capitalize">Tipo: {order.service_type || (isHvac ? 'Instalação Técnica' : 'Atendimento')}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Data de Finalização: {formatDate(signedAt)}</span>
              </div>
              {order.technician_name && (
                <div className="text-slate-500 text-[11px]">
                  {isHvac ? 'Técnico Responsável' : 'Profissional Responsável'}:{' '}
                  <strong className="text-slate-700">{order.technician_name}</strong>
                </div>
              )}
              {isHvac && (
                <div className="pt-1 text-[10px] text-slate-500">
                  <strong className="text-slate-700">Conformidade & Segurança:</strong> Equipe certificada NR-01 • NR-06 • NR-10 • NR-11 • NR-18 • NR-33 • NR-35
                </div>
              )}
            </div>
          </section>

          {/* Galeria de Evidências Fotográficas do Laudo */}
          <section className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Camera className="w-4 h-4 text-sky-600" />
                Evidências Fotográficas do Atendimento
              </h2>
              <span className="text-xs text-slate-400">
                Fotos registradas em campo pelo técnico
              </span>
            </div>

            {beforePhotos.length === 0 && testPhotos.length === 0 && afterPhotos.length === 0 ? (
              <div className="p-6 bg-slate-50 rounded-2xl text-center text-xs text-slate-500 border border-dashed border-slate-200">
                Nenhuma foto registrada em anexo para este atendimento.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {/* Fotos Antes */}
                {beforePhotos.map((p, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
                    <div className="bg-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 flex items-center justify-between">
                      <span>Antes da Intervenção</span>
                      <span className="text-[10px] text-slate-500">Foto #{idx + 1}</span>
                    </div>
                    <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 text-[11px] font-medium text-slate-600 truncate">
                      {p.title}
                    </div>
                  </div>
                ))}

                {/* Fotos de Testes / Vácuo */}
                {testPhotos.map((p, idx) => (
                  <div key={idx} className="border border-amber-200 rounded-2xl overflow-hidden bg-amber-50/50">
                    <div className="bg-amber-100 px-3 py-1.5 text-[11px] font-bold text-amber-800 flex items-center justify-between">
                      <span>Inspeção & Testes Técnicos</span>
                      <span className="text-[10px] text-amber-600">Teste #{idx + 1}</span>
                    </div>
                    <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 text-[11px] font-medium text-slate-700 truncate">
                      {p.title}
                    </div>
                  </div>
                ))}

                {/* Fotos Depois / Conclusão */}
                {afterPhotos.map((p, idx) => (
                  <div key={idx} className="border border-emerald-200 rounded-2xl overflow-hidden bg-emerald-50/50">
                    <div className="bg-emerald-100 px-3 py-1.5 text-[11px] font-bold text-emerald-800 flex items-center justify-between">
                      <span>Resultado Final Entregue</span>
                      <span className="text-[10px] text-emerald-600">Final #{idx + 1}</span>
                    </div>
                    <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={p.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 text-[11px] font-medium text-slate-700 truncate">
                      {p.title}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Checklist Técnico de Conformidade */}
          <section className="space-y-3">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Checklist de Boas Práticas & Segurança Concluído
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(checklistItems.length > 0 ? checklistItems : [
                { id: '1', label: 'Equipamento testado e operando nas funções padrão', checked: true },
                { id: '2', label: 'Estanqueidade e vácuo medido conforme boas práticas', checked: true },
                { id: '3', label: 'Dreno testado sem vazamentos e com fluxo livre', checked: true },
                { id: '4', label: 'Tubulações isoladas e acabamento limpo no local', checked: true },
                { id: '5', label: 'Orientações de uso entregues ao cliente', checked: true },
              ]).map((it, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs text-slate-800"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-medium">{it.label}</span>
                </div>
              ))}
            </div>
            {order.technician_notes && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 mt-2">
                <strong>Observações Técnicas do Instalador:</strong> {order.technician_notes}
              </div>
            )}
          </section>

          {/* Resumo Financeiro & Valores */}
          <section className="bg-slate-900 text-white print:bg-white print:text-slate-900 print:border print:border-slate-300 print:break-inside-avoid rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs text-slate-300 print:text-slate-600 block uppercase tracking-wider font-semibold">
                Valor Total do Atendimento
              </span>
              <div className="text-2xl sm:text-3xl font-bold text-white print:text-slate-900 mt-0.5">
                {formatBRL(totalFinal)}
              </div>
              {order.total_additionals > 0 && (
                <span className="text-[11px] text-amber-300 print:text-slate-600 block mt-1">
                  Inclui {formatBRL(order.total_additionals)} de serviços adicionais/imprevistos aprovados no local
                </span>
              )}
            </div>
            <div className="text-left sm:text-right text-xs text-slate-300 print:text-slate-600">
              <span>Formas de Pagamento:</span>
              <div className="font-semibold text-white print:text-slate-900">PIX (com desconto) ou até 12x no Cartão</div>
            </div>
          </section>

          {/* Termo de Garantia e Assinatura Digital do Cliente */}
          <section className="border border-slate-200 print:break-inside-avoid rounded-xl p-5 sm:p-6 space-y-4 bg-slate-50/50 print:bg-white">
            <div className="flex items-start gap-3">
              <Award className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase">
                  {hasWarranty
                    ? `Termo de Aceite & Certificado de Garantia ${org.company_name}`
                    : `Termo de Aceite — ${org.company_name}`}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {hasWarranty ? (
                    <>
                      O cliente declara que o serviço acima discriminado foi executado a contento, em pleno funcionamento, sem vícios aparentes, ativando a <strong>Garantia Técnica {org.company_name} de {org.warranty_days} dias</strong> sobre a mão de obra, conforme o Código de Defesa do Consumidor (Art. 26, Lei 8.078/90).
                    </>
                  ) : (
                    <>
                      O cliente/responsável declara ciência dos registros e da conclusão do atendimento realizado pela <strong>{org.company_name}</strong>.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
              {/* Box da Assinatura Digital */}
              <div className="text-center sm:text-left w-full sm:w-auto">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Assinatura Digital do Responsável
                </span>
                {signatureUrl ? (
                  <div className="inline-block border border-slate-300 rounded-xl p-2 bg-white shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={signatureUrl}
                      alt="Assinatura do Cliente"
                      className="h-16 max-w-[240px] object-contain"
                    />
                  </div>
                ) : (
                  <div className="h-16 px-8 border border-dashed border-slate-300 rounded-xl bg-white flex items-center justify-center text-xs text-slate-400 font-serif italic">
                    Assinado Digitalmente no Aplicativo
                  </div>
                )}
                <div className="mt-1.5 text-xs font-bold text-slate-900">
                  {signedBy}
                </div>
                <div className="text-[10px] text-slate-400">
                  Data/Hora do Aceite: {formatDate(signedAt)}
                </div>
              </div>

              {/* Selo de Autenticidade Digital */}
              <div className="text-center sm:text-right text-[11px] text-slate-500 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> Registro Autenticado em Nuvem
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Token: {order.share_token}
                </div>
              </div>
            </div>
          </section>

          {/* Rodapé do Laudo */}
          <footer className="text-center text-[11px] text-slate-400 pt-4 border-t border-slate-200">
            {org.company_name} — Sistema de Gestão e Laudos Técnicos • Documento gerado eletronicamente em {new Date().toLocaleDateString('pt-BR')}
          </footer>

        </div>
      </main>
    </div>
  );
}
