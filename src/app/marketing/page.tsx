import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { AppShell } from '@/components/layout/AppShell';
import { MarketingManager } from './MarketingManager';

export const metadata: Metadata = {
  title: 'Marketing & Campanhas | ROI & Tráfego Pago',
  description: 'Acompanhe campanhas Google Ads e Meta Ads integradas ao funil de orçamentos e caixa real do ERP.',
};

export const dynamic = 'force-dynamic';

export default async function MarketingPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!isAdminOrCommercial(ctx.role)) redirect('/dashboard');

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <MarketingManager />
    </AppShell>
  );
}
