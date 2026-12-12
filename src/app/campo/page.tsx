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

  const [{ data: events }, org, quoteRes] = await Promise.all([
    admin
      .from('work_order_events')
      .select('*')
      .eq('work_order_id', wo.id)
      .order('created_at', { ascending: true }),
    getOrganizationSettings(wo.tenant_id || 'wa-climatizacao'),
    wo.quote_id
      ? admin
          .from('quotes')
          .select('id, quote_number, service_type, equipment_brand, equipment_model, equipment_btus, items, total, total_pix, notes')
          .eq('id', wo.quote_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <CampoClient
      workOrder={wo}
      initialEvents={events || []}
      approvedQuote={quoteRes?.data || null}
      token={token}
      companyName={org.company_name}
      primaryColor={org.primary_color || '#0B2545'}
    />
  );
}
