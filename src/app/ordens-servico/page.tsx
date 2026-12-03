import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import OrdensServicoManager from './OrdensServicoManager';

export const metadata = {
  title: 'Ordens de Serviço | WA Central Técnica',
  description: 'Acompanhamento de OS em campo, execução técnica e linha do tempo do cliente.',
};

export const dynamic = 'force-dynamic';

export default async function OrdensServicoPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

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
  const pendentes = allOrders.filter((o) => o.status === 'pendente');
  const emAndamento = allOrders.filter((o) => o.status === 'em_andamento' || o.status === 'em_deslocamento');
  const concluidas = allOrders.filter((o) => o.status === 'concluida');

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-5">
        {/* Cabeçalho + Resumo compacto */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Ordens de Serviço
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Atendimentos técnicos em campo vinculados aos orçamentos aprovados.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-medium">
              Pendentes: <strong>{pendentes.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-50 text-sky-700 border border-sky-200 font-medium">
              Em andamento: <strong>{emAndamento.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
              Concluídas: <strong>{concluidas.length}</strong>
            </span>
          </div>
        </div>

        {/* Gerenciador */}
        <OrdensServicoManager initialOrders={allOrders} initialEvents={allEvents} userRole={role} />
      </div>
    </AppShell>
  );
}
