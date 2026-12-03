import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { SuperAdminManager } from './SuperAdminManager';

export const metadata: Metadata = {
  title: 'Super-Admin SaaS | Gestão de Empresas & Planos',
  description: 'Painel central do proprietário da plataforma para gestão de tenants, planos e assinaturas.',
};

export const dynamic = 'force-dynamic';

export default async function SuperAdminPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!ctx.isPlatformAdmin && ctx.role !== 'admin' && ctx.role !== 'owner') {
    redirect('/dashboard');
  }

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <SuperAdminManager isPlatformAdmin={ctx.isPlatformAdmin} />
    </AppShell>
  );
}
