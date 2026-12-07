import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import { maskApiKey } from '@/lib/asaas-client';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Apenas administradores podem gerenciar pagamentos.' }, { status: 403 });
  }

  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from('tenant_payment_configs')
    .select('*')
    .eq('tenant_id', ctx.tenantId)
    .maybeSingle();

  if (error) {
    // Se a migration ainda não foi aplicada, retorna configuração vazia sem quebrar a tela
    if (error.code === '42P01') {
      return NextResponse.json({
        configured: false,
        migrationPending: true,
        config: {
          provider: 'asaas',
          environment: 'sandbox',
          hasApiKey: false,
          apiKeyMasked: '',
          asaas_webhook_token: '',
          nfse_municipal_service_id: '',
          nfse_municipal_service_code: '',
          nfse_municipal_service_name: '',
          nfse_iss_rate: 2,
          nfse_auto_issue: false,
        },
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    configured: Boolean(data?.asaas_api_key || data?.nuvem_fiscal_client_id),
    migrationPending: false,
    config: {
      provider: data?.provider || 'asaas',
      environment: data?.environment || 'sandbox',
      hasApiKey: Boolean(data?.asaas_api_key),
      apiKeyMasked: maskApiKey(data?.asaas_api_key),
      asaas_webhook_token: data?.asaas_webhook_token || '',
      nfse_provider: data?.nfse_provider || 'asaas',
      nuvem_fiscal_env: data?.nuvem_fiscal_env || 'sandbox',
      nuvem_fiscal_client_id: data?.nuvem_fiscal_client_id || '',
      hasNuvemFiscalSecret: Boolean(data?.nuvem_fiscal_client_secret),
      nuvemFiscalSecretMasked: maskApiKey(data?.nuvem_fiscal_client_secret),
      nfse_ctrib_nac: data?.nfse_ctrib_nac || '140101',
      nfse_inscricao_municipal: data?.nfse_inscricao_municipal || '',
      nfse_regime_tributario: data?.nfse_regime_tributario || 'mei',
      nfse_cert_uploaded_at: data?.nfse_cert_uploaded_at || null,
      nfse_cert_valid_until: data?.nfse_cert_valid_until || null,
      nfse_municipal_service_id: data?.nfse_municipal_service_id || '',
      nfse_municipal_service_code: data?.nfse_municipal_service_code || '',
      nfse_municipal_service_name: data?.nfse_municipal_service_name || '',
      nfse_iss_rate: Number(data?.nfse_iss_rate ?? 2),
      nfse_auto_issue: Boolean(data?.nfse_auto_issue),
    },
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Apenas administradores podem salvar configurações.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const admin = createAdminSupabase();

    const { data: existing } = await admin
      .from('tenant_payment_configs')
      .select('asaas_api_key, asaas_webhook_token, nuvem_fiscal_client_secret')
      .eq('tenant_id', ctx.tenantId)
      .maybeSingle();

    const rawKey = String(body.asaas_api_key || '').trim();
    const finalKey = rawKey || existing?.asaas_api_key || null;

    const rawNfSecret = String(body.nuvem_fiscal_client_secret || '').trim();
    const finalNfSecret = rawNfSecret || existing?.nuvem_fiscal_client_secret || null;

    const rawWebhookToken = String(body.asaas_webhook_token || '').trim();
    const finalWebhookToken =
      rawWebhookToken ||
      (existing?.asaas_webhook_token && existing.asaas_webhook_token.length >= 32
        ? existing.asaas_webhook_token
        : `wa_${crypto.randomUUID().replace(/-/g, '')}`);

    const nfseProvider = ['asaas', 'nuvem_fiscal', 'manual_mei'].includes(body.nfse_provider)
      ? body.nfse_provider
      : 'asaas';

    const payload: Record<string, any> = {
      tenant_id: ctx.tenantId,
      provider: 'asaas',
      environment: body.environment === 'production' ? 'production' : 'sandbox',
      asaas_api_key: finalKey,
      asaas_webhook_token: finalWebhookToken,
      nfse_provider: nfseProvider,
      nuvem_fiscal_env: body.nuvem_fiscal_env === 'production' ? 'production' : 'sandbox',
      nuvem_fiscal_client_id: String(body.nuvem_fiscal_client_id || '').trim() || null,
      nuvem_fiscal_client_secret: finalNfSecret,
      nfse_ctrib_nac: String(body.nfse_ctrib_nac || '140101').trim(),
      nfse_inscricao_municipal: String(body.nfse_inscricao_municipal || '').trim() || null,
      nfse_regime_tributario: String(body.nfse_regime_tributario || 'mei').trim(),
      nfse_municipal_service_id: String(body.nfse_municipal_service_id || '').trim() || null,
      nfse_municipal_service_code: String(body.nfse_municipal_service_code || '').trim() || null,
      nfse_municipal_service_name: String(body.nfse_municipal_service_name || '').trim() || null,
      nfse_iss_rate: Number(body.nfse_iss_rate ?? 2) || 2,
      nfse_auto_issue: Boolean(body.nfse_auto_issue),
      updated_at: new Date().toISOString(),
    };

    const { error } = await admin
      .from('tenant_payment_configs')
      .upsert(payload, { onConflict: 'tenant_id' });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      configured: Boolean(finalKey),
      apiKeyMasked: maskApiKey(finalKey),
      asaas_webhook_token: finalWebhookToken,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar configuração.' }, { status: 500 });
  }
}
