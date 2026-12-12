import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isStaffRole } from '@/lib/security';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    const { eventId, shareToken, approved = true, clientFeedback = '' } = await request.json();

    if (!eventId) {
      return NextResponse.json({ error: 'eventId é obrigatório.' }, { status: 400, headers: CORS_HEADERS });
    }

    const authCtx = await getAuthenticatedUserContext();
    const isStaff = Boolean(authCtx && isStaffRole(authCtx.role));

    const supabase = createAdminSupabase();

    // 1. Busca o evento e a OS vinculada para validar o share_token
    const { data: event, error: errEv } = await supabase
      .from('work_order_events')
      .select('*')
      .eq('id', eventId)
      .single();

    if (errEv || !event) {
      return NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    const { data: wo } = await supabase
      .from('work_orders')
      .select('id, tenant_id, quote_id, share_token, total_service')
      .eq('id', event.work_order_id)
      .single();

    if (!wo) {
      return NextResponse.json({ error: 'Ordem de Serviço não encontrada.' }, { status: 404, headers: CORS_HEADERS });
    }

    if (!isStaff && (!shareToken || wo.share_token !== shareToken)) {
      return NextResponse.json({ error: 'Token da Ordem de Serviço inválido ou ausente.' }, { status: 403, headers: CORS_HEADERS });
    }

    const extraVal = Number(event.additional_amount ?? event.extra_cost ?? 0) || 0;
    const hasStatusCol = 'status' in event;

    // Idempotência: se já foi processado anteriormente, retorna sem somar novamente
    if ((hasStatusCol && event.status !== 'pendente') || (!hasStatusCol && event.approved_by_client === true)) {
      return NextResponse.json(
        { success: true, alreadyProcessed: true, event },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    let updatedEvent: any = null;
    if (hasStatusCol) {
      const newStatus = approved ? 'aprovado' : 'rejeitado';
      const { data, error: errUp } = await supabase
        .from('work_order_events')
        .update({
          status: newStatus,
          client_feedback: clientFeedback || (approved ? 'Aprovado pelo cliente via portal online.' : 'Recusado pelo cliente.'),
        })
        .eq('id', eventId)
        .eq('status', 'pendente')
        .select()
        .maybeSingle();
      if (errUp) throw errUp;
      updatedEvent = data;
    } else {
      const { data, error: errUp } = await supabase
        .from('work_order_events')
        .update({ approved_by_client: Boolean(approved) })
        .eq('id', eventId)
        .or('approved_by_client.is.null,approved_by_client.eq.false')
        .select()
        .maybeSingle();
      if (errUp) throw errUp;
      updatedEvent = data;
    }

    if (!updatedEvent) {
      return NextResponse.json(
        { success: true, alreadyProcessed: true, event },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    // 3. Se aprovado e tem valor adicional > 0, soma no total da OS e atualiza o lançamento financeiro previsto (sem alterar o que já foi recebido)
    if (approved && extraVal > 0) {
      const nextTotalService = Number(wo.total_service || 0) + extraVal;
      await supabase
        .from('work_orders')
        .update({ total_service: nextTotalService, updated_at: new Date().toISOString() })
        .eq('id', wo.id);

      if (wo.quote_id && wo.tenant_id) {
        const { data: q } = await supabase
          .from('quotes')
          .select('quote_number')
          .eq('id', wo.quote_id)
          .maybeSingle();
        if (q?.quote_number) {
          const { data: fin } = await supabase
            .from('financial_entries')
            .select('id, amount')
            .eq('tenant_id', wo.tenant_id)
            .ilike('description', `%${q.quote_number}%`)
            .limit(1)
            .maybeSingle();
          if (fin) {
            await supabase
              .from('financial_entries')
              .update({ amount: Number(fin.amount || 0) + extraVal })
              .eq('id', fin.id);
          }
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        event: updatedEvent,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao processar aprovação.' }, { status: 500, headers: CORS_HEADERS });
  }
}
