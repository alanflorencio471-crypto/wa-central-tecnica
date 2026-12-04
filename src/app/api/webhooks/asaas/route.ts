import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';
import { logAuditEvent } from '@/lib/audit';

export const dynamic = 'force-dynamic';

/**
 * Webhook oficial de Cobrança Recorrente Asaas (Fase 8)
 * Configure na conta Asaas:
 *   URL: https://<seu-dominio>/manual/api/webhooks/asaas
 *   Token de autenticação: mesma string definida em ASAAS_WEBHOOK_TOKEN na Vercel
 */
export async function POST(req: NextRequest) {
  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN;
  const receivedToken = req.headers.get('asaas-access-token') || '';

  if (!expectedToken || receivedToken !== expectedToken) {
    return NextResponse.json({ error: 'Unauthorized webhook token' }, { status: 401 });
  }

  try {
    const payload = await req.json();
    const event = String(payload?.event || '');
    const payment = payload?.payment || {};
    const subscriptionId = payment?.subscription || payload?.subscription?.id || null;
    const externalRef = payment?.externalReference || payload?.subscription?.externalReference || null;

    if (!subscriptionId && !externalRef) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const admin = createAdminSupabase();

    // Localiza a assinatura pelo external_subscription_id ou pelo tenant_id (externalReference)
    let tenantId: string | null = null;
    if (subscriptionId) {
      const { data: sub } = await admin
        .from('subscriptions')
        .select('tenant_id')
        .eq('external_subscription_id', subscriptionId)
        .maybeSingle();
      tenantId = sub?.tenant_id || null;
    }
    if (!tenantId && externalRef) {
      tenantId = externalRef;
    }

    if (!tenantId) {
      return NextResponse.json({ ok: true, ignored: true, reason: 'tenant_not_found' });
    }

    let nextStatus: 'active' | 'past_due' | 'suspended' | null = null;
    if (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') {
      nextStatus = 'active';
    } else if (event === 'PAYMENT_OVERDUE') {
      nextStatus = 'past_due';
    } else if (
      event === 'SUBSCRIPTION_INACTIVATED' ||
      event === 'SUBSCRIPTION_DELETED' ||
      event === 'PAYMENT_REFUNDED'
    ) {
      nextStatus = 'suspended';
    }

    if (nextStatus) {
      const nowIso = new Date().toISOString();
      await admin
        .from('tenants')
        .update({ status: nextStatus, updated_at: nowIso })
        .eq('id', tenantId);

      await admin
        .from('subscriptions')
        .update({
          status: nextStatus,
          ...(nextStatus === 'active' ? { last_payment_at: nowIso } : {}),
          updated_at: nowIso,
        })
        .eq('tenant_id', tenantId);

      await logAuditEvent({
        tenantId,
        actorId: null,
        action: `billing.asaas.${event.toLowerCase()}`,
        entityType: 'subscription',
        entityId: subscriptionId || tenantId,
        details: { event, nextStatus, value: payment?.value },
      });
    }

    return NextResponse.json({ ok: true, tenantId, event, nextStatus });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Webhook error' }, { status: 500 });
  }
}
