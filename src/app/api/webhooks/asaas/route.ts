import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';
import { logAuditEvent } from '@/lib/audit';
import { mapAsaasNfseStatus } from '@/lib/asaas-client';

export const dynamic = 'force-dynamic';

/**
 * Webhook unificado Asaas:
 * 1. Assinaturas SaaS (token global ASAAS_WEBHOOK_TOKEN)
 * 2. Cobranças de clientes & NFS-e por empresa (token salvo em tenant_payment_configs)
 */
export async function POST(req: NextRequest) {
  const expectedGlobalToken = process.env.ASAAS_WEBHOOK_TOKEN;
  const receivedToken = req.headers.get('asaas-access-token') || '';

  const admin = createAdminSupabase();

  // Verifica se é token global do SaaS OU token de algum tenant em tenant_payment_configs
  let matchedTenantId: string | null = null;
  const isGlobalToken = Boolean(expectedGlobalToken && receivedToken === expectedGlobalToken);

  if (!isGlobalToken) {
    if (!receivedToken) {
      return NextResponse.json({ error: 'Unauthorized webhook token' }, { status: 401 });
    }
    const { data: cfg } = await admin
      .from('tenant_payment_configs')
      .select('tenant_id')
      .eq('asaas_webhook_token', receivedToken)
      .maybeSingle();

    if (!cfg?.tenant_id) {
      return NextResponse.json({ error: 'Unauthorized webhook token' }, { status: 401 });
    }
    matchedTenantId = cfg.tenant_id;
  }

  try {
    const payload = await req.json();
    const event = String(payload?.event || '');
    const payment = payload?.payment || {};
    const invoice = payload?.invoice || {};

    // =========================================================================
    // FLUXO A: NFS-e (INVOICE_AUTHORIZED, INVOICE_CANCELED, INVOICE_ERROR, etc.)
    // =========================================================================
    if (event.startsWith('INVOICE_') && invoice?.id) {
      const { data: entry } = await admin
        .from('financial_entries')
        .select('id, tenant_id')
        .eq('nfse_id', invoice.id)
        .maybeSingle();

      if (entry && (!matchedTenantId || entry.tenant_id === matchedTenantId)) {
        const nextNfseStatus = mapAsaasNfseStatus(invoice.status || event.replace('INVOICE_', ''));
        await admin
          .from('financial_entries')
          .update({
            nfse_status: nextNfseStatus,
            nfse_number: invoice.number ? String(invoice.number) : undefined,
            nfse_pdf_url: invoice.pdfUrl || undefined,
            nfse_xml_url: invoice.xmlUrl || undefined,
            nfse_error: nextNfseStatus === 'erro' ? invoice.statusDescription || 'Erro na prefeitura' : null,
          })
          .eq('id', entry.id);

        return NextResponse.json({ ok: true, kind: 'nfse', entryId: entry.id, nextNfseStatus });
      }
      return NextResponse.json({ ok: true, ignored: true, kind: 'nfse' });
    }

    // =========================================================================
    // FLUXO B: Cobrança de cliente final (financial_entries)
    // =========================================================================
    if (payment?.id && !payment?.subscription) {
      const { data: entry } = await admin
        .from('financial_entries')
        .select('id, tenant_id, status')
        .eq('asaas_payment_id', payment.id)
        .maybeSingle();

      if (entry && (!matchedTenantId || entry.tenant_id === matchedTenantId)) {
        if (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') {
          await admin
            .from('financial_entries')
            .update({
              status: 'pago',
              paid_at: payment.paymentDate || new Date().toISOString().slice(0, 10),
            })
            .eq('id', entry.id);
        } else if (event === 'PAYMENT_OVERDUE' && entry.status !== 'pago') {
          await admin
            .from('financial_entries')
            .update({ status: 'atrasado' })
            .eq('id', entry.id);
        }

        await logAuditEvent({
          tenantId: entry.tenant_id,
          actorId: null,
          action: `financial.asaas.${event.toLowerCase()}`,
          entityType: 'financial_entry',
          entityId: entry.id,
          details: { event, paymentId: payment.id, value: payment.value },
        });

        return NextResponse.json({ ok: true, kind: 'financial_entry', entryId: entry.id, event });
      }
    }

    // =========================================================================
    // FLUXO C: Assinatura SaaS (Global)
    // =========================================================================
    const subscriptionId = payment?.subscription || payload?.subscription?.id || null;
    const externalRef = payment?.externalReference || payload?.subscription?.externalReference || null;

    if (!subscriptionId && !externalRef) {
      return NextResponse.json({ ok: true, ignored: true });
    }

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
