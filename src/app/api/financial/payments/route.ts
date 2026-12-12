import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { canManagePatientPayments } from '@/lib/clinical-access';
import { isAdminRole } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';
import {
  computeEntryFinancialSummary,
  FinancialPaymentRow,
  toCents,
} from '@/lib/financial';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!canManagePatientPayments(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const entryId = req.nextUrl.searchParams.get('entryId');
  const paymentId = req.nextUrl.searchParams.get('paymentId');
  const admin = createAdminSupabase();

  if (paymentId) {
    const { data: payment, error } = await admin
      .from('financial_payments')
      .select('*')
      .eq('id', paymentId)
      .eq('tenant_id', ctx.tenantId)
      .single();
    if (error || !payment) {
      return NextResponse.json({ error: 'Pagamento não encontrado.' }, { status: 404 });
    }
    return NextResponse.json({ payment });
  }

  if (!entryId) {
    return NextResponse.json({ error: 'entryId ou paymentId obrigatório.' }, { status: 400 });
  }

  const [{ data: entry }, { data: payments }] = await Promise.all([
    admin.from('financial_entries').select('*').eq('id', entryId).eq('tenant_id', ctx.tenantId).single(),
    admin
      .from('financial_payments')
      .select('*')
      .eq('entry_id', entryId)
      .eq('tenant_id', ctx.tenantId)
      .order('paid_at', { ascending: true })
      .order('created_at', { ascending: true }),
  ]);

  if (!entry) return NextResponse.json({ error: 'Título não encontrado.' }, { status: 404 });

  const summary = computeEntryFinancialSummary(entry, (payments || []) as FinancialPaymentRow[]);
  return NextResponse.json({ entry, payments: payments || [], summary });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!canManagePatientPayments(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const entryId = String(body.entryId || '').trim();
    const kind = body.kind === 'refund' ? 'refund' : 'payment';
    const parentPaymentId = body.parentPaymentId ? String(body.parentPaymentId).trim() : null;
    const amountCents =
      typeof body.amountCents === 'number'
        ? Math.round(body.amountCents)
        : toCents(Number(body.amount || 0));
    const paymentMethod = String(body.paymentMethod || 'PIX').trim();
    const paidAt = String(body.paidAt || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const payerName = String(body.payerName || '').trim() || null;
    const payerCpf = String(body.payerCpfCnpj || '').trim() || null;
    const allocations = Array.isArray(body.allocations) ? body.allocations : [];

    if (!entryId || !(amountCents > 0)) {
      return NextResponse.json({ error: 'entryId e valor em centavos positivo são obrigatórios.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: entry }, { data: existingPayments }, org] = await Promise.all([
      admin.from('financial_entries').select('*').eq('id', entryId).eq('tenant_id', ctx.tenantId).single(),
      admin.from('financial_payments').select('*').eq('entry_id', entryId).eq('tenant_id', ctx.tenantId),
      getOrganizationSettings(ctx.tenantId),
    ]);

    if (!entry) return NextResponse.json({ error: 'Título não encontrado.' }, { status: 404 });

    const receiptNumber = `REC-${Date.now().toString().slice(-6)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

    // Snapshot imutável na data do recebimento (não muda se editarem o cadastro depois)
    const receiptSnapshot = {
      receiptNumber,
      kind,
      issuedAt: new Date().toISOString(),
      paidAt,
      amountCents,
      paymentMethod,
      provider: {
        companyName: org.company_name,
        cnpj: org.cnpj || null,
        city: org.city || null,
        state: org.state || null,
      },
      payer: {
        name: payerName || entry.counterparty || 'Pagador',
        cpfCnpj: payerCpf,
      },
      description: entry.description,
      allocations: allocations.map((a: any) => ({
        beneficiaryName: String(a.beneficiaryName || '').trim(),
        beneficiaryCpf: a.beneficiaryCpf ? String(a.beneficiaryCpf).trim() : null,
        amountCents: Math.round(Number(a.amountCents) || 0),
      })),
    };

    const { data: inserted, error: insErr } = await admin
      .from('financial_payments')
      .insert({
        tenant_id: ctx.tenantId,
        entry_id: entryId,
        kind,
        parent_payment_id: parentPaymentId,
        amount_cents: amountCents,
        payment_method: paymentMethod,
        paid_at: paidAt,
        payer_name: receiptSnapshot.payer.name,
        payer_cpf_cnpj: payerCpf,
        receipt_number: receiptNumber,
        receipt_snapshot: receiptSnapshot,
        source: body.source || 'manual',
        notes: body.notes ? String(body.notes) : null,
        created_by: ctx.user.id,
      })
      .select('*')
      .single();

    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

    const allPayments = [...(existingPayments || []), inserted] as FinancialPaymentRow[];
    const summary = computeEntryFinancialSummary(entry, allPayments);

    await admin
      .from('financial_entries')
      .update({
        status: summary.effectiveStatus,
        paid_at: summary.effectiveStatus === 'pago' ? paidAt : null,
      })
      .eq('id', entryId)
      .eq('tenant_id', ctx.tenantId);

    return NextResponse.json({ success: true, payment: inserted, summary });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao registrar pagamento.' }, { status: 500 });
  }
}

/**
 * Migração idempotente dos títulos legados ([PAGO:X] e status='pago' sem tag)
 * para financial_payments (source='legacy_migration'). Pode ser reexecutada com segurança.
 */
export async function PUT() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });

  const admin = createAdminSupabase();
  const [{ data: entries }, { data: existingLegacy }, org] = await Promise.all([
    admin.from('financial_entries').select('*').eq('tenant_id', ctx.tenantId).eq('entry_type', 'receita'),
    admin
      .from('financial_payments')
      .select('entry_id')
      .eq('tenant_id', ctx.tenantId)
      .eq('source', 'legacy_migration'),
    getOrganizationSettings(ctx.tenantId),
  ]);

  const migratedSet = new Set((existingLegacy || []).map((r: any) => r.entry_id));
  let migratedCount = 0;

  for (const entry of entries || []) {
    if (migratedSet.has(entry.id) || entry.status === 'cancelado') continue;
    const summary = computeEntryFinancialSummary(entry, []);
    if (summary.legacyPaidCents <= 0) continue;

    const receiptNumber = `LEG-${String(entry.id).slice(0, 8).toUpperCase()}`;
    const { error } = await admin.from('financial_payments').insert({
      tenant_id: ctx.tenantId,
      entry_id: entry.id,
      kind: 'payment',
      amount_cents: summary.legacyPaidCents,
      payment_method: entry.payment_method || 'PIX',
      paid_at: entry.paid_at || entry.due_date || new Date().toISOString().slice(0, 10),
      payer_name: entry.counterparty || 'Pagador',
      receipt_number: receiptNumber,
      receipt_snapshot: {
        receiptNumber,
        kind: 'payment',
        paidAt: entry.paid_at || entry.due_date,
        amountCents: summary.legacyPaidCents,
        paymentMethod: entry.payment_method || 'PIX',
        provider: { companyName: org.company_name, cnpj: org.cnpj || null },
        payer: { name: entry.counterparty || 'Pagador', cpfCnpj: null },
        description: entry.description,
        allocations: [],
      },
      source: 'legacy_migration',
    });

    if (!error) migratedCount++;
  }

  return NextResponse.json({ success: true, migratedCount });
}
