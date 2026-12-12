import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getPricingTable } from '@/lib/pricing-server';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import OrcamentosManager from './OrcamentosManager';

export const metadata = {
  title: 'Orçamentos & Propostas | Central ERP',
  description: 'Controle comercial, propostas e acompanhamento de aprovações.',
};

export const dynamic = 'force-dynamic';

export default async function OrcamentosPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!isAdminOrCommercial(ctx.role)) redirect('/dashboard');

  const { supabase, profile, role, tenantId } = ctx;
  const admin = createAdminSupabase();

  const [{ data: quotes }, pricing, { data: memberships }] = await Promise.all([
    admin
      .from('quotes')
      .select('*, work_orders(id, order_number, scheduled_for, technician_id, status, share_token, customer_address)')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    getPricingTable(supabase, tenantId),
    admin
      .from('tenant_memberships')
      .select('user_id, role')
      .eq('tenant_id', tenantId)
      .eq('status', 'active'),
  ]);

  const memberIds = (memberships || []).map((m: any) => m.user_id).filter(Boolean);
  const { data: techProfiles } = memberIds.length > 0
    ? await admin.from('profiles').select('id, full_name').in('id', memberIds)
    : { data: [] };

  const profileNameMap = new Map<string, string>(
    (techProfiles || []).map((p: any) => [p.id, p.full_name || 'Profissional'])
  );
  const technicians = (memberships || []).map((m: any) => ({
    id: m.user_id,
    full_name: profileNameMap.get(m.user_id) || 'Profissional',
    role: m.role,
  }));

  const allQuotes = quotes || [];
  const pendentes = allQuotes.filter((q) => q.status === 'Pendente');
  const aprovados = allQuotes.filter((q) => q.status === 'Aprovado');
  const aprovadosSemAgenda = aprovados.filter((q: any) => {
    const wo = Array.isArray(q.work_orders) ? q.work_orders[0] : q.work_orders;
    return !wo?.scheduled_for;
  });
  const totalAprovado = aprovados.reduce((acc, q) => acc + (Number(q.total) || 0), 0);
  const totalPendente = pendentes.reduce((acc, q) => acc + (Number(q.total) || 0), 0);

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        <PageHeader
          title="Orçamentos"
          description="Precifique leads, envie propostas e acompanhe aprovações."
          metrics={
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-500">Total: </span>
                <strong className="text-slate-900">{allQuotes.length}</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-amber-700">Pendentes: </span>
                <strong className="text-slate-900">{pendentes.length}</strong>
                <span className="text-slate-400 ml-1">
                  ({totalPendente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                </span>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-emerald-700">Aprovados: </span>
                <strong className="text-slate-900">{aprovados.length}</strong>
                <span className="text-emerald-700 ml-1">
                  ({totalAprovado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
                </span>
              </div>
              {aprovadosSemAgenda.length > 0 && (
                <div className="bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                  <span className="text-amber-900 font-semibold">Aguardando agenda: </span>
                  <strong className="text-amber-950">{aprovadosSemAgenda.length}</strong>
                </div>
              )}
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-500">Conversão: </span>
                <strong className="text-slate-900">
                  {allQuotes.length > 0 ? Math.round((aprovados.length / allQuotes.length) * 100) : 0}%
                </strong>
              </div>
            </div>
          }
        />

        <OrcamentosManager initialQuotes={allQuotes} pricing={pricing} technicians={technicians} />
      </div>
    </AppShell>
  );
}
