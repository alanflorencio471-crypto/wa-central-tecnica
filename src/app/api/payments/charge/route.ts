import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import {
  AsaasBillingType,
  TenantAsaasConfig,
  createAsaasCharge,
  ensureAsaasCustomer,
} from '@/lib/asaas-client';
import { getEntryPaidAmount } from '@/lib/financial';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para gerar cobranças.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const entryId = String(body.entryId || '').trim();
    const billingType = (['PIX', 'BOLETO', 'CREDIT_CARD', 'UNDEFINED'].includes(body.billingType)
      ? body.billingType
      : 'UNDEFINED') as AsaasBillingType;
    const customerCpfCnpj = String(body.customerCpfCnpj || '').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const customAmount = Number(body.amount);

    if (!entryId) {
      return NextResponse.json({ error: 'entryId é obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();

    const [{ data: config }, { data: entry, error: entryErr }] = await Promise.all([
      admin.from('tenant_payment_configs').select('*').eq('tenant_id', ctx.tenantId).maybeSingle(),
      admin
        .from('financial_entries')
        .select('*')
        .eq('id', entryId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
    ]);

    if (entryErr || !entry) {
      return NextResponse.json({ error: 'Lançamento financeiro não encontrado.' }, { status: 404 });
    }
    if (!config?.asaas_api_key) {
      return NextResponse.json(
        { error: 'Configure sua chave do Asaas em Gestão → Minha Empresa antes de gerar cobranças.' },
        { status: 400 }
      );
    }

    const alreadyPaid = getEntryPaidAmount(entry);
    const remaining = Math.max(0, Number(entry.amount || 0) - alreadyPaid);
    const chargeValue = customAmount > 0 ? customAmount : remaining > 0 ? remaining : Number(entry.amount || 0);

    if (chargeValue < 5) {
      return NextResponse.json({ error: 'O valor mínimo para cobrança no Asaas é R$ 5,00.' }, { status: 400 });
    }

    const asaasCfg = config as TenantAsaasConfig;
    const customerId =
      entry.asaas_customer_id ||
      (await ensureAsaasCustomer(asaasCfg, {
        name: entry.counterparty || entry.description || 'Cliente',
        cpfCnpj: customerCpfCnpj || null,
        email: customerEmail || null,
        phone: customerPhone || null,
        externalReference: entry.id,
      }));

    const today = new Date().toISOString().slice(0, 10);
    const dueDate = entry.due_date && entry.due_date >= today ? entry.due_date : today;

    const charge = await createAsaasCharge(asaasCfg, {
      customerId,
      billingType,
      value: chargeValue,
      dueDate,
      description: entry.description || 'Serviço Técnico',
      externalReference: entry.id,
    });

    const { data: updated, error: updErr } = await admin
      .from('financial_entries')
      .update({
        asaas_payment_id: charge.paymentId,
        asaas_customer_id: customerId,
        payment_url: charge.invoiceUrl,
        boleto_url: charge.boletoUrl,
        pix_qr_code: charge.pixQrCode,
        pix_copy_paste: charge.pixCopyPaste,
        payment_method:
          billingType === 'PIX'
            ? 'PIX'
            : billingType === 'BOLETO'
            ? 'Boleto Bancário'
            : billingType === 'CREDIT_CARD'
            ? 'Cartão de Crédito'
            : entry.payment_method || 'PIX',
      })
      .eq('id', entry.id)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, entry: updated, charge });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao gerar cobrança no Asaas.' }, { status: 500 });
  }
}
