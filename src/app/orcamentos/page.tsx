import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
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

  const [{ data: quotes }, pricing] = await Promise.all([
    supabase
      .from('quotes')
      .select('*, work_orders(id, order_number, scheduled_for, technician_name, status)')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false }),
    getPricingTable(supabase, tenantId),
  ]);

  const allQuotes = quotes || [];
  const pendentes = allQuotes.filter((q) => q.status === 'Pendente');
  const aprovados = allQuotes.filter((q) => q.status === 'Aprovado');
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
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                <span className="text-slate-500">Conversão: </span>
                <strong className="text-slate-900">
                  {allQuotes.length > 0 ? Math.round((aprovados.length / allQuotes.length) * 100) : 0}%
                </strong>
              </div>
            </div>
          }
        />

        <OrcamentosManager initialQuotes={allQuotes} pricing={pricing} />
      </div>
    </AppShell>
  );
}
