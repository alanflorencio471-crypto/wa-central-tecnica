import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';

export const dynamic = 'force-dynamic';

export interface ActivePackage {
  name: string;
  total_sessions: number;
  used_sessions: number;
  price: number;
  started_at: string;
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerId = String(body.customerId || '').trim();
    const name = String(body.name || '').trim();
    const totalSessions = Math.max(1, Number(body.total_sessions) || 4);
    const price = Math.max(0, Number(body.price) || 0);
    const createFinancial =
      body.createFinancial !== false && body.create_financial_entry !== false;

    if (!customerId || !name) {
      return NextResponse.json({ error: 'Informe o cliente e o nome do pacote.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: customer, error: cErr } = await admin
      .from('customers')
      .select('id, name, metadata')
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId)
      .single();

    if (cErr || !customer) {
      return NextResponse.json({ error: 'Cliente não encontrado.' }, { status: 404 });
    }

    const activePackage: ActivePackage = {
      name,
      total_sessions: totalSessions,
      used_sessions: 0,
      price,
      started_at: new Date().toISOString().slice(0, 10),
    };

    const nextMeta = {
      ...(customer.metadata && typeof customer.metadata === 'object' ? customer.metadata : {}),
      active_package: activePackage,
    };

    const { error: updErr } = await admin
      .from('customers')
      .update({ metadata: nextMeta, updated_at: new Date().toISOString() })
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId);

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    let financialEntryCreated = false;
    // Opcionalmente já lança a receita do pacote no Financeiro (com guarda anti-duplicidade)
    if (createFinancial && price > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const description = `${name} (${totalSessions}x) — ${customer.name}`;
      const { data: existingFe } = await admin
        .from('financial_entries')
        .select('id')
        .eq('tenant_id', ctx.tenantId)
        .eq('entry_type', 'receita')
        .eq('category', 'Pacote / Mensalidade')
        .eq('description', description)
        .eq('amount', price)
        .eq('due_date', today)
        .limit(1);

      if (!existingFe || existingFe.length === 0) {
        const { error: finErr } = await admin.from('financial_entries').insert({
          tenant_id: ctx.tenantId,
          entry_type: 'receita',
          category: 'Pacote / Mensalidade',
          description,
          counterparty: customer.name,
          amount: price,
          due_date: today,
          status: 'pendente',
          payment_method: 'PIX',
          source_type: 'manual',
          reference_month: today.slice(0, 7),
        });
        if (!finErr) financialEntryCreated = true;
      }
    }

    return NextResponse.json({ success: true, activePackage, financialEntryCreated });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar pacote.' }, { status: 500 });
  }
}
