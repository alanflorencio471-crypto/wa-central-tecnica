import { Metadata } from 'next';
import Link from 'next/link';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { 
  Snowflake, 
  CheckCircle2, 
  Clock, 
  Wrench, 
  MapPin, 
  Phone, 
  MessageSquare,
  Camera,
  AlertTriangle,
  Radio,
  AirVent
} from 'lucide-react';
import AcompanharLiveClient from './AcompanharLiveClient';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string };
}): Promise<Metadata> {
  try {
    const token = (searchParams?.token || '').trim();
    if (!token) return { title: 'Acompanhamento de Atendimento' };
    const admin = createAdminSupabase();
    const { data: wo } = await admin
      .from('work_orders')
      .select('order_number, customer_name, tenant_id')
      .eq('share_token', token)
      .maybeSingle();
    const org = await getOrganizationSettings(wo?.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(wo?.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = wo ? `${company} — Acompanhamento ${wo.order_number}` : `${company} — Acompanhamento`;
    const description = wo
      ? `Acompanhe o atendimento de ${wo.customer_name} em tempo real.`
      : 'Acompanhe a execução do seu atendimento em tempo real.';
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: `${baseUrl}/acompanhar?token=${encodeURIComponent(token)}`,
        title,
        description,
        siteName: company,
        ...(org.logo_url ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] } : {}),
      },
    };
  } catch {
    return { title: 'Acompanhamento de Atendimento' };
  }
}

export const dynamic = 'force-dynamic';

export default async function AcompanharPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const resolvedParams = await Promise.resolve(searchParams);
  const token = resolvedParams?.token;

  const supabase = createAdminSupabase();

  // 1. Busca por work_orders (pelo share_token da OS ou pelo share_token do quote correspondente)
  let workOrder = null;
  if (token) {
    const { data: woByToken } = await supabase
      .from('work_orders')
      .select('*')
      .eq('share_token', token)
      .maybeSingle();

    if (woByToken) {
      workOrder = woByToken;
    } else {
      // Tenta encontrar pelo token da proposta (quote)
      const { data: quote } = await supabase
        .from('quotes')
        .select('id')
        .eq('share_token', token)
        .maybeSingle();

      if (quote) {
        const { data: woByQuote } = await supabase
          .from('work_orders')
          .select('*')
          .eq('quote_id', quote.id)
          .maybeSingle();
        workOrder = woByQuote;
      }
    }
  } else {
    // SEGURANÇA: sem token não exibe nenhuma OS (antes mostrava a mais recente de qualquer empresa)
    workOrder = null;
  }

  if (!workOrder) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Radio className="w-12 h-12 text-sky-400 mx-auto mb-4 animate-pulse" />
          <h1 className="text-xl font-bold mb-2">Acesso Inválido</h1>
          <p className="text-slate-400 text-sm">
            O link de acompanhamento não foi localizado. Por favor, verifique a mensagem enviada pelo WhatsApp
            ou fale diretamente com a empresa que realizou o seu atendimento.
          </p>
        </div>
      </div>
    );
  }

  const org = await getOrganizationSettings(workOrder?.tenant_id);

  // 2. Busca eventos da Ordem de Serviço (fotos antes/depois, imprevistos, check-in)
  const { data: events } = await supabase
    .from('work_order_events')
    .select('*')
    .eq('work_order_id', workOrder.id)
    .order('created_at', { ascending: true });

  return (
    <div className="min-h-screen bg-slate-100 py-6 sm:py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        
        {/* Componente Interativo com Realtime */}
        <AcompanharLiveClient 
          initialWorkOrder={workOrder}
          initialEvents={events || []}
          org={org}
        />

        {/* Rodapé Seguro */}
        <div className="text-center text-xs text-slate-400 space-y-1 py-4">
          <p>
            {[org.company_name, 'Acompanhamento ao Vivo', [org.city, org.state].filter(Boolean).join(' - ')]
              .filter(Boolean)
              .join(' • ')}
          </p>
          {(org.phone || org.whatsapp) && <p>Contato: {org.phone || org.whatsapp}</p>}
        </div>
      </div>
    </div>
  );
}
