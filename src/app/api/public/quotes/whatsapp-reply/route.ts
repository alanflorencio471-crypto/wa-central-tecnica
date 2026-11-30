import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';
import { ensureWorkOrderForQuote } from '@/lib/agenda-server';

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
    } = await request.json();

    const supabase = createAdminSupabase();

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

    const { data: quote, error: errQ } = await query
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (errQ || !quote) {
      return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    const rawMsg = (message || '').trim().toUpperCase();
    let newStatus = quote.status;
    let actionLabel = '';
    let responseCode: '1' | '2' | '3' | '4' | '5' = '1';
    let workOrder = null;

    if (rawMsg === '1' || rawMsg.startsWith('1 ') || rawMsg.includes('APROV') || rawMsg.includes('SIM') || rawMsg.includes('ACEIT')) {
      responseCode = '1';
      newStatus = 'Aprovado';
      actionLabel = '[WA:1] Aprovado pelo WhatsApp (Digitou 1)';
      workOrder = await ensureWorkOrderForQuote(supabase, quote, `${actionLabel}.`);
      if (scheduledDate && workOrder) {
        const scheduledIso = new Date(`${scheduledDate}T14:00:00-03:00`).toISOString();
        const { data: updatedWo } = await supabase
          .from('work_orders')
          .update({ scheduled_for: scheduledIso })
          .eq('id', workOrder.id)
          .select()
          .single();
        if (updatedWo) workOrder = updatedWo;
      }
    } else if (rawMsg === '2' || rawMsg.startsWith('2 ') || rawMsg.includes('DUVID') || rawMsg.includes('PERGUNT')) {
      responseCode = '2';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:2] Dúvida técnica no WhatsApp (Digitou 2)';
    } else if (rawMsg === '3' || rawMsg.startsWith('3 ') || rawMsg.includes('NEGOC') || rawMsg.includes('PARCEL') || rawMsg.includes('DESCONT')) {
      responseCode = '3';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:3] Quer negociar valor/pagamento (Digitou 3)';
    } else if (rawMsg === '4' || rawMsg.startsWith('4 ') || rawMsg.includes('VISIT') || rawMsg.includes('LOCAL')) {
      responseCode = '4';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:4] Pediu visita técnica no local (Digitou 4)';
    } else if (rawMsg === '5' || rawMsg.startsWith('5 ') || rawMsg.includes('RECUS') || rawMsg.includes('DEPOIS') || rawMsg.includes('CANCEL')) {
      responseCode = '5';
      newStatus = 'Recusado';
      actionLabel = '[WA:5] Adiou / Cancelou pelo WhatsApp (Digitou 5)';
    }

    // Remove marcadores [WA:X] antigos das notas para sempre prevalecer a última resposta do cliente
    const cleanedPrev = (quote.notes || '')
      .replace(/\|?\s*\[WA:[1-5]\][^|]*/g, '')
      .replace(/\|?\s*❓[^|]*/g, '')
      .trim();

    const stamp = `${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const updateNotes = cleanedPrev ? `${cleanedPrev} | ${actionLabel} (${stamp})` : `${actionLabel} (${stamp})`;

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
        responseCode,
        actionLabel,
        workOrder,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao processar resposta do WhatsApp.' }, { status: 500, headers: CORS_HEADERS });
  }
}
