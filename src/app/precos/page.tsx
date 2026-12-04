import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getPricingTable } from '@/lib/pricing-server';
import { AppShell } from '@/components/layout/AppShell';
import PricingManager from './PricingManager';

export const metadata = {
  title: 'Tabela de Preços | W.A. ERP & Central Técnica',
  description: 'Defina os valores de mão de obra, materiais, parte elétrica e extras usados nos orçamentos.',
};

export const dynamic = 'force-dynamic';

export default async function PrecosPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!isAdminOrCommercial(ctx.role)) redirect('/dashboard');

  const pricing = await getPricingTable(ctx.supabase);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Tabela de Preços
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Valores base de mão de obra, materiais, elétrica e extras aplicados automaticamente nos orçamentos.
          </p>
        </div>

        <PricingManager initialPricing={pricing} />
      </div>
    </AppShell>
  );
}
