import { Metadata } from 'next';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { SimuladorClient } from './SimuladorClient';

export const metadata: Metadata = {
  title: 'Simulador da Jornada Completa | WA Ar Condicionado',
  description: 'Simulação interativa ponta a ponta da jornada do cliente, orçamento, despacho, execução e baixa de estoque.',
};

export default async function SimuladorPage() {
  const ctx = await getAuthenticatedUserContext().catch(() => null);

  const userName = ctx?.profile?.full_name || 'WA Ar Condicionado';
  const role = ctx?.role || 'admin';

  return (
    <AppShell userName={userName} role={role}>
      <SimuladorClient />
    </AppShell>
  );
}
