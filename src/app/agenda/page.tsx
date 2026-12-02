import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { Calendar } from 'lucide-react';
import AgendaManager from './AgendaManager';
import { getAgendaConfig } from '@/lib/agenda-config-server';

export const metadata = {
  title: 'Agenda & Escala | WA Central Técnica',
  description: 'Controle de agendamentos aprovados, definição de datas, períodos e alocação de técnicos.',
};

export const dynamic = 'force-dynamic';

export default async function AgendaPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role } = ctx;
  const admin = createAdminSupabase();

  const [{ data: workOrders }, { data: profiles }, { data: userRoles }, authUsersRes, agendaConfig] = await Promise.all([
    admin
      .from('work_orders')
      .select('*, quotes(quote_number, share_token)')
      .neq('status', 'cancelada')
      .order('scheduled_for', { ascending: true, nullsFirst: true })
      .order('created_at', { ascending: false }),
    admin
      .from('profiles')
      .select('id, full_name, email, status')
      .eq('status', 'active')
      .order('full_name', { ascending: true }),
    admin.from('user_roles').select('user_id, role'),
    admin.auth.admin.listUsers({ perPage: 200 }),
    getAgendaConfig(admin),
  ]);

  const phoneByUser = new Map<string, string>(
    (authUsersRes?.data?.users || []).map((u: any) => [
      u.id,
      String(u.user_metadata?.phone || '').replace(/\D/g, ''),
    ])
  );
  const metaRoleByUser = new Map<string, string>(
    (authUsersRes?.data?.users || [])
      .filter((u: any) => u.user_metadata?.role)
      .map((u: any) => [u.id, String(u.user_metadata.role)])
  );

  const roleByUser = new Map<string, string>(
    (userRoles || []).map((r: any) => [r.user_id, r.role])
  );

  // A princípio William Andrade e novos técnicos cadastrados em /admin (exclui contas seed de teste)
  const SEED_NON_TECH = new Set([
    'tecnico@waarcondicionado.com.br',
    'testewa@waarcondicionado.com.br',
    'natalia@waarcondicionado.com.br',
    'flavia@waarcondicionado.com.br',
  ]);
  const technicians = (profiles || [])
    .map((p: any) => {
      const metaRole = metaRoleByUser.get(p.id);
      return {
        id: p.id,
        full_name: p.full_name,
        email: p.email,
        role: metaRole === 'commercial' ? 'commercial' : (roleByUser.get(p.id) || 'technician'),
        phone: phoneByUser.get(p.id) || null,
      };
    })
    .filter(
      (p: any) =>
        p.email === 'william@waarcondicionado.com.br' ||
        (p.role === 'technician' && !SEED_NON_TECH.has((p.email || '').toLowerCase()))
    );

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Calendar className="w-7 h-7 text-sky-600" />
            Agenda & Escala de Atendimentos
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Visualize os pedidos aprovados aguardando data, agende dia e período e atribua o técnico responsável.
          </p>
        </div>

        <AgendaManager
          initialOrders={workOrders || []}
          technicians={technicians}
          userRole={role}
          initialAgendaConfig={agendaConfig}
        />
      </div>
    </AppShell>
  );
}
