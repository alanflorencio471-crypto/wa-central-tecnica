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
    const { quoteId, status = 'Aprovado' } = await request.json();

    if (!quoteId) {
      return NextResponse.json({ error: 'quoteId é obrigatório.' }, { status: 400, headers: CORS_HEADERS });
    }

    const supabase = createAdminSupabase();

    // 1. Atualiza o status do orçamento
    const { data: quote, error: errQ } = await supabase
      .from('quotes')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', quoteId)
      .select('*')
      .single();

    if (errQ || !quote) {
      return NextResponse.json({ error: errQ?.message || 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
    }

    // 2. Se foi aprovado, verifica se já existe uma Ordem de Serviço criada
    let workOrder = null;
    if (status === 'Aprovado') {
      const { data: existingWO } = await supabase
        .from('work_orders')
        .select('id, order_number')
        .eq('quote_id', quoteId)
        .maybeSingle();

      if (!existingWO) {
        // Gera número sequencial de OS: OS-2026-XXX
        const { count } = await supabase.from('work_orders').select('*', { count: 'exact', head: true });
        const seqNumber = String((count || 0) + 1).padStart(3, '0');
        const orderNumber = `OS-2026-${seqNumber}`;

        const { data: newWO, error: errWO } = await supabase
          .from('work_orders')
          .insert({
            tenant_id: quote.tenant_id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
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
            technician_notes: `Orçamento aprovado pelo cliente online (${quote.quote_number}).`,
          })
          .select()
          .single();

        if (!errWO) {
          workOrder = newWO;
        }
      } else {
        workOrder = existingWO;
      }
    }

    return NextResponse.json(
      {
        success: true,
        quote,
        workOrder,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar status.' }, { status: 500, headers: CORS_HEADERS });
  }
}
