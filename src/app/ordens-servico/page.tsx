import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import OrdensServicoManager from './OrdensServicoManager';

export const metadata = {
  title: 'Ordens de Serviço | WA Central Técnica',
  description: 'Acompanhamento de OS em campo, execução técnica e linha do tempo do cliente.',
};

export const dynamic = 'force-dynamic';

export default async function OrdensServicoPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role !== 'admin' && ctx.role !== 'technician' && ctx.role !== 'commercial') {
    redirect('/dashboard');
  }

  const { supabase, profile, role } = ctx;

  const [{ data: workOrders }, { data: workOrderEvents }] = await Promise.all([
    supabase
      .from('work_orders')
      .select('*')
      .order('scheduled_for', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('work_order_events')
      .select('id, work_order_id, event_type, title, media_urls, created_at')
      .order('created_at', { ascending: true }),
  ]);

  const allOrders = workOrders || [];
  const allEvents = workOrderEvents || [];

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        <PageHeader
          title="Ordens de Serviço"
          description="Atendimentos em campo, registro fotográfico antes/depois, adicionais e assinatura."
        />

        <OrdensServicoManager initialOrders={allOrders} initialEvents={allEvents} userRole={role} />
      </div>
    </AppShell>
  );
}
