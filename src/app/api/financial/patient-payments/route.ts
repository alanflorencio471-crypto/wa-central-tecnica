import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { canManagePatientPayments } from '@/lib/clinical-access';
import { getEntryPaidAmount } from '@/lib/financial';

export const dynamic = 'force-dynamic';

/**
 * Rota específica para Recepção/Admin consultar e registrar pagamentos de um paciente
 * sem liberar o módulo financeiro completo da clínica (despesas, caixa global, repasses).
 */
export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!canManagePatientPayments(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para consultar pagamentos.' }, { status: 403 });
  }

  const customerId = String(req.nextUrl.searchParams.get('customerId') || '').trim();
  const customerNameParam = String(req.nextUrl.searchParams.get('customerName') || '').trim();
  if (!customerId && !customerNameParam) {
    return NextResponse.json({ error: 'customerId ou customerName obrigatório.' }, { status: 400 });
  }

  const admin = createAdminSupabase();
  let targetName = customerNameParam;
  if (customerId) {
    const { data: customer } = await admin
      .from('customers')
      .select('id, name')
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId)
      .single();
    if (!customer) {
      return NextResponse.json({ error: 'Paciente/aluno não encontrado.' }, { status: 404 });
    }
    targetName = customer.name;
  }

  const { data: entries, error } = await admin
    .from('financial_entries')
    .select('id, description, counterparty, amount, due_date, paid_at, status, payment_method, notes, created_at')
    .eq('tenant_id', ctx.tenantId)
    .eq('entry_type', 'receita')
    .ilike('counterparty', `%${targetName}%`)
    .order('due_date', { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const payments = (entries || []).map((e: any) => ({
    ...e,
    paid_amount: getEntryPaidAmount(e),
  }));

  return NextResponse.json({ payments });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!canManagePatientPayments(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para registrar pagamentos.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerId = String(body.customerId || '').trim();
    const customerNameParam = String(body.customerName || '').trim();
    const description = String(body.description || '').trim() || 'Consulta / Sessão';
    const amount = Number(body.amount || 0);
    const paymentMethod = String(body.paymentMethod || 'PIX').trim();
    const markPaid = body.markPaid !== false;

    if ((!customerId && !customerNameParam) || !(amount > 0)) {
      return NextResponse.json(
        { error: 'Informe o paciente/aluno e um valor maior que zero.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    let targetName = customerNameParam;
    if (customerId) {
      const { data: customer } = await admin
        .from('customers')
        .select('id, name')
        .eq('id', customerId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!customer) {
        return NextResponse.json({ error: 'Paciente/aluno não encontrado.' }, { status: 404 });
      }
      targetName = customer.name;
    }

    const today = new Date().toISOString().slice(0, 10);
    const { data: entry, error } = await admin
      .from('financial_entries')
      .insert({
        tenant_id: ctx.tenantId,
        entry_type: 'receita',
        category: 'Atendimento / Sessão',
        description,
        counterparty: targetName,
        amount,
        due_date: today,
        paid_at: markPaid ? today : null,
        status: markPaid ? 'pago' : 'pendente',
        payment_method: paymentMethod,
        source_type: 'manual',
        reference_month: today.slice(0, 7),
      })
      .select('id, description, counterparty, amount, due_date, paid_at, status, payment_method, created_at')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, payment: entry });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao registrar pagamento.' }, { status: 500 });
  }
}
