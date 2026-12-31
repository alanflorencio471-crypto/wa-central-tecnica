import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { PmocLevantamentoClient } from './PmocLevantamentoClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string };
}): Promise<Metadata> {
  const token = (searchParams?.token || '').trim();
  if (!token) return { title: 'Levantamento PMOC' };
  const admin = createAdminSupabase();
  const { data: contract } = await admin
    .from('service_contracts')
    .select('contract_number, end_client_name, tenant_id')
    .eq('share_token', token)
    .maybeSingle();
  if (!contract) return { title: 'Levantamento PMOC' };
  const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');
  const baseUrl = await getTenantPublicBaseUrl(contract.tenant_id || 'wa-climatizacao');
  const company = org.company_name || 'W.A. Climatização';
  const title = `${company} — Levantamento PMOC (${contract.end_client_name})`;
  const description = 'Envie o inventário de equipamentos e alinhe a vistoria técnica para a proposta PMOC de 36 meses.';
  return {
    metadataBase: new URL(baseUrl),
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: company,
      ...(org.logo_url ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] } : {}),
    },
  };
}

export default async function PmocLevantamentoPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = (searchParams?.token || '').trim();
  if (!token || token.length < 16) notFound();

  const admin = createAdminSupabase();
  const { data: contract } = await admin
    .from('service_contracts')
    .select('id, tenant_id, contract_number, end_client_name, partner_contact, partner_phone, notes')
    .eq('share_token', token)
    .maybeSingle();

  if (!contract) notFound();

  const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');
  let submittedAt: string | null = null;
  try {
    const parsed = JSON.parse(contract.notes || '{}');
    submittedAt = parsed?.pmoc_intake?.submittedAt || null;
  } catch {}

  return (
    <PmocLevantamentoClient
      token={token}
      contractNumber={contract.contract_number}
      clientName={contract.end_client_name || 'Cliente'}
      companyName={org.company_name || 'W.A. Climatização'}
      logoUrl={org.logo_url}
      phone={org.phone || org.whatsapp}
      initialContactName={contract.partner_contact || ''}
      initialContactPhone={contract.partner_phone || ''}
      alreadySubmittedAt={submittedAt}
    />
  );
}
