import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import {
  currentFinancialMonth,
  getEntryPaidAmount,
  setPaidAmountInNotes,
  type RecurringSourcePreview,
} from '@/lib/financial';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminRole(authCtx.role)) {
    return NextResponse.json(
      { error: 'Acesso restrito a proprietários e administradores.' },
      { status: 403 }
    );
  }

  const month = req.nextUrl.searchParams.get('month') || currentFinancialMonth();
  const tenantId = authCtx.tenantId;
  const admin = createAdminSupabase();

  const [entriesRes, contractsRes, pmocRes, woRes] = await Promise.all([
    admin
      .from('financial_entries')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('due_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(300),
    admin
      .from('service_contracts')
      .select('id, contract_number, title, partner_name, monthly_amount, status')
      .eq('tenant_id', tenantId)
      .in('status', ['ativo', 'assinado', 'em_revisao', 'aprovado_assinatura']),
    admin
      .from('pmoc_contracts')
      .select('id, contract_number, customer_name, monthly_amount, status')
      .eq('tenant_id', tenantId)
      .eq('status', 'ativo')
      .not('contract_number', 'ilike', 'CONT-%'),
    admin
      .from('work_orders')
      .select('id, order_number, customer_name, service_type, total_service, total_additionals, status')
      .eq('tenant_id', tenantId)
      .neq('status', 'cancelada')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const migrated = !entriesRes.error;
  const entries = migrated ? entriesRes.data || [] : [];

  const billedKeys = new Set<string>(
    entries
      .filter((e: any) => e.source_id && (e.reference_month === month || e.source_type === 'work_order'))
      .map((e: any) => `${e.source_type}:${e.source_id}`)
  );

  const sources: RecurringSourcePreview[] = [];

  for (const c of contractsRes.data || []) {
    if (Number(c.monthly_amount) > 0) {
      sources.push({
        source_type: 'service_contract',
        source_id: c.id,
        code: c.contract_number,
        title: c.title,
        counterparty: c.partner_name,
        amount: Number(c.monthly_amount),
        status: c.status,
        alreadyBilled: billedKeys.has(`service_contract:${c.id}`),
      });
    }
  }

  for (const p of pmocRes.data || []) {
    if (Number(p.monthly_amount) > 0) {
      sources.push({
        source_type: 'pmoc_contract',
        source_id: p.id,
        code: p.contract_number,
        title: `PMOC ${p.contract_number}`,
        counterparty: p.customer_name,
        amount: Number(p.monthly_amount),
        status: p.status,
        alreadyBilled: billedKeys.has(`pmoc_contract:${p.id}`),
      });
    }
  }

  for (const wo of woRes.data || []) {
    const total = (Number(wo.total_service) || 0) + (Number(wo.total_additionals) || 0);
    if (total > 0) {
      sources.push({
        source_type: 'work_order',
        source_id: wo.id,
        code: wo.order_number,
        title: `OS ${wo.order_number} · ${wo.service_type || 'Serviço'}`,
        counterparty: wo.customer_name,
        amount: total,
        status: wo.status,
        alreadyBilled: billedKeys.has(`work_order:${wo.id}`),
      });
    }
  }

  return NextResponse.json({
    migrated,
    month,
    entries,
    sources,
  });
}

export async function POST(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminRole(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão financeira.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const entryType = body.entry_type === 'despesa' ? 'despesa' : 'receita';
    const description = String(body.description || '').trim();
    const amount = Number(body.amount);

    if (!description || isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'Informe uma descrição e um valor maior que zero.' },
        { status: 400 }
      );
    }

    const status = body.status === 'pago' ? 'pago' : 'pendente';
    const dueDate =
      typeof body.due_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.due_date)
        ? body.due_date
        : new Date().toISOString().slice(0, 10);

    const admin = createAdminSupabase();
    const { data, error } = await admin
      .from('financial_entries')
      .insert({
        tenant_id: authCtx.tenantId,
        entry_type: entryType,
        category: String(body.category || (entryType === 'despesa' ? 'Outras Despesas' : 'Serviços Técnicos / OS')),
        description,
        counterparty: body.counterparty ? String(body.counterparty).trim() : null,
        amount,
        due_date: dueDate,
        paid_at: status === 'pago' ? new Date().toISOString() : null,
        status,
        payment_method: String(body.payment_method || 'PIX'),
        source_type: body.source_type || 'manual',
        source_id: body.source_id || null,
        reference_month: body.reference_month || dueDate.slice(0, 7),
        notes: body.notes ? String(body.notes).trim() : null,
        created_by: authCtx.user.id,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('duplicate')
            ? 'Este item já foi faturado neste mês.'
            : error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ entry: data }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao criar lançamento.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminRole(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão financeira.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ error: 'ID do lançamento obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: existing, error: fetchErr } = await admin
      .from('financial_entries')
      .select('*')
      .eq('id', id)
      .eq('tenant_id', authCtx.tenantId)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: 'Lançamento não encontrado.' }, { status: 404 });
    }

    const total = Number(existing.amount) || 0;
    let nextStatus: 'pago' | 'pendente' = body.status === 'pago' ? 'pago' : 'pendente';
    let nextNotes = existing.notes || '';

    // Suporte a pagamento parcial cumulativo na mesma linha
    if (body.addPartialAmount !== undefined) {
      const addVal = Number(body.addPartialAmount);
      if (isNaN(addVal) || addVal <= 0) {
        return NextResponse.json({ error: 'Informe um valor parcial válido.' }, { status: 400 });
      }
      const prevPaid = getEntryPaidAmount(existing);
      const newPaid = Math.min(total, Number((prevPaid + addVal).toFixed(2)));
      if (newPaid >= total - 0.009) {
        nextStatus = 'pago';
        nextNotes = setPaidAmountInNotes(existing.notes, 0); // 100% quitado
      } else {
        nextStatus = 'pendente';
        nextNotes = setPaidAmountInNotes(existing.notes, newPaid);
      }
    } else if (nextStatus === 'pago') {
      nextNotes = setPaidAmountInNotes(existing.notes, 0);
    } else if (nextStatus === 'pendente') {
      nextNotes = setPaidAmountInNotes(existing.notes, 0);
    }

    const { data, error } = await admin
      .from('financial_entries')
      .update({
        status: nextStatus,
        paid_at: nextStatus === 'pago' ? new Date().toISOString() : null,
        notes: nextNotes || null,
        payment_method: body.payment_method || undefined,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .eq('tenant_id', authCtx.tenantId)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ entry: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao atualizar lançamento.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminRole(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão financeira.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const { error } = await admin
    .from('financial_entries')
    .delete()
    .eq('id', id)
    .eq('tenant_id', authCtx.tenantId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
