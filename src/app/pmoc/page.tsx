import { Metadata } from 'next';
import { getPmocContracts } from '@/lib/pmoc';
import { PmocManager } from './PmocManager';

export const metadata: Metadata = {
  title: 'Contratos PMOC & Manutenções Recorrentes | WA Central Técnica',
  description: 'Gestão de contratos preventivos de ar-condicionado conforme a Lei 13.589/2018.',
};

export const dynamic = 'force-dynamic';

export default async function PmocPage() {
  const contracts = await getPmocContracts();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <PmocManager initialContracts={contracts} />
    </div>
  );
}
