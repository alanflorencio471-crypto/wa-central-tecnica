import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import {
  TenantAsaasConfig,
  ensureAsaasCustomer,
  getAsaasNfseStatus,
  issueAsaasNfse,
} from '@/lib/asaas-client';
import {
  NuvemFiscalConfig,
  getNuvemFiscalNfseStatus,
  issueNuvemFiscalNfse,
} from '@/lib/nuvem-fiscal-client';
import { getNotaasNfseStatus, issueNotaasNfse } from '@/lib/notaas-client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const entryId = req.nextUrl.searchParams.get('entryId');
  if (!entryId) return NextResponse.json({ error: 'entryId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const [{ data: config }, { data: entry }] = await Promise.all([
    admin.from('tenant_payment_configs').select('*').eq('tenant_id', ctx.tenantId).maybeSingle(),
    admin
      .from('financial_entries')
      .select('*')
      .eq('id', entryId)
      .eq('tenant_id', ctx.tenantId)
      .single(),
  ]);

  if (!entry || !entry.nfse_id) {
    return NextResponse.json({ error: 'NFS-e não encontrada neste lançamento.' }, { status: 404 });
  }

  const nfseProvider = config?.nfse_provider || 'asaas';

  try {
    if (nfseProvider === 'notaas' || (nfseProvider === 'nuvem_fiscal' && process.env.NOTAAS_API_KEY && !config?.nuvem_fiscal_client_id)) {
      const statusInfo = await getNotaasNfseStatus(entry.nfse_id);
      const { data: updated } = await admin
        .from('financial_entries')
        .update({
          nfse_status: statusInfo.status,
          nfse_number: statusInfo.number || entry.nfse_number,
          nfse_pdf_url: statusInfo.pdfUrl || entry.nfse_pdf_url,
          nfse_xml_url: statusInfo.xmlUrl || entry.nfse_xml_url,
          nfse_error: statusInfo.status === 'erro' ? statusInfo.errorMessage : null,
        })
        .eq('id', entry.id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();

      return NextResponse.json({ success: true, entry: updated || entry, statusInfo });
    }

    if (nfseProvider === 'nuvem_fiscal') {
      const statusInfo = await getNuvemFiscalNfseStatus(config as NuvemFiscalConfig, entry.nfse_id);
      const pdfUrl =
        statusInfo.status === 'emitida'
          ? `/manual/api/payments/nfse/document?entryId=${entry.id}&format=pdf`
          : entry.nfse_pdf_url;
      const xmlUrl =
        statusInfo.status === 'emitida'
          ? `/manual/api/payments/nfse/document?entryId=${entry.id}&format=xml`
          : entry.nfse_xml_url;

      const { data: updated } = await admin
        .from('financial_entries')
        .update({
          nfse_status: statusInfo.status,
          nfse_number: statusInfo.number || entry.nfse_number,
          nfse_pdf_url: pdfUrl,
          nfse_xml_url: xmlUrl,
          nfse_error: statusInfo.status === 'erro' ? statusInfo.errorMessage : null,
        })
        .eq('id', entry.id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();

      return NextResponse.json({ success: true, entry: updated || entry, statusInfo });
    }

    if (!config?.asaas_api_key) {
      return NextResponse.json({ error: 'Chave Asaas não configurada.' }, { status: 400 });
    }

    const statusInfo = await getAsaasNfseStatus(config as TenantAsaasConfig, entry.nfse_id);
    const { data: updated } = await admin
      .from('financial_entries')
      .update({
        nfse_status: statusInfo.status,
        nfse_number: statusInfo.number || entry.nfse_number,
        nfse_pdf_url: statusInfo.pdfUrl || entry.nfse_pdf_url,
        nfse_xml_url: statusInfo.xmlUrl || entry.nfse_xml_url,
        nfse_error: statusInfo.status === 'erro' ? statusInfo.errorMessage : null,
      })
      .eq('id', entry.id)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    return NextResponse.json({ success: true, entry: updated || entry, statusInfo });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao consultar NFS-e.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para emitir NFS-e.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const entryId = String(body.entryId || '').trim();
    const customerCpfCnpj = String(body.customerCpfCnpj || '').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const serviceDescription = String(body.serviceDescription || '').trim();

    if (!entryId) {
      return NextResponse.json({ error: 'entryId é obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: config }, { data: entry, error: entryErr }, { data: org }] = await Promise.all([
      admin.from('tenant_payment_configs').select('*').eq('tenant_id', ctx.tenantId).maybeSingle(),
      admin
        .from('financial_entries')
        .select('*')
        .eq('id', entryId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
      admin.from('organization_settings').select('cnpj, company_name').eq('tenant_id', ctx.tenantId).maybeSingle(),
    ]);

    if (entryErr || !entry) {
      return NextResponse.json({ error: 'Lançamento financeiro não encontrado.' }, { status: 404 });
    }

    const nfseProvider = config?.nfse_provider || 'asaas';

    // =========================================================================
    // PROVEDOR 0: NOTAAS (PADRÃO NACIONAL MEI / PREFEITURAS MULTI-CNPJ)
    // =========================================================================
    if (nfseProvider === 'notaas' || (nfseProvider === 'nuvem_fiscal' && process.env.NOTAAS_API_KEY && !config?.nuvem_fiscal_client_id)) {
      const fallbackDocMatch = `${entry.counterparty || ''} ${entry.notes || ''}`.match(
        /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}|\d{3}\.?\d{3}\.?\d{3}-?\d{2}/
      );
      const finalDoc = customerCpfCnpj || (fallbackDocMatch ? fallbackDocMatch[0] : '');

      const nfse = await issueNotaasNfse({
        providerCnpj: org?.cnpj || '',
        customerName: (entry.counterparty || entry.description || 'Cliente').replace(/\s*\([\d./-]+\)\s*$/, ''),
        customerCpfCnpj: finalDoc,
        customerEmail: customerEmail || null,
        serviceDescription:
          serviceDescription || `${entry.description} — Cliente: ${entry.counterparty || 'Consumidor'}`,
        issRate: config?.nfse_iss_rate ?? 2,
        value: Number(entry.amount || 0),
        reference: entry.id,
      });

      const { data: updated, error: updErr } = await admin
        .from('financial_entries')
        .update({
          nfse_id: nfse.nfseId,
          nfse_status: nfse.status,
          nfse_number: nfse.number,
          nfse_pdf_url: nfse.pdfUrl,
          nfse_xml_url: nfse.xmlUrl,
          nfse_error: null,
        })
        .eq('id', entry.id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, entry: updated, nfse });
    }

    // =========================================================================
    // PROVEDOR 1: NUVEM FISCAL (LEGADO)
    // =========================================================================
    if (nfseProvider === 'nuvem_fiscal') {
      if (!config?.nuvem_fiscal_client_id || !config?.nuvem_fiscal_client_secret) {
        return NextResponse.json(
          { error: 'Configure o Client ID e Client Secret da Nuvem Fiscal em Gestão → Minha Empresa.' },
          { status: 400 }
        );
      }

      // Extrai CNPJ do campo informado ou do counterparty/notes caso já salvo (ex.: PGL)
      const fallbackDocMatch = `${entry.counterparty || ''} ${entry.notes || ''}`.match(
        /\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}|\d{3}\.?\d{3}\.?\d{3}-?\d{2}/
      );
      const finalDoc = customerCpfCnpj || (fallbackDocMatch ? fallbackDocMatch[0] : '');

      const nfse = await issueNuvemFiscalNfse(config as NuvemFiscalConfig, {
        providerCnpj: org?.cnpj || '',
        customerName: (entry.counterparty || entry.description || 'Cliente').replace(/\s*\([\d./-]+\)\s*$/, ''),
        customerCpfCnpj: finalDoc,
        customerEmail: customerEmail || null,
        serviceDescription:
          serviceDescription || `${entry.description} — Cliente: ${entry.counterparty || 'Consumidor'}`,
        value: Number(entry.amount || 0),
        reference: entry.id,
      });

      const pdfUrl =
        nfse.status === 'emitida'
          ? `/manual/api/payments/nfse/document?entryId=${entry.id}&format=pdf`
          : null;
      const xmlUrl =
        nfse.status === 'emitida'
          ? `/manual/api/payments/nfse/document?entryId=${entry.id}&format=xml`
          : null;

      const { data: updated, error: updErr } = await admin
        .from('financial_entries')
        .update({
          nfse_id: nfse.nfseId,
          nfse_status: nfse.status,
          nfse_number: nfse.number,
          nfse_pdf_url: pdfUrl,
          nfse_xml_url: xmlUrl,
          nfse_error: null,
        })
        .eq('id', entry.id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }
      return NextResponse.json({ success: true, entry: updated, nfse });
    }

    // =========================================================================
    // PROVEDOR 2: ASAAS NFS-e
    // =========================================================================
    if (!config?.asaas_api_key) {
      return NextResponse.json(
        { error: 'Configure seu emissor de NFS-e (Nuvem Fiscal ou Asaas) em Gestão → Minha Empresa.' },
        { status: 400 }
      );
    }

    const asaasCfg = config as TenantAsaasConfig;
    let customerId = entry.asaas_customer_id as string | null;

    if (!entry.asaas_payment_id && !customerId) {
      const cleanDoc = customerCpfCnpj.replace(/\D/g, '');
      if (cleanDoc.length !== 11 && cleanDoc.length !== 14) {
        return NextResponse.json(
          { error: 'Informe o CPF ou CNPJ do cliente para emitir a NFS-e.' },
          { status: 400 }
        );
      }
      customerId = await ensureAsaasCustomer(asaasCfg, {
        name: entry.counterparty || entry.description || 'Cliente',
        cpfCnpj: cleanDoc,
        email: customerEmail || null,
        externalReference: entry.id,
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const nfse = await issueAsaasNfse(asaasCfg, {
      paymentId: entry.asaas_payment_id || null,
      customerId,
      serviceDescription:
        serviceDescription || `${entry.description} — Cliente: ${entry.counterparty || 'Consumidor'}`,
      value: Number(entry.amount || 0),
      effectiveDate: today,
      externalReference: entry.id,
    });

    const { data: updated, error: updErr } = await admin
      .from('financial_entries')
      .update({
        asaas_customer_id: customerId,
        nfse_id: nfse.nfseId,
        nfse_status: nfse.status,
        nfse_number: nfse.number,
        nfse_pdf_url: nfse.pdfUrl,
        nfse_xml_url: nfse.xmlUrl,
        nfse_error: null,
      })
      .eq('id', entry.id)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, entry: updated, nfse });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao emitir NFS-e.' }, { status: 500 });
  }
}
