import { Metadata } from 'next';
import Link from 'next/link';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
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

export const metadata: Metadata = {
  title: 'Acompanhamento em Tempo Real | W.A. Climatização',
  description: 'Acompanhe a execução do seu serviço, fotos de antes/depois e aprove adicionais em tempo real.',
};

export const dynamic = 'force-dynamic';

export default async function AcompanharPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const resolvedParams = await Promise.resolve(searchParams);
  const token = resolvedParams?.token;

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4 animate-pulse" />
          <h1 className="text-xl font-bold mb-2">Acesso Inválido</h1>
          <p className="text-slate-400 text-sm mb-6">
            O link de acompanhamento não foi localizado. Por favor, verifique a mensagem enviada pelo WhatsApp.
          </p>
          <a
            href="https://wa.me/5519971011131"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition text-sm"
          >
            <MessageSquare className="w-4 h-4" />
            Falar com a Central W.A.
          </a>
        </div>
      </div>
    );
  }

  const supabase = createAdminSupabase();

  // 1. Busca por work_orders (pelo share_token da OS ou pelo share_token do quote correspondente)
  let workOrder = null;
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

      if (woByQuote) workOrder = woByQuote;
    }
  }

  const org = await getOrganizationSettings(workOrder?.tenant_id);

  if (!workOrder) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <Snowflake className="w-12 h-12 text-sky-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Atendimento em Preparação</h1>
          <p className="text-slate-400 text-sm mb-6">
            Sua proposta foi registrada e nossa equipe está preparando a escala técnica. Assim que o técnico for despachado, a linha do tempo entrará ao vivo aqui.
          </p>
          <a
            href={`https://wa.me/${org.whatsapp}`}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white transition text-sm"
          >
            <MessageSquare className="w-4 h-4" />
            Falar com a Equipe {org.company_name}
          </a>
        </div>
      </div>
    );
  }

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
          <p>{org.company_name} • Atendimento Técnico ao Vivo • {org.city} - {org.state}</p>
          <p>Suporte direto com nosso plantão técnico: {org.phone}</p>
        </div>
      </div>
    </div>
  );
}
