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
    const { 
      quoteId, 
      quoteNumber, 
      phone, 
      message,
      scheduledDate,
      scheduledPeriod,
    } = await request.json();

    const supabase = createAdminSupabase();

    // 1. Localiza o orçamento por quoteId ou quoteNumber ou telefone
    let query = supabase.from('quotes').select('*');
    if (quoteId) {
      query = query.eq('id', quoteId);
    } else if (quoteNumber) {
      query = query.eq('quote_number', quoteNumber);
    } else if (phone) {
      const clean = phone.replace(/\D/g, '');
      query = query.ilike('customer_phone', `%${clean.slice(-8)}%`);
    } else {
      return NextResponse.json({ error: 'Identificador do orçamento não informado.' }, { status: 400, headers: CORS_HEADERS });
    }

    const { data: quote, error: errQ } = await query.order('created_at', { ascending: false }).limit(1).single();

    if (errQ || !quote) {
      return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    // 2. Interpreta a resposta do cliente
    const rawMsg = (message || '').trim().toUpperCase();
    let newStatus = quote.status;
    let actionLabel = '';
    let workOrder = null;

    if (rawMsg === '1' || rawMsg.startsWith('1 ') || rawMsg.includes('APROV') || rawMsg.includes('SIM') || rawMsg.includes('ACEIT')) {
      newStatus = 'Aprovado';
      actionLabel = 'Aprovado via WhatsApp pelo cliente (Digitou 1 / APROVAR)';

      // Verifica se já existe uma OS ou cria nova
      const { data: existingWO } = await supabase
        .from('work_orders')
        .select('*')
        .eq('quote_id', quote.id)
        .maybeSingle();

      if (!existingWO) {
        const { count } = await supabase.from('work_orders').select('*', { count: 'exact', head: true });
        const seqNumber = String((count || 0) + 1).padStart(3, '0');
        const orderNumber = `OS-2026-${seqNumber}`;

        const insertPayload: any = {
          order_number: orderNumber,
          quote_id: quote.id,
          customer_id: quote.customer_id,
          customer_name: quote.customer_name,
          customer_phone: quote.customer_phone,
          customer_address: quote.customer_address,
          customer_city: quote.customer_city,
          equipment_brand: quote.equipment_brand,
          equipment_model: quote.equipment_model,
          service_type: quote.service_type || 'instalacao',
          status: 'pendente',
          total_service: quote.total || 0,
          technician_notes: `${actionLabel}. Aguardando confirmação final da data.`,
        };

        if (scheduledDate) {
          insertPayload.scheduled_for = new Date(`${scheduledDate}T14:00:00-03:00`).toISOString();
        }

        let { data: newWO, error: errWO } = await supabase
          .from('work_orders')
          .insert({ tenant_id: quote.tenant_id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c', ...insertPayload })
          .select()
          .single();

        if (errWO) {
          const retryWO = await supabase.from('work_orders').insert(insertPayload).select().single();
          newWO = retryWO.data;
        }
        workOrder = newWO;
      } else {
        workOrder = existingWO;
      }
    } else if (rawMsg === '2' || rawMsg.startsWith('2 ') || rawMsg.includes('DUVID') || rawMsg.includes('PERGUNT') || rawMsg.includes('NEGOC')) {
      // Mantém status compatível com a constraint do banco (Pendente) e registra a flag de dúvida
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '❓ DÚVIDA / NEGOCIAÇÃO: Cliente digitou 2 no WhatsApp';
    } else if (rawMsg === '3' || rawMsg.startsWith('3 ') || rawMsg.includes('RECUS') || rawMsg.includes('NAO') || rawMsg.includes('CANCEL')) {
      newStatus = 'Recusado';
      actionLabel = 'Cliente recusou a proposta via WhatsApp (Digitou 3)';
    }

    // 3. Atualiza o orçamento no Supabase
    const updateNotes = quote.notes 
      ? `${quote.notes} | ${actionLabel} [${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}]`
      : `${actionLabel} [${new Date().toLocaleDateString('pt-BR')}]`;

    const { data: updatedQuote, error: errUpdate } = await supabase
      .from('quotes')
      .update({
        status: newStatus,
        notes: updateNotes,
        updated_at: new Date().toISOString(),
      })
      .eq('id', quote.id)
      .select('*')
      .single();

    if (errUpdate) throw errUpdate;

    return NextResponse.json(
      {
        success: true,
        quote: updatedQuote,
        newStatus,
        actionLabel,
        workOrder,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao processar resposta do WhatsApp.' }, { status: 500, headers: CORS_HEADERS });
  }
}
