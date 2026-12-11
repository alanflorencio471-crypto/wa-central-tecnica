import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import {
  buildSlots,
  capacityForDatePeriod,
  periodsForDate,
  SLOT_CAPACITY,
  toScheduledIso,
  fromScheduledIso,
  periodFromTime,
  todayIso,
  PeriodId,
  periodInfo,
  formatDateLong,
} from '@/lib/agenda';
import { ensureWorkOrderForQuote, getBookedCounts } from '@/lib/agenda-server';
import { getAgendaConfig } from '@/lib/agenda-config-server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

async function loadContext(supabase: any, token?: string | null, workOrderId?: string | null) {
  let quote: any = null;
  let workOrder: any = null;

  if (token) {
    const { data } = await supabase.from('quotes').select('*').eq('share_token', token).maybeSingle();
    quote = data;
    if (quote) {
      const { data: wo } = await supabase.from('work_orders').select('*').eq('quote_id', quote.id).maybeSingle();
      workOrder = wo;
    }
  } else if (workOrderId) {
    const { data: wo } = await supabase.from('work_orders').select('*').eq('id', workOrderId).maybeSingle();
    workOrder = wo;
    if (wo?.quote_id) {
      const { data } = await supabase.from('quotes').select('*').eq('id', wo.quote_id).maybeSingle();
      quote = data;
    }
  }
  return { quote, workOrder };
}

function publicQuote(q: any) {
  if (!q) return null;
  return {
    quote_number: q.quote_number,
    customer_name: q.customer_name,
    customer_city: q.customer_city,
    customer_address: q.customer_address,
    service_type: q.service_type,
    equipment_brand: q.equipment_brand,
    equipment_btus: q.equipment_btus,
    total: q.total,
    total_pix: q.total_pix,
    status: q.status,
    items: Array.isArray(q.items) ? q.items.map((it: any) => ({ desc: it.desc || it.nome, qtd: it.qtd })) : [],
  };
}

function publicWorkOrder(wo: any) {
  if (!wo) return null;
  return {
    id: wo.id,
    order_number: wo.order_number,
    status: wo.status,
    scheduled_for: wo.scheduled_for,
    customer_address: wo.customer_address,
    technician_name: wo.technician_name,
    share_token: wo.share_token,
  };
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const token = url.searchParams.get('token');
    const workOrderId = url.searchParams.get('workOrderId');

    if (!token && workOrderId) {
      const authCtx = await getAuthenticatedUserContext();
      if (!authCtx) {
        return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
      }
    }

    const supabase = createAdminSupabase();

    const { quote, workOrder } = await loadContext(supabase, token, workOrderId);
    if (!quote && !workOrder) {
      return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    const resolvedTenantId = workOrder?.tenant_id || quote?.tenant_id || null;
    const [counts, agendaCfg, org, bookedRowsRes] = await Promise.all([
      getBookedCounts(supabase, workOrder?.id, resolvedTenantId),
      getAgendaConfig(supabase, resolvedTenantId),
      resolvedTenantId ? getOrganizationSettings(resolvedTenantId) : Promise.resolve(null),
      resolvedTenantId
        ? supabase
            .from('work_orders')
            .select('scheduled_for')
            .eq('tenant_id', resolvedTenantId)
            .neq('status', 'cancelada')
            .not('scheduled_for', 'is', null)
        : Promise.resolve({ data: [] as any[] }),
    ]);

    const bookedTimes: Record<string, string[]> = {};
    for (const row of bookedRowsRes?.data || []) {
      const s = fromScheduledIso(row.scheduled_for);
      if (!s) continue;
      if (!bookedTimes[s.date]) bookedTimes[s.date] = [];
      if (!bookedTimes[s.date].includes(s.time)) bookedTimes[s.date].push(s.time);
    }

    return NextResponse.json(
      {
        quote: publicQuote(quote),
        workOrder: publicWorkOrder(workOrder),
        slots: buildSlots(counts, agendaCfg.daysAhead, agendaCfg),
        bookedTimes,
        capacity: agendaCfg.capacityPerPeriod,
        org: org
          ? {
              company_name: org.company_name || '',
              whatsapp: org.whatsapp || org.phone || '',
              logo_url: (org as any).logo_url || null,
              primary_color: org.primary_color || '#0B2545',
              segment: (org as any).segment || null,
            }
          : null,
      },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar agenda.' }, { status: 500, headers: CORS_HEADERS });
  }
}

export async function POST(request: Request) {
  try {
    const { token, workOrderId, date, period: rawPeriod, exactTime, address, source = 'cliente' } = await request.json();
    const cleanExactTime =
      typeof exactTime === 'string' && /^\d{2}:\d{2}$/.test(exactTime.trim()) ? exactTime.trim() : null;
    const period: PeriodId = (rawPeriod as PeriodId) || (cleanExactTime ? periodFromTime(cleanExactTime) : 'tarde');
    if (!date || (!period && !cleanExactTime)) {
      return NextResponse.json({ error: 'Escolha o dia e o horário.' }, { status: 400, headers: CORS_HEADERS });
    }

    const authCtx = await getAuthenticatedUserContext();
    const isStaff = Boolean(authCtx && isAdminOrCommercial(authCtx.role));
    // Nunca confiar em source='equipe' sem sessão autenticada da equipe comercial/admin
    const effectiveSource: 'cliente' | 'equipe' = source === 'equipe' && isStaff ? 'equipe' : 'cliente';

    if (!token && workOrderId && !isStaff) {
      return NextResponse.json({ error: 'Token de agendamento obrigatório.' }, { status: 403, headers: CORS_HEADERS });
    }

    if (date <= todayIso() && effectiveSource === 'cliente') {
      return NextResponse.json({ error: 'Escolha uma data a partir de amanhã.' }, { status: 400, headers: CORS_HEADERS });
    }
    const supabase = createAdminSupabase();

    let { quote, workOrder } = await loadContext(supabase, token, isStaff ? workOrderId : null);
    if (!quote && !workOrder) {
      return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    // Configuração de agenda SEMPRE da empresa dona do orçamento (nunca a padrão de outra empresa)
    const ownerTenantId = workOrder?.tenant_id || quote?.tenant_id || authCtx?.tenantId || null;
    const agendaCfg = await getAgendaConfig(supabase, ownerTenantId);
    if (effectiveSource === 'cliente' && !periodsForDate(date, agendaCfg).includes(period as PeriodId)) {
      return NextResponse.json({ error: 'Não atendemos neste dia/período.' }, { status: 400, headers: CORS_HEADERS });
    }

    // Agendar implica aprovar o orçamento
    if (quote && quote.status !== 'Aprovado') {
      await supabase
        .from('quotes')
        .update({ status: 'Aprovado', updated_at: new Date().toISOString() })
        .eq('id', quote.id);
      quote.status = 'Aprovado';
    }
    if (!workOrder && quote) {
      workOrder = await ensureWorkOrderForQuote(
        supabase,
        quote,
        `Orçamento ${quote.quote_number} aprovado (${effectiveSource === 'cliente' ? 'cliente pela página de agendamento' : 'equipe comercial'}).`
      );
    }

    const resolvedTenantId = workOrder?.tenant_id || quote?.tenant_id || authCtx?.tenantId || null;
    // Verifica capacidade do período (isolado por tenant)
    const counts = await getBookedCounts(supabase, workOrder?.id, resolvedTenantId);
    const maxCap = capacityForDatePeriod(date, period as PeriodId, agendaCfg);
    if (effectiveSource === 'cliente' && (counts[`${date}|${period}`] || 0) >= maxCap) {
      return NextResponse.json(
        { error: 'Este horário acabou de ser preenchido. Escolha outro, por favor.' },
        { status: 409, headers: CORS_HEADERS }
      );
    }

    const info = periodInfo(period);
    const scheduleNote = cleanExactTime
      ? `Agendado por ${effectiveSource === 'cliente' ? 'cliente' : 'equipe'}: ${formatDateLong(date)} às ${cleanExactTime}.`
      : `Agendado por ${effectiveSource === 'cliente' ? 'cliente' : 'equipe'}: ${formatDateLong(date)} - ${info.label} (${info.hours}).`;
    const update: any = {
      scheduled_for: toScheduledIso(date, period, cleanExactTime),
      updated_at: new Date().toISOString(),
      technician_notes: [workOrder?.technician_notes, scheduleNote].filter(Boolean).join(' | '),
    };
    if (address && String(address).trim()) update.customer_address = String(address).trim();

    const { data: saved, error } = await supabase
      .from('work_orders')
      .update(update)
      .eq('id', workOrder.id)
      .select()
      .single();
    if (error) throw error;

    return NextResponse.json(
      { success: true, workOrder: publicWorkOrder(saved), quote: publicQuote(quote) },
      { headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao agendar.' }, { status: 500, headers: CORS_HEADERS });
  }
}
