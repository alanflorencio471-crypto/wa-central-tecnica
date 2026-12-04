import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import { AppShell } from '@/components/layout/AppShell';
import { FinanceiroManager } from './FinanceiroManager';

export const metadata: Metadata = {
  title: 'Financeiro | Contas a Receber & Fluxo de Caixa',
  description: 'Controle financeiro multi-tenant: contas a receber, despesas, contratos e fluxo de caixa.',
};

export const dynamic = 'force-dynamic';

export default async function FinanceiroPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!isAdminRole(ctx.role)) redirect('/dashboard');

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <FinanceiroManager />
    </AppShell>
  );
}
