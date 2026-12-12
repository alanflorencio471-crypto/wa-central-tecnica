import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';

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
      shareToken,
      status = 'Aprovado',
      scheduledDate,
      scheduledPeriod,
      accessNotes,
    } = await request.json();

    if (!quoteId && !shareToken) {
      return NextResponse.json({ error: 'quoteId ou shareToken é obrigatório.' }, { status: 400, headers: CORS_HEADERS });
    }

    const authCtx = await getAuthenticatedUserContext();
    const isStaff = Boolean(authCtx && isAdminOrCommercial(authCtx.role));

    const supabase = createAdminSupabase();

    // 1. Busca orçamento existente
    let quoteQuery = supabase.from('quotes').select('*');
    if (quoteId) {
      quoteQuery = quoteQuery.eq('id', quoteId);
    } else {
      quoteQuery = quoteQuery.eq('share_token', shareToken);
    }
    const { data: quote, error: errQ } = await quoteQuery.single();

    if (errQ || !quote) {
      return NextResponse.json({ error: errQ?.message || 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    // Sem autenticação da equipe, exige shareToken válido correspondente ao orçamento
    if (!isStaff && (!shareToken || quote.share_token !== shareToken)) {
      return NextResponse.json({ error: 'Token da proposta inválido ou ausente.' }, { status: 403, headers: CORS_HEADERS });
    }

    // Calcula data/hora de agendamento se fornecido
    let scheduledFor: string | null = null;
    let scheduleNote = '';
    if (scheduledDate) {
      let timeStr = '14:00:00';
      const p = (scheduledPeriod || 'tarde').toLowerCase();
      if (p.includes('manh') || p === 'manha') timeStr = '09:00:00';
      else if (p.includes('noite')) timeStr = '18:30:00';
      
      try {
        scheduledFor = new Date(`${scheduledDate}T${timeStr}-03:00`).toISOString();
      } catch (e) {
        scheduledFor = new Date().toISOString();
      }

      const periodLabel = p.includes('manh') ? 'Manhã (08:30 às 12:00)' : p.includes('noite') ? 'Noite (Após 18h)' : 'Tarde (13:00 às 17:30)';
      scheduleNote = `Agendamento Solicitado: ${scheduledDate} (${periodLabel}). `;
    }

    const fullNotes = `Orçamento aprovado pelo cliente online (${quote.quote_number}). ${scheduleNote}${accessNotes ? 'Instruções: ' + accessNotes : ''}`.trim();

    // Atualiza o status do orçamento
    const updateQuotePayload: any = { 
      status, 
      updated_at: new Date().toISOString() 
    };
    if (scheduleNote) {
      updateQuotePayload.notes = quote.notes ? `${quote.notes} | ${scheduleNote}` : scheduleNote;
    }

    const { data: updatedQuote } = await supabase
      .from('quotes')
      .update(updateQuotePayload)
      .eq('id', quote.id)
      .select('*')
      .single();

    // 2. Se foi aprovado, verifica se já existe uma Ordem de Serviço criada (idempotente por quote.id)
    let workOrder = null;
    if (status === 'Aprovado') {
      const { data: existingWO } = await supabase
        .from('work_orders')
        .select('*')
        .eq('quote_id', quote.id)
        .eq('tenant_id', quote.tenant_id)
        .maybeSingle();

      let parsedAddress = quote.customer_address || null;
      if (!parsedAddress && typeof quote.notes === 'string') {
        try {
          const parsed = JSON.parse(quote.notes);
          parsedAddress = parsed?.endereco_instalacao || parsed?.cliente?.endereco || null;
        } catch {}
      }

      if (!existingWO) {
        const orderNumber = `OS-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
        const shareTokenWo = (await import('crypto')).default.randomBytes(16).toString('hex');

        const itemsLines = (Array.isArray(quote.items) ? quote.items : [])
          .map((it: any) => `- ${it.qtd || it.quantity || 1}x ${it.desc || it.description || 'Serviço'}`)
          .join('\n');
        const scopeNote = `[ESCOPO ORIGINAL APROVADO — ${quote.quote_number}]\n${itemsLines || quote.service_type || 'Serviço'}\n${fullNotes}`.trim();

        const insertPayload: any = {
          order_number: orderNumber,
          share_token: shareTokenWo,
          quote_id: quote.id,
          customer_id: quote.customer_id,
          customer_name: quote.customer_name,
          customer_phone: quote.customer_phone || '',
          customer_address: parsedAddress,
          customer_city: quote.customer_city,
          equipment_brand: quote.equipment_brand,
          equipment_model: quote.equipment_model,
          service_type: quote.service_type || 'instalacao',
          status: 'pendente',
          total_service: quote.total || 0,
          technician_notes: scopeNote,
          scheduled_for: scheduledFor,
        };

        // Fallback retry com ou sem tenant_id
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
        // Atualiza a OS existente preservando endereço da instalação e escopo original
        const updateWOPayload: any = { updated_at: new Date().toISOString() };
        if (scheduledFor) updateWOPayload.scheduled_for = scheduledFor;
        if (fullNotes && !String(existingWO.technician_notes || '').includes(fullNotes)) {
          updateWOPayload.technician_notes = [existingWO.technician_notes, fullNotes].filter(Boolean).join('\n');
        }
        if (parsedAddress && !existingWO.customer_address) updateWOPayload.customer_address = parsedAddress;

        const { data: woData } = await supabase
          .from('work_orders')
          .update(updateWOPayload)
          .eq('id', existingWO.id)
          .select()
          .single();

        workOrder = woData || existingWO;
      }
    }

    return NextResponse.json(
      {
        success: true,
        quote: updatedQuote || quote,
        workOrder,
        scheduledDate,
        scheduledPeriod,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar status.' }, { status: 500, headers: CORS_HEADERS });
  }
}
