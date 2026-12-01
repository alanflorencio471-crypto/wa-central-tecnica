import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getPricingTable } from '@/lib/pricing-server';
import { AppShell } from '@/components/layout/AppShell';
import { DollarSign } from 'lucide-react';
import PricingManager from './PricingManager';

export const metadata = {
  title: 'Tabela de Preços | W.A. ERP & Central Técnica',
  description: 'Defina os valores de mão de obra, materiais, parte elétrica e extras usados nos orçamentos.',
};

export const dynamic = 'force-dynamic';

export default async function PrecosPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role !== 'admin' && ctx.role !== 'commercial') redirect('/dashboard');

  const pricing = await getPricingTable(ctx.supabase);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <DollarSign className="w-7 h-7 text-sky-600" />
            Tabela de Preços (Mão de Obra & Materiais)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Ajuste os valores base de mercado da empresa. Tudo que você salvar aqui passa a valer na hora na Gestão de Orçamentos.
          </p>
        </div>

        <PricingManager initialPricing={pricing} />
      </div>
    </AppShell>
  );
}
