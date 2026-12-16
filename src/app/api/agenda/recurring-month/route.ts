import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getAgendaConfig } from '@/lib/agenda-config-server';

export const dynamic = 'force-dynamic';

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const now = new Date();
    const monthStr =
      typeof body?.month === 'string' && /^\d{4}-\d{2}$/.test(body.month)
        ? body.month
        : `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;

    const [year, month] = monthStr.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, month, 0, 12)).getUTCDate();
    const startIso = `${monthStr}-01T00:00:00-03:00`;
    const endIso = `${monthStr}-${pad2(daysInMonth)}T23:59:59-03:00`;

    const admin = createAdminSupabase();
    const [{ data: customers }, { data: existingOrders }, agendaCfg] = await Promise.all([
      admin
        .from('customers')
        .select('id, name, phone, city, address, metadata')
        .eq('tenant_id', ctx.tenantId),
      admin
        .from('work_orders')
        .select('id, customer_name, scheduled_for, status')
        .eq('tenant_id', ctx.tenantId)
        .neq('status', 'cancelada')
        .gte('scheduled_for', startIso)
        .lte('scheduled_for', endIso),
      getAgendaConfig(admin, ctx.tenantId),
    ]);

    const recurringCustomers = (customers || []).filter(
      (c: any) =>
        Array.isArray(c?.metadata?.recurring_weekdays) &&
        c.metadata.recurring_weekdays.length > 0
    );

    if (recurringCustomers.length === 0) {
      return NextResponse.json(
        {
          error:
            'Nenhum aluno possui dias/horário fixo semanal configurado ainda. Edite o cadastro do aluno e marque os dias da semana (ex.: Ter e Qui às 14:00).',
        },
        { status: 400 }
      );
    }

    const existingKeys = new Set(
      (existingOrders || []).map((o: any) => {
        const d = String(o.scheduled_for || '').slice(0, 10);
        return `${String(o.customer_name || '').trim().toLowerCase()}|${d}`;
      })
    );

    const toInsert: any[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dateIso = `${year}-${pad2(month)}-${pad2(day)}`;
      const weekday = new Date(`${dateIso}T12:00:00-03:00`).getDay();
      const dayOverride = agendaCfg?.dateOverrides?.[dateIso];
      if (dayOverride?.closed) continue;
      const blockedTimes = Array.isArray(dayOverride?.blockedTimes) ? dayOverride.blockedTimes : [];

      for (const cust of recurringCustomers) {
        const weekdays: number[] = cust.metadata.recurring_weekdays || [];
        if (!weekdays.includes(weekday)) continue;

        const time = String(cust.metadata.recurring_time || '14:00').slice(0, 5);
        if (blockedTimes.includes(time)) continue;

        const key = `${String(cust.name || '').trim().toLowerCase()}|${dateIso}`;
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        toInsert.push({
          tenant_id: ctx.tenantId,
          order_number: `AUL-${year}${pad2(month)}${pad2(day)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
          customer_name: cust.name,
          customer_phone: cust.phone || '',
          customer_city: cust.city || null,
          customer_address: cust.address || null,
          service_type: cust.metadata?.service_modality || 'Reforço Escolar',
          status: 'pendente',
          scheduled_for: `${dateIso}T${time}:00-03:00`,
          total_service: Number(cust.metadata?.lesson_price) || 0,
          share_token: crypto.randomBytes(12).toString('hex'),
        });
      }
    }

    if (toInsert.length === 0) {
      return NextResponse.json({
        success: true,
        createdCount: 0,
        orders: [],
        message: 'Todas as aulas recorrentes deste mês já estavam agendadas.',
      });
    }

    const { data: created, error: insErr } = await admin
      .from('work_orders')
      .insert(toInsert)
      .select('*, quotes(quote_number, share_token)');

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      createdCount: (created || []).length,
      orders: created || [],
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao gerar recorrência.' }, { status: 500 });
  }
}
