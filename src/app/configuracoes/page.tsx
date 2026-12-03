import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { getOrganizationSettings } from '@/lib/organization';
import { ConfiguracoesManager } from './ConfiguracoesManager';

export const metadata: Metadata = {
  title: 'Configurações da Empresa | WA Central Técnica',
  description: 'Gerenciamento de dados da empresa prestadora, chave PIX, prazos de garantia e suporte.',
};

export const dynamic = 'force-dynamic';

export default async function ConfiguracoesPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role !== 'admin' && ctx.role !== 'owner') redirect('/dashboard');

  const settings = await getOrganizationSettings(ctx.tenantId);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <ConfiguracoesManager initialSettings={settings} />
    </AppShell>
  );
}
