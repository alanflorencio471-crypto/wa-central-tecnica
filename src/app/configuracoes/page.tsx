import { Metadata } from 'next';
import { getOrganizationSettings } from '@/lib/organization';
import { ConfiguracoesManager } from './ConfiguracoesManager';

export const metadata: Metadata = {
  title: 'Configurações da Empresa (SaaS) | WA Central Técnica',
  description: 'Gerenciamento de dados da empresa prestadora, chave PIX, prazos de garantia e suporte.',
};

export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const settings = await getOrganizationSettings();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <ConfiguracoesManager initialSettings={settings} />
    </div>
  );
}
