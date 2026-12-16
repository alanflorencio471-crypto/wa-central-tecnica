import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { getPmocContracts } from '@/lib/pmoc';
import { listWorkOrdersByContract } from '@/lib/contract-work-order';
import { PmocManager } from './PmocManager';

export const metadata: Metadata = {
  title: 'Contratos PMOC & Manutenções Recorrentes | WA Central Técnica',
  description: 'Gestão de contratos preventivos de ar-condicionado conforme a Lei 13.589/2018.',
};

export const dynamic = 'force-dynamic';

export default async function PmocPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const [contracts, workOrdersByContract] = await Promise.all([
    getPmocContracts(ctx.tenantId),
    listWorkOrdersByContract(ctx.tenantId),
  ]);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <PmocManager initialContracts={contracts} initialWorkOrdersByContract={workOrdersByContract} />
    </AppShell>
  );
}
