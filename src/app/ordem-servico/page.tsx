import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  MapPin,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { PrintOsButton } from './PrintOsButton';
import { OrdemServicoModeSwitch } from './OrdemServicoModeSwitch';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string; os?: string };
}): Promise<Metadata> {
  try {
    const token = (searchParams?.token || '').trim();
    if (!token) return { title: 'Ordem de Serviço' };
    const admin = createAdminSupabase();
    const { data: order } = await admin
      .from('work_orders')
      .select('order_number, customer_name, service_type, equipment_brand, tenant_id')
      .eq('share_token', token)
      .maybeSingle();
    if (!order) return { title: 'Ordem de Serviço' };
    const org = await getOrganizationSettings(order.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(order.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = `${company} — Ordem de Serviço ${order.order_number}`;
    const description = `Atendimento programado para ${order.customer_name}${
      order.equipment_brand ? ` (${order.equipment_brand})` : ''
    }`;
    const osSuffix = searchParams?.os ? `&os=${encodeURIComponent(searchParams.os)}` : '';
    const canonicalUrl = `${baseUrl}/ordem-servico?token=${encodeURIComponent(token)}${osSuffix}`;
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: canonicalUrl,
        title,
        description,
        siteName: company,
        ...(org.logo_url
          ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] }
          : {}),
      },
      twitter: {
        card: 'summary',
        title,
        description,
        ...(org.logo_url ? { images: [org.logo_url] } : {}),
      },
    };
  } catch {
    return { title: 'Ordem de Serviço' };
  }
}

function formatBRL(val?: number | null) {
  return (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatScheduleBr(iso?: string | null) {
  if (!iso) return 'A confirmar / Agendamento em definição';
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function stripInternalTags(notes?: string | null): string {
  return String(notes || '')
    .replace(/\[CONTRATO_ID:[^\]]+\]\s*/gi, '')
    .trim();
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pendente: {
    label: 'Programada / Autorizada para Execução',
    cls: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  em_deslocamento: {
    label: 'Equipe em Deslocamento',
    cls: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  },
  em_andamento: {
    label: 'Em Execução no Local',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  aguardando_aprovacao: {
    label: 'Aguardando Aprovação do Cliente',
    cls: 'bg-amber-50 text-amber-900 border-amber-200',
  },
  concluida: {
    label: 'Serviço Concluído',
    cls: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  cancelada: {
    label: 'Cancelada',
    cls: 'bg-rose-50 text-rose-900 border-rose-200',
  },
};

export default async function OrdemServicoClientDocPage({
  searchParams,
}: {
  searchParams: { token?: string; os?: string; tipo?: string };
}) {
  const token = (searchParams?.token || '').trim();
  if (!token) notFound();

  const admin = createAdminSupabase();
  const { data: order } = await admin
    .from('work_orders')
    .select('*')
    .eq('share_token', token)
    .maybeSingle();

  if (!order) notFound();

  const org = await getOrganizationSettings(order.tenant_id || 'wa-climatizacao');
  const st = STATUS_META[order.status] || STATUS_META.pendente;
  const checklistItems: Array<{ id: string; label: string; checked?: boolean }> = Array.isArray(
    order.checklist?.items
  )
    ? order.checklist.items
    : [];
  const cleanNotes = stripInternalTags(order.technician_notes);
  const totalAmount = (Number(order.total_service) || 0) + (Number(order.total_additionals) || 0);
  const initialMode: 'nr1' | 'tecnica' = searchParams?.tipo === 'tecnica' ? 'tecnica' : 'nr1';
  const todayBr = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const defaultWorkerName = order.technician_name || org.responsible_name || 'William Andrade Mata';
  const defaultActivities =
    order.service_type && order.service_type.toLowerCase().includes('manuten')
      ? 'Realiza manutenção preventiva e corretiva em equipamentos de Ar Condicionado, filtros de água gelada e dutos'
      : 'Realiza instalações e manutenção de dutos e equipamentos de Ar Condicionado';

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-3 sm:px-6 print:bg-white print:p-0">
      <OrdemServicoModeSwitch
        initialMode={initialMode}
        nr1Props={{
          org,
          orderNumber: order.order_number,
          token,
          defaultWorkerName,
          defaultActivities,
          defaultDateBr: todayBr,
        }}
        technicalChildren={
          <>
      {/* Barra superior para o Cliente (oculta na impressão) */}
      <div className="print:hidden max-w-4xl mx-auto mb-4 bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="text-xs text-slate-600">
          <strong className="text-slate-900">{org.company_name}</strong> · Ordem de Serviço{' '}
          <span className="font-mono font-bold text-slate-900">{order.order_number}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/acompanhar?token=${token}`}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Acompanhar em Tempo Real
          </Link>
          {order.status === 'concluida' && (
            <Link
              href={`/laudo?token=${token}`}
              className="h-9 px-3 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Ver Laudo &amp; Garantia
            </Link>
          )}
          <PrintOsButton />
        </div>
      </div>

      {/* Folha A4 da Ordem de Serviço */}
      <main className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6 print:shadow-none print:border-none print:rounded-none print:p-4">
        {/* Cabeçalho da Empresa + Número da OS */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-slate-900">
          <div className="flex items-center gap-3.5">
            {org.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={org.logo_url}
                alt={org.company_name}
                className="h-16 w-auto max-w-[150px] object-contain"
              />
            )}
            <div>
              <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                {org.trade_name || org.company_name}
              </h1>
              <p className="text-xs text-slate-600">
                {org.cnpj ? `CNPJ: ${org.cnpj} · ` : ''}
                {org.phone ? `Tel/WhatsApp: ${org.phone}` : ''}
              </p>
              {org.email && <p className="text-xs text-slate-500">{org.email}</p>}
            </div>
          </div>

          <div className="sm:text-right space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
              Ordem de Serviço / Autorização Técnica
            </span>
            <div className="text-xl font-black font-mono text-slate-900">{order.order_number}</div>
            <span className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
              {st.label}
            </span>
          </div>
        </header>

        {/* Quadro 1: Dados do Cliente, Local e Agendamento */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <Building2 className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Cliente / Contratante
                </span>
                <strong className="text-sm text-slate-900">{order.customer_name}</strong>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Local de Execução
                </span>
                <span className="text-slate-800 font-medium">
                  {order.customer_address || 'Conforme cadastro / contrato'}
                  {order.customer_city ? ` — ${order.customer_city}` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Data / Período Programado
                </span>
                <strong className="text-slate-900">{formatScheduleBr(order.scheduled_for)}</strong>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <User className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Responsável Técnico / Equipe
                </span>
                <span className="text-slate-800 font-medium">
                  {order.technician_name || org.responsible_name || org.company_name}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Quadro 2: Escopo do Serviço */}
        <section className="space-y-2 text-xs">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-sky-700" />
            1. Escopo do Serviço &amp; Referência
          </h2>
          <div className="border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">
                  Tipo de Atendimento / Origem
                </span>
                <strong className="text-slate-900 capitalize">
                  {order.service_type || 'Manutenção Técnica'}
                  {order.equipment_brand ? ` · ${order.equipment_brand}` : ''}
                  {order.equipment_model ? ` — ${order.equipment_model}` : ''}
                </strong>
              </div>
              {totalAmount > 0 && (
                <div className="sm:text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Valor Previsto / Ciclo
                  </span>
                  <strong className="text-sm font-black text-slate-900">{formatBRL(totalAmount)}</strong>
                </div>
              )}
            </div>
            {cleanNotes && (
              <p className="text-slate-700 leading-relaxed pt-2 border-t border-slate-100">
                {cleanNotes}
              </p>
            )}
          </div>
        </section>

        {/* Quadro 3: Checklist de Equipamentos / Pontos Programados */}
        {checklistItems.length > 0 && (
          <section className="space-y-2 text-xs">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <ClipboardList className="w-3.5 h-3.5 text-sky-700" />
              2. Relação de Equipamentos / Atividades Previstas ({checklistItems.length})
            </h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
                {checklistItems.map((item, idx) => (
                  <div key={item.id || idx} className="bg-white px-3.5 py-2 flex items-center gap-2">
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center text-[10px] font-bold shrink-0 ${
                        order.status === 'concluida' && item.checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 text-slate-400'
                      }`}
                    >
                      {order.status === 'concluida' && item.checked ? '✓' : idx + 1}
                    </span>
                    <span className="text-slate-800 truncate">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Quadro 4: Liberação / Ciência */}
        <section className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
          <div className="space-y-6">
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              Documento emitido para programação, liberação de portaria/acesso e conferência do escopo técnico.
            </p>
            <div className="pt-6 border-t border-slate-300 text-center text-[11px] text-slate-600">
              <strong>{org.trade_name || org.company_name}</strong>
              <br />
              Equipe Técnica / Responsável
            </div>
          </div>
          <div className="space-y-6 flex flex-col justify-end">
            <div className="pt-6 border-t border-slate-300 text-center text-[11px] text-slate-600">
              <strong>{order.customer_name}</strong>
              <br />
              Responsável no Local / Liberação de Acesso
            </div>
          </div>
        </section>
      </main>
          </>
        }
      />
    </div>
  );
}
