import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { createAsaasSubscription, isAsaasConfigured } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!authCtx.isPlatformAdmin) return NextResponse.json({ error: 'Acesso restrito ao ADM Master.' }, { status: 403 });

  const tenantId = String(req.nextUrl.searchParams.get('tenantId') || '').trim();
  if (!tenantId) return NextResponse.json({ error: 'tenantId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { data: tenant, error } = await admin
    .from('tenants')
    .select('id, company_name, custom_max_users, custom_price_monthly_cents, billing_confirmed, plans(id, slug, name, price_monthly_cents, max_users)')
    .eq('id', tenantId)
    .single();

  if (error || !tenant) return NextResponse.json({ error: 'Empresa não encontrada.' }, { status: 404 });

  const plan: any = Array.isArray(tenant.plans) ? tenant.plans[0] : tenant.plans;
  const effectivePriceCents =
    typeof (tenant as any).custom_price_monthly_cents === 'number'
      ? (tenant as any).custom_price_monthly_cents
      : Number(plan?.price_monthly_cents) || 0;
  const effectiveMaxUsers =
    typeof (tenant as any).custom_max_users === 'number'
      ? (tenant as any).custom_max_users
      : Number(plan?.max_users) || 2;
  const billingConfirmed = Boolean((tenant as any).billing_confirmed);
  const requiresConfirmation =
    typeof (tenant as any).custom_price_monthly_cents === 'number' && !billingConfirmed;

  return NextResponse.json({
    preview: {
      tenantId: tenant.id,
      companyName: tenant.company_name,
      planSlug: plan?.slug || 'starter',
      planName: plan?.name || 'Starter',
      effectivePriceCents,
      effectiveMaxUsers,
      billingConfirmed,
      requiresConfirmation,
      statusLabel: requiresConfirmation ? 'pendente_confirmacao_contrato' : 'confirmado',
    },
  });
}

export async function POST(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!authCtx.isPlatformAdmin) {
    return NextResponse.json({ error: 'Acesso restrito ao ADM Master.' }, { status: 403 });
  }

  if (!isAsaasConfigured()) {
    return NextResponse.json(
      {
        configured: false,
        error:
          'Gateway Asaas ainda não conectado. Para ativar cobrança automática (PIX / Boleto / Cartão), adicione ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN nas variáveis de ambiente da Vercel.',
      },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const tenantId = String(body?.tenantId || '').trim();
    if (!tenantId) {
      return NextResponse.json({ error: 'tenantId obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: tenant, error } = await admin
      .from('tenants')
      .select('id, company_name, cnpj, email, whatsapp, custom_price_monthly_cents, billing_confirmed, plans(id, slug, name, price_monthly_cents)')
      .eq('id', tenantId)
      .single();

    if (error || !tenant) {
      return NextResponse.json({ error: 'Empresa não encontrada.' }, { status: 404 });
    }

    const isLegacyUnconfirmed =
      typeof (tenant as any).custom_price_monthly_cents === 'number' &&
      !(tenant as any).billing_confirmed &&
      body?.confirmBilling !== true;

    if (isLegacyUnconfirmed) {
      return NextResponse.json(
        {
          error:
            'Preço legado sem contrato confirmado. Confirme o valor cadastral antes de gerar cobrança automática.',
          requiresConfirmation: true,
        },
        { status: 409 }
      );
    }

    const plan: any = Array.isArray(tenant.plans) ? tenant.plans[0] : tenant.plans;
    const effectiveCents =
      typeof (tenant as any).custom_price_monthly_cents === 'number'
        ? (tenant as any).custom_price_monthly_cents
        : Number(plan?.price_monthly_cents) || 29900;
    const valueReais = effectiveCents / 100;

    const result = await createAsaasSubscription({
      tenantId: tenant.id,
      companyName: tenant.company_name,
      cnpj: tenant.cnpj,
      email: tenant.email,
      phone: tenant.whatsapp,
      planName: plan?.name || 'Pro',
      valueReais,
    });

    await admin
      .from('subscriptions')
      .update({
        external_provider: 'asaas',
        external_customer_id: result.customerId,
        external_subscription_id: result.subscriptionId,
        payment_url: result.paymentUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('tenant_id', tenant.id);

    return NextResponse.json({
      ok: true,
      subscriptionId: result.subscriptionId,
      paymentUrl: result.paymentUrl,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || 'Erro ao gerar cobrança no Asaas.' },
      { status: 500 }
    );
  }
}
