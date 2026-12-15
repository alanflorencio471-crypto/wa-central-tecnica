import { redirect } from 'next/navigation';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { TrilhasManager } from './TrilhasManager';

export const metadata = {
  title: 'Trilhas de Aprendizagem | SF Solution',
  description: 'Trilhas nos 4 formatos, Revisão D+1 e Relatório com Mapa de Aprendizagem.',
};

export const dynamic = 'force-dynamic';

export default async function TrilhasPage({
  searchParams,
}: {
  searchParams?: { aluno?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const org = await getOrganizationSettings(ctx.tenantId);
  if (org.segment === 'climatizacao') {
    redirect('/dashboard');
  }

  const admin = createAdminSupabase();
  const [{ data: trails }, { data: customers }] = await Promise.all([
    admin
      .from('learning_trails')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .order('updated_at', { ascending: false }),
    admin
      .from('customers')
      .select('id, name, phone, metadata')
      .eq('tenant_id', ctx.tenantId)
      .order('name', { ascending: true }),
  ]);

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-4">
        <PageHeader
          title="Trilhas de Aprendizagem (Aula & Casa)"
          description="Inicie exercícios interativos durante a aula com o aluno ou envie missões do 1º ao 5º Ano para praticar em casa."
        />
        <TrilhasManager
          initialTrails={trails || []}
          customers={customers || []}
          segment={org.segment}
          initialCustomerId={searchParams?.aluno?.trim() || undefined}
        />
      </div>
    </AppShell>
  );
}
