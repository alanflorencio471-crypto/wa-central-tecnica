import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { Calendar } from 'lucide-react';
import AgendaManager from './AgendaManager';
import { getAgendaConfig } from '@/lib/agenda-config-server';
import { getOrganizationSettings } from '@/lib/organization';

export const metadata = {
  title: 'Agenda & Escala | WA Central Técnica',
  description: 'Controle de agendamentos aprovados, definição de datas, períodos e alocação de técnicos.',
};

export const dynamic = 'force-dynamic';

export default async function AgendaPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, tenantId } = ctx;
  const admin = createAdminSupabase();

  const [
    { data: workOrders },
    { data: tenantMembers },
    { data: profiles },
    { data: userRoles },
    authUsersRes,
    agendaConfig,
    org,
  ] = await Promise.all([
    admin
      .from('work_orders')
      .select('*, quotes(quote_number, share_token)')
      .eq('tenant_id', tenantId)
      .neq('status', 'cancelada')
      .order('scheduled_for', { ascending: true, nullsFirst: true })
      .order('created_at', { ascending: false }),
    admin
      .from('tenant_memberships')
      .select('user_id, role')
      .eq('tenant_id', tenantId)
      .eq('status', 'active'),
    admin
      .from('profiles')
      .select('id, full_name, email, status')
      .eq('status', 'active')
      .order('full_name', { ascending: true }),
    admin.from('user_roles').select('user_id, role'),
    admin.auth.admin.listUsers({ perPage: 200 }),
    getAgendaConfig(admin, tenantId),
    getOrganizationSettings(tenantId),
  ]);

  const tenantMemberRoles = new Map<string, string>(
    (tenantMembers || []).map((m: any) => [m.user_id, m.role])
  );
  const hasMembershipTable = Array.isArray(tenantMembers) && tenantMembers.length > 0;

  const phoneByUser = new Map<string, string>(
    (authUsersRes?.data?.users || []).map((u: any) => [
      u.id,
      String(u.user_metadata?.phone || '').replace(/\D/g, ''),
    ])
  );
  const metaRoleByUser = new Map<string, string>(
    (authUsersRes?.data?.users || [])
      .filter((u: any) => u.app_metadata?.role)
      .map((u: any) => [u.id, String(u.app_metadata.role)])
  );

  const roleByUser = new Map<string, string>(
    (userRoles || []).map((r: any) => [r.user_id, r.role])
  );

  const isEdu = org.segment === 'educacao';
  const isHealth = org.segment === 'saude_estetica';

  // Na W.A. Climatização preserva filtro estrito (William + técnicos reais).
  // Em Educação e Saúde inclui professores/psicólogos que também são owner/admin/manager do tenant.
  const SEED_NON_TECH = new Set([
    'tecnico@waarcondicionado.com.br',
    'testewa@waarcondicionado.com.br',
    'natalia@waarcondicionado.com.br',
    'flavia@waarcondicionado.com.br',
  ]);
  const technicians = (profiles || [])
    .filter((p: any) => (!hasMembershipTable ? true : tenantMemberRoles.has(p.id)))
    .map((p: any) => {
      const memberRole = tenantMemberRoles.get(p.id);
      const metaRole = metaRoleByUser.get(p.id);
      return {
        id: p.id,
        full_name: p.full_name,
        email: p.email,
        role: memberRole || (metaRole === 'commercial' ? 'commercial' : (roleByUser.get(p.id) || 'technician')),
        phone: phoneByUser.get(p.id) || null,
      };
    })
    .filter((p: any) => {
      const lowerEmail = (p.email || '').toLowerCase();
      if (SEED_NON_TECH.has(lowerEmail)) return false;
      if (isEdu || isHealth) {
        return ['owner', 'admin', 'manager', 'technician'].includes(p.role);
      }
      return lowerEmail === 'william@waarcondicionado.com.br' || p.role === 'technician';
    });

  const pageTitle = isEdu ? 'Agenda de Aulas' : isHealth ? 'Agenda de Sessões' : 'Agenda & Escala';
  const pageSubtitle = isEdu
    ? 'Organize horários livres, marque aulas para alunos e acompanhe presenças.'
    : isHealth
    ? 'Organize horários livres, marque sessões e acompanhe atendimentos.'
    : 'Defina datas, aloque técnicos e configure sua disponibilidade de atendimento.';

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">{pageTitle}</h1>
          <p className="text-xs text-slate-500 mt-0.5">{pageSubtitle}</p>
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
