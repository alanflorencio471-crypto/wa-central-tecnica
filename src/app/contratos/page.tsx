import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { listServiceContracts } from '@/lib/service-contracts';
import { listWorkOrdersByContract } from '@/lib/contract-work-order';
import { ContractsManager } from './ContractsManager';

export const metadata: Metadata = {
  title: 'Contratos Corporativos & Subcontratação | Central Operacional',
  description: 'Gestão de contratos corporativos de manutenção recorrente (CAG / Água Gelada / Subcontratação — não PMOC).',
};

export const dynamic = 'force-dynamic';

export default async function ContratosPage({
  searchParams,
}: {
  searchParams?: { id?: string; tab?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const [contracts, workOrdersByContract] = await Promise.all([
    listServiceContracts(ctx.tenantId),
    listWorkOrdersByContract(ctx.tenantId),
  ]);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <ContractsManager
        initialContracts={contracts}
        initialWorkOrdersByContract={workOrdersByContract}
        initialSelectedId={searchParams?.id}
        initialTab={searchParams?.tab}
        userRole={ctx.role}
      />
    </AppShell>
  );
}
