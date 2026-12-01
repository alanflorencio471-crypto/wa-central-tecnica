import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { 
  ClipboardList, 
  Clock, 
  Wrench, 
  CheckCircle2, 
  MapPin, 
  AirVent,
  Search,
  ExternalLink,
  MessageSquare
} from 'lucide-react';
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
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <ClipboardList className="w-7 h-7 text-sky-600" />
              Ordens de Serviço (Campo)
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Atendimentos técnicos em campo, vinculados a orçamentos aprovados e acompanhados em tempo real.
            </p>
          </div>
        </div>

        {/* Métricas */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider block">Pendentes</span>
              <span className="text-2xl font-black text-amber-700 mt-1 block">{pendentes.length}</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-sky-600 uppercase tracking-wider block">Em Andamento</span>
              <span className="text-2xl font-black text-sky-800 mt-1 block">{emAndamento.length}</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <Wrench className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider block">Concluídas</span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">{concluidas.length}</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Gerenciador */}
        <OrdensServicoManager initialOrders={allOrders} initialEvents={allEvents} userRole={role} />
      </div>
    </AppShell>
  );
}
