import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { LayoutGrid } from 'lucide-react';
import PortfolioBoard, { PortfolioItem, PortfolioStage } from './PortfolioBoard';

export const metadata = {
  title: 'Portfólio de Pedidos | W.A. ERP & Central Técnica',
  description: 'Visão consolidada do funil completo de pedidos: lead, orçamento, aprovação, agenda, campo e conclusão.',
};

export const dynamic = 'force-dynamic';

function classifyStage(quote: any | null, wo: any | null): PortfolioStage {
  if (wo) {
    if (wo.status === 'cancelada') return 'recusado';
    if (wo.status === 'concluida') return 'concluido';
    if (wo.status === 'em_deslocamento' || wo.status === 'em_andamento') return 'em_campo';
    if (wo.scheduled_for) return 'agendado';
    return 'aprovado_sem_agenda';
  }
  if (quote) {
    if (quote.status === 'Recusado' || quote.status === 'Cancelado') return 'recusado';
    if (quote.status === 'Aprovado') return 'aprovado_sem_agenda';
    if ((Number(quote.total) || 0) <= 0) return 'lead';
    return 'orcamento';
  }
  return 'lead';
}

function waTag(notes: string | null | undefined): string | null {
  const n = notes || '';
  if (n.includes('[WA:1]') || n.includes('Digitou 1')) return 'WA (1): Aprovou';
  if (n.includes('[WA:2]') || n.includes('DÚVIDA')) return 'WA (2): Dúvida';
  if (n.includes('[WA:3]')) return 'WA (3): Negociar';
  if (n.includes('[WA:4]')) return 'WA (4): Visita';
  if (n.includes('[WA:5]') || n.includes('Digitou 3')) return 'WA (5): Adiou';
  return null;
}

export default async function PortfolioPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role === 'technician' || ctx.role === 'client') redirect('/dashboard');

  const admin = createAdminSupabase();
  const [{ data: quotes }, { data: workOrders }] = await Promise.all([
    admin.from('quotes').select('*').order('created_at', { ascending: false }),
    admin.from('work_orders').select('*').order('created_at', { ascending: false }),
  ]);

  const woByQuote = new Map<string, any>();
  const standaloneWOs: any[] = [];
  (workOrders || []).forEach((wo: any) => {
    if (wo.quote_id) {
      if (!woByQuote.has(wo.quote_id)) woByQuote.set(wo.quote_id, wo);
    } else {
      standaloneWOs.push(wo);
    }
  });

  const items: PortfolioItem[] = [];

  const detectOrigin = (quoteNumber?: string | null, notes?: string | null): 'site' | 'whatsapp' | 'erp' => {
    const num = (quoteNumber || '').toUpperCase();
    const n = (notes || '').toLowerCase();
    if (num.startsWith('SITE-') || n.includes('[simulador') || n.includes('site oficial')) return 'site';
    if (n.includes('whatsapp') || n.includes('[wa') || num.startsWith('WA-')) return 'whatsapp';
    return 'erp';
  };

  (quotes || []).forEach((q: any) => {
    const wo = woByQuote.get(q.id) || null;
    items.push({
      id: `q-${q.id}`,
      stage: classifyStage(q, wo),
      origin: detectOrigin(q.quote_number, q.notes),
      quoteNumber: q.quote_number,
      orderNumber: wo?.order_number || null,
      customerName: q.customer_name,
      city: q.customer_city || 'Indaiatuba',
      address: wo?.customer_address || q.customer_address || null,
      equipment: [q.equipment_brand, q.equipment_btus ? `${q.equipment_btus} BTUs` : '']
        .filter(Boolean)
        .join(' • '),
      total: Number(wo?.total_service ?? q.total) || 0,
      scheduledFor: wo?.scheduled_for || null,
      technicianName: wo?.technician_name || null,
      waResponse: waTag(q.notes),
      quoteToken: q.share_token || null,
      woToken: wo?.share_token || null,
      woStatus: wo?.status || null,
      createdAt: q.created_at,
    });
  });

  standaloneWOs.forEach((wo: any) => {
    items.push({
      id: `wo-${wo.id}`,
      stage: classifyStage(null, wo),
      origin: detectOrigin(null, wo.notes),
      quoteNumber: null,
      orderNumber: wo.order_number,
      customerName: wo.customer_name,
      city: wo.customer_city || 'Indaiatuba',
      address: wo.customer_address || null,
      equipment: [wo.equipment_brand, wo.equipment_model].filter(Boolean).join(' • '),
      total: Number(wo.total_service) || 0,
      scheduledFor: wo.scheduled_for || null,
      technicianName: wo.technician_name || null,
      waResponse: null,
      quoteToken: null,
      woToken: wo.share_token || null,
      woStatus: wo.status || null,
      createdAt: wo.created_at,
    });
  });

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <LayoutGrid className="w-7 h-7 text-sky-600" />
            Portfólio de Pedidos (Visão Geral)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Acompanhe visualmente em qual etapa está cada cliente: do lead no site até a conclusão em campo.
          </p>
        </div>

        <PortfolioBoard items={items} />
      </div>
    </AppShell>
  );
}
