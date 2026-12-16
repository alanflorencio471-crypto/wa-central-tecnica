import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { getServiceContractByIdOrToken } from '@/lib/service-contracts';
import { auditServiceContract } from '@/lib/contracts-validator';
import {
  extractContractPinFromDocument,
  getContractAccessCookieName,
  verifyContractAccessCookie,
} from '@/lib/contract-access';
import {
  ContractDocumentTemplate,
  type DocumentRenderMode,
} from '@/components/contracts/ContractDocumentTemplate';
import { ContractExecutiveSummaryTemplate } from '@/components/contracts/ContractExecutiveSummaryTemplate';
import { DocumentToolbar, type DocumentFormat } from './DocumentToolbar';
import { ContractAccessGate } from './ContractAccessGate';

import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { id?: string; token?: string; format?: string };
}): Promise<Metadata> {
  try {
    const contract = await getServiceContractByIdOrToken({
      id: searchParams.id,
      token: searchParams.token,
    });
    if (!contract) return { title: 'Documento de Contrato' };
    const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(contract.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = `${company} — Contrato ${contract.contract_number}`;
    const description = contract.title || `Proposta e Contrato de Prestação de Serviços — ${contract.partner_name}`;
    const canonicalUrl = searchParams.token
      ? `${baseUrl}/contratos/documento?token=${encodeURIComponent(searchParams.token)}${
          searchParams.format ? `&format=${encodeURIComponent(searchParams.format)}` : ''
        }`
      : `${baseUrl}/contratos/documento`;
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: canonicalUrl,
        title,
        description,
        siteName: company,
        ...(org.logo_url
          ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] }
          : {}),
      },
      twitter: {
        card: 'summary',
        title,
        description,
        ...(org.logo_url ? { images: [org.logo_url] } : {}),
      },
    };
  } catch {
    return { title: 'Documento de Contrato' };
  }
}

export default async function ContratoDocumentoPage({
  searchParams,
}: {
  searchParams: { id?: string; token?: string; mode?: string; format?: string };
}) {
  const { id, token } = searchParams;
  const staffCtx = await getAuthenticatedUserContext().catch(() => null);
  if (!token) {
    if (!staffCtx) redirect('/login');
  }

  const contract = await getServiceContractByIdOrToken({ id, token });
  if (!contract) notFound();

  const canEditInPanel = Boolean(
    staffCtx && (!contract.tenant_id || staffCtx.tenantId === contract.tenant_id || staffCtx.isPlatformAdmin)
  );

  const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');

  // Regra de acesso externo: link público (?token=...) exige validação dos 3 primeiros dígitos do CNPJ
  if (token) {
    const expectedPin = extractContractPinFromDocument(contract.partner_cnpj);
    const cookieStore = cookies();
    const cookieName = getContractAccessCookieName(contract.share_token);
    const cookieValue = cookieStore.get(cookieName)?.value;

    const isAuthorized =
      Boolean(expectedPin) &&
      verifyContractAccessCookie({
        cookieValue,
        contractId: contract.id,
        shareToken: contract.share_token,
        expectedPin: expectedPin!,
      });

    if (!isAuthorized) {
      return (
        <ContractAccessGate
          token={contract.share_token}
          contractNumber={contract.contract_number}
          partnerName={contract.partner_name}
          companyName={org.company_name}
          companyEmail={org.email}
          companyPhone={org.phone}
          hasRegisteredDocument={Boolean(expectedPin)}
        />
      );
    }
  }

  const audit = auditServiceContract(contract);

  // Regra de proteção:
  // - No link público (?token=), se não houver pendências críticas, já exibe limpo em Modo Oficial;
  //   se houver pendências, exibe como "Minuta Contratual para Conferência" (nunca "Revisão Interna").
  // - Na visão interna (?id=), respeita ?mode=oficial (desde que aprovado na auditoria).
  const isPublicView = Boolean(token);
  const requestedOfficial = isPublicView
    ? searchParams.mode !== 'revisao'
    : searchParams.mode === 'oficial';
  const effectiveMode: DocumentRenderMode =
    requestedOfficial && audit.canReleaseForSignature ? 'oficial' : 'revisao';

  // Formato do documento: 'resumo' (2 págs amigável) ou 'completo' (instrumento jurídico + Anexo I)
  // No link público sem ?format=, abre por padrão na versão amigável 'resumo' (salvo se já assinado).
  const effectiveFormat: DocumentFormat =
    searchParams.format === 'resumo'
      ? 'resumo'
      : searchParams.format === 'completo'
      ? 'completo'
      : isPublicView && contract.status !== 'assinado'
      ? 'resumo'
      : 'completo';

  return (
    <div className="contract-doc-canvas">
      <DocumentToolbar
        contractId={contract.id}
        contractNumber={contract.contract_number}
        contractTitle={contract.title}
        partnerName={contract.partner_name}
        partnerContact={contract.partner_contact}
        partnerPhone={contract.partner_phone}
        endClientName={contract.end_client_name}
        monthlyAmount={Number(contract.monthly_amount) || 0}
        shareToken={contract.share_token}
        companyName={org.company_name}
        isPublicView={isPublicView}
        mode={effectiveMode}
        format={effectiveFormat}
        canIssueOfficial={audit.canReleaseForSignature}
        unresolvedCriticals={audit.unresolvedCriticals}
        score={audit.score}
        canEditInPanel={canEditInPanel}
      />
      {effectiveFormat === 'resumo' ? (
        <ContractExecutiveSummaryTemplate
          contract={contract}
          org={org}
          mode={effectiveMode}
          isPublicView={isPublicView}
        />
      ) : (
        <ContractDocumentTemplate
          contract={contract}
          org={org}
          mode={effectiveMode}
          isPublicView={isPublicView}
        />
      )}
    </div>
  );
}
