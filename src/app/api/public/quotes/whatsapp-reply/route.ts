import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { ensureWorkOrderForQuote } from '@/lib/agenda-server';
import { isAdminOrCommercial } from '@/lib/security';
import { buildQuoteRejectionTag, stripQuoteRejectionTag } from '@/lib/quote-rejection';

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
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
    }
    if (!isAdminOrCommercial(authCtx.role)) {
      return NextResponse.json({ error: 'Sem permissão para registrar retorno comercial.' }, { status: 403, headers: CORS_HEADERS });
    }

    const {
      quoteId,
      quoteNumber,
      phone,
      message,
      scheduledDate,
      rejectionCategory,
      rejectionReason,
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
    let responseCode: '1' | '2' | '3' | '4' | '5' | 'nr' | 'nr_sent' | 'wait_equip' | 'wait_obra' | 'wait_approval' = '1';
    let workOrder = null;

    if (rawMsg === '1' || rawMsg.startsWith('1 ') || rawMsg.includes('APROV') || rawMsg.includes('SIM') || rawMsg.includes('ACEIT')) {
      responseCode = '1';
      newStatus = 'Aprovado';
      actionLabel = '[WA:1] Cliente aprovou a proposta';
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
    } else if (rawMsg === 'WAIT_EQUIP') {
      responseCode = 'wait_equip';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:WAIT_EQUIP] Aguardando máquina chegar';
    } else if (rawMsg === 'WAIT_OBRA') {
      responseCode = 'wait_obra';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:WAIT_OBRA] Aguardando obra / elétrica';
    } else if (rawMsg === 'WAIT_APPROVAL') {
      responseCode = 'wait_approval';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:WAIT_APPROVAL] Aguardando aprovação interna';
    } else if (rawMsg === 'NR_SENT' || rawMsg.includes('ENVIAD')) {
      responseCode = 'nr_sent';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:NR_SENT] Docs NR enviados — aguardando retorno';
    } else if (rawMsg === 'NR' || rawMsg.includes('NR') || rawMsg.includes('DOC') || rawMsg.includes('INTEGR')) {
      responseCode = 'nr';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:NR] Cliente pediu Docs NR';
    } else if (rawMsg === '2' || rawMsg.startsWith('2 ') || rawMsg.includes('DUVID') || rawMsg.includes('PERGUNT')) {
      responseCode = '2';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:2] Em dúvida / negociação';
    } else if (rawMsg === '3' || rawMsg.startsWith('3 ') || rawMsg.includes('NEGOC') || rawMsg.includes('PARCEL') || rawMsg.includes('DESCONT')) {
      responseCode = '3';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:3] Em negociação';
    } else if (rawMsg === '4' || rawMsg.startsWith('4 ') || rawMsg.includes('VISIT') || rawMsg.includes('LOCAL')) {
      responseCode = '4';
      newStatus = quote.status === 'Aprovado' ? 'Aprovado' : 'Pendente';
      actionLabel = '[WA:4] Agendar visita técnica';
    } else if (rawMsg === '5' || rawMsg.startsWith('5 ') || rawMsg.includes('RECUS') || rawMsg.includes('DEPOIS') || rawMsg.includes('CANCEL')) {
      const cleanReason = typeof rejectionReason === 'string' ? rejectionReason.trim() : '';
      if (cleanReason.length < 5) {
        return NextResponse.json(
          { error: 'Justificativa obrigatória: informe o motivo da recusa do orçamento.' },
          { status: 400, headers: CORS_HEADERS }
        );
      }
      responseCode = '5';
      newStatus = 'Recusado';
      actionLabel = '[WA:5] Adiado / Recusado';
    }

    // Remove marcadores [WA:X] antigos das notas para sempre prevalecer a última resposta do cliente
    const cleanedPrev = stripQuoteRejectionTag(
      (quote.notes || '')
        .replace(/\|?\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*/g, '')
        .replace(/\|?\s*❓[^|]*/g, '')
        .trim()
    );

    const stamp = `${new Date().toLocaleDateString('pt-BR')} ${new Date().toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const rejectionTag =
      newStatus === 'Recusado'
        ? buildQuoteRejectionTag(
            typeof rejectionCategory === 'string' && rejectionCategory.trim()
              ? rejectionCategory.trim()
              : 'Outro motivo',
            String(rejectionReason || '').trim(),
            stamp
          )
        : '';
    const parts = [cleanedPrev, rejectionTag, `${actionLabel} (${stamp})`].filter(Boolean);
    const updateNotes = parts.join(' | ');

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
