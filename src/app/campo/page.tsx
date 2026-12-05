import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { CampoClient } from './CampoClient';

export const dynamic = 'force-dynamic';

export default async function CampoPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = (searchParams.token || '').trim();
  if (!token || token.length < 16) notFound();

  const admin = createAdminSupabase();
  const { data: wo } = await admin
    .from('work_orders')
    .select('*')
    .eq('share_token', token)
    .maybeSingle();

  if (!wo) notFound();

  const [{ data: events }, org] = await Promise.all([
    admin
      .from('work_order_events')
      .select('*')
      .eq('work_order_id', wo.id)
      .order('created_at', { ascending: true }),
    getOrganizationSettings(wo.tenant_id || 'wa-climatizacao'),
  ]);

  return (
    <CampoClient
      workOrder={wo}
      initialEvents={events || []}
      token={token}
      companyName={org.company_name}
      primaryColor={org.primary_color || '#0B2545'}
    />
  );
}
