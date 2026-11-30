import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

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
    const { eventId, approved = true, clientFeedback = '' } = await request.json();

    if (!eventId) {
      return NextResponse.json({ error: 'eventId é obrigatório.' }, { status: 400, headers: CORS_HEADERS });
    }

    const supabase = createAdminSupabase();

    // 1. Busca o evento
    const { data: event, error: errEv } = await supabase
      .from('work_order_events')
      .select('*')
      .eq('id', eventId)
      .single();

    if (errEv || !event) {
      return NextResponse.json({ error: 'Evento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    const newStatus = approved ? 'aprovado' : 'rejeitado';

    // 2. Atualiza status do evento
    const { data: updatedEvent, error: errUp } = await supabase
      .from('work_order_events')
      .update({
        status: newStatus,
        client_feedback: clientFeedback || (approved ? 'Aprovado pelo cliente via portal online.' : 'Recusado pelo cliente.'),
      })
      .eq('id', eventId)
      .select()
      .single();

    if (errUp) throw errUp;

    // 3. Se aprovado, soma o valor adicional na Ordem de Serviço
    if (approved && Number(event.additional_amount) > 0) {
      const { data: wo } = await supabase
        .from('work_orders')
        .select('id, total_additionals')
        .eq('id', event.work_order_id)
        .single();

      if (wo) {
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
