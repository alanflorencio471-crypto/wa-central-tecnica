import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { getOrganizationSettings } from '@/lib/organization';
import { getBusinessSkill } from '@/lib/business-skills';
import { sanitizeCustomerForActor } from '@/lib/clinical-access';
import { ClientesManager, type CustomerPortfolioItem } from './ClientesManager';

export const metadata = {
  title: 'Portfólio de Clientes | Central Operacional',
  description: 'Base unificada de clientes, CPF/CNPJ, histórico de atendimentos e faturamento.',
};

export const dynamic = 'force-dynamic';

export default async function ClientesPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  const isClinicalUser = ctx.user?.user_metadata?.is_clinical_professional === true;
  if (!isAdminOrCommercial(ctx.role) && !isClinicalUser) redirect('/dashboard');

  const admin = createAdminSupabase();
  const [org, { data: customers }, { data: quotes }, { data: workOrders }, { data: members }, { data: profiles }] = await Promise.all([
    getOrganizationSettings(ctx.tenantId),
    admin
      .from('customers')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .order('created_at', { ascending: false })
      .limit(500),
    admin
      .from('quotes')
      .select('id, customer_id, customer_name, customer_phone, total, status, created_at')
      .eq('tenant_id', ctx.tenantId)
      .limit(500),
    admin
      .from('work_orders')
      .select('id, customer_name, customer_phone, status, total_service, total_additionals, created_at')
      .eq('tenant_id', ctx.tenantId)
      .limit(500),
    admin
      .from('tenant_memberships')
      .select('user_id, role')
      .eq('tenant_id', ctx.tenantId)
      .eq('status', 'active'),
    admin
      .from('profiles')
      .select('id, full_name, email')
      .eq('status', 'active'),
  ]);

  const actor = {
    userId: ctx.user.id,
    role: ctx.role,
    tenantId: ctx.tenantId,
    isPlatformAdmin: ctx.isPlatformAdmin,
  };
  const profileMap = new Map((profiles || []).map((p: any) => [p.id, p]));
  const professionals = (members || [])
    .filter((m: any) => m.role !== 'client')
    .map((m: any) => {
      const p: any = profileMap.get(m.user_id);
      return {
        id: m.user_id,
        full_name: p?.full_name || p?.email || 'Profissional',
        role: m.role,
      };
    });

  const portfolio: CustomerPortfolioItem[] = (customers || []).map((rawC: any) => {
    const c = sanitizeCustomerForActor(rawC, actor, org.segment);
    const cleanPhone = String(c.phone || '').replace(/\D/g, '');
    const lowerName = String(c.name || '').trim().toLowerCase();

    const relQuotes = (quotes || []).filter(
      (q: any) =>
        q.customer_id === c.id ||
        (cleanPhone && String(q.customer_phone || '').replace(/\D/g, '') === cleanPhone) ||
        (lowerName && String(q.customer_name || '').trim().toLowerCase() === lowerName)
    );
    const relWOs = (workOrders || []).filter(
      (w: any) =>
        (cleanPhone && String(w.customer_phone || '').replace(/\D/g, '') === cleanPhone) ||
        (lowerName && String(w.customer_name || '').trim().toLowerCase() === lowerName)
    );

    const totalRevenue = relWOs.reduce(
      (sum: number, w: any) => sum + (Number(w.total_service) || 0) + (Number(w.total_additionals) || 0),
      0
    );

    return {
      id: c.id,
      name: c.name,
      phone: c.phone || '',
      city: c.city || '',
      address: c.address || '',
      cpf_cnpj: c.cpf_cnpj || '',
      email: c.email || '',
      notes: c.notes || '',
      share_token: c.share_token || null,
      metadata: c.metadata || {},
      created_at: c.created_at,
      quotesCount: relQuotes.length,
      workOrdersCount: relWOs.length,
      totalRevenue,
    };
  });

  const skill = getBusinessSkill(org.segment, org.slug);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-4">
        <PageHeader
          title={skill.labels.portfolioTitle}
          description={`Base de ${skill.labels.customers.toLowerCase()} da empresa com dados fiscais (CPF/CNPJ), contato rápido e histórico.`}
        />
        <ClientesManager
          initialCustomers={portfolio}
          segment={org.segment}
          currentUserId={ctx.user.id}
          userRole={ctx.role}
          professionals={professionals}
        />
      </div>
    </AppShell>
  );
}
