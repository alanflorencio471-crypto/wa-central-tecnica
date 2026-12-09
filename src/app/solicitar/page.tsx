import { headers } from 'next/headers';
import { Metadata } from 'next';
import { getOrganizationSettings } from '@/lib/organization';
import { resolveTenantByHost } from '@/lib/tenant-domain';
import { getBusinessSkill } from '@/lib/business-skills';
import { SolicitarOrcamentoForm } from './SolicitarOrcamentoForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { empresa?: string };
}): Promise<Metadata> {
  const slugOrId = searchParams.empresa?.trim().toLowerCase();
  const org = await getOrganizationSettings(slugOrId || 'wa-climatizacao');
  return {
    title: `Solicitar Orçamento | ${org.company_name}`,
    description: `Solicite um orçamento técnico com ${org.company_name}.`,
  };
}

export default async function SolicitarOrcamentoPage({
  searchParams,
}: {
  searchParams: { empresa?: string };
}) {
  let tenantIdentifier = searchParams.empresa?.trim().toLowerCase() || '';

  if (!tenantIdentifier) {
    const hdrs = headers();
    const host = hdrs.get('x-tenant-host') || hdrs.get('x-forwarded-host') || hdrs.get('host');
    const hostTenant = await resolveTenantByHost(host);
    tenantIdentifier = hostTenant?.slug || 'wa-climatizacao';
  }

  const org = await getOrganizationSettings(tenantIdentifier);
  const skill = getBusinessSkill(org.segment, org.slug);

  return (
    <SolicitarOrcamentoForm
      tenantSlug={org.slug || tenantIdentifier}
      companyName={org.company_name}
      tradeName={org.trade_name}
      logoUrl={org.logo_url}
      primaryColor={org.primary_color || '#0B2545'}
      city={org.city}
      state={org.state}
      phone={org.phone}
      whatsapp={org.whatsapp}
      serviceRegions={org.service_regions || []}
      segment={org.segment}
      serviceOptions={skill.labels.publicServiceOptions}
      subtitle={skill.labels.publicFormSubtitle}
      itemLabel={skill.labels.itemLabel}
      itemPlaceholder={skill.labels.itemPlaceholder}
    />
  );
}
