import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isStaffRole } from '@/lib/security';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { getOrganizationSettings } from '@/lib/organization';
import { getBusinessSkill } from '@/lib/business-skills';
import OrdensServicoManager from './OrdensServicoManager';

export const metadata = {
  title: 'Ordens de Serviço | WA Central Técnica',
  description: 'Acompanhamento de OS em campo, execução técnica e linha do tempo do cliente.',
};

export const dynamic = 'force-dynamic';

export default async function OrdensServicoPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!isStaffRole(ctx.role)) {
    redirect('/dashboard');
  }

  const { supabase, profile, role, tenantId } = ctx;
  const admin = createAdminSupabase();

  const [{ data: workOrders }, { data: workOrderEvents }, authUsersRes] = await Promise.all([
    supabase
      .from('work_orders')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('scheduled_for', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('work_order_events')
      .select('id, work_order_id, event_type, title, media_urls, created_at')
      .order('created_at', { ascending: true }),
    admin.auth.admin.listUsers({ perPage: 200 }),
  ]);

  const technicianPhones: Record<string, string> = {};
  for (const u of authUsersRes?.data?.users || []) {
    const phone = String(u.user_metadata?.phone || '').replace(/\D/g, '');
    if (phone.length >= 10) {
      technicianPhones[u.id] = phone;
    }
  }

  const allOrders = workOrders || [];
  const allEvents = workOrderEvents || [];
  const org = await getOrganizationSettings(tenantId);
  const skill = getBusinessSkill(org.segment, org.slug);
  const isHvac = !org.segment || org.segment === 'climatizacao';

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        <PageHeader
          title={skill.labels.orders}
          description={
            isHvac
              ? 'Atendimentos em campo, registro fotográfico antes/depois, adicionais e assinatura.'
              : `Acompanhamento de ${skill.labels.orders.toLowerCase()}, status em tempo real e registros.`
          }
        />

        <OrdensServicoManager
          initialOrders={allOrders}
          initialEvents={allEvents}
          userRole={role}
          technicianPhones={technicianPhones}
        />
      </div>
    </AppShell>
  );
}
