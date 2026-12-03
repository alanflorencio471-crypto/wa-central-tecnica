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
      .select('id, share_token, total_additionals')
      .eq('id', event.work_order_id)
      .single();

    if (!wo) {
      return NextResponse.json({ error: 'Ordem de Serviço não encontrada.' }, { status: 404, headers: CORS_HEADERS });
    }

    if (!isStaff && (!shareToken || wo.share_token !== shareToken)) {
      return NextResponse.json({ error: 'Token da Ordem de Serviço inválido ou ausente.' }, { status: 403, headers: CORS_HEADERS });
    }

    // Idempotência: se já foi processado anteriormente, retorna sem somar novamente
    if (event.status !== 'pendente') {
      return NextResponse.json(
        {
          success: true,
          alreadyProcessed: true,
          event,
        },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    const newStatus = approved ? 'aprovado' : 'rejeitado';

    // 2. Atualização condicional atômica (garante que chamadas concorrentes não dupliquem o valor)
    const { data: updatedEvent, error: errUp } = await supabase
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

    if (!updatedEvent) {
      return NextResponse.json(
        {
          success: true,
          alreadyProcessed: true,
          event,
        },
        { status: 200, headers: CORS_HEADERS }
      );
    }

    // 3. Se aprovado e transicionou agora de 'pendente' -> 'aprovado', soma o valor adicional
    if (approved && Number(event.additional_amount) > 0) {
      const currentAdd = Number(wo.total_additionals) || 0;
      const newAdd = currentAdd + Number(event.additional_amount);

      await supabase
        .from('work_orders')
        .update({
          total_additionals: newAdd,
          updated_at: new Date().toISOString(),
        })
        .eq('id', wo.id);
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
