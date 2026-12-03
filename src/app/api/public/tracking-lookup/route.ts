import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';
import { sanitizePostgrestValue } from '@/lib/security';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    const { query } = await request.json();

    if (!query || String(query).trim().length < 3) {
      return NextResponse.json({ error: 'Informe seu WhatsApp ou número da OS.' }, { status: 400, headers: CORS_HEADERS });
    }

    const clean = sanitizePostgrestValue(String(query));
    const cleanPhone = String(query).replace(/\D/g, '');
    const supabase = createAdminSupabase();

    if (!clean && cleanPhone.length < 8) {
      return NextResponse.json({ error: 'Informe seu WhatsApp ou número da OS.' }, { status: 400, headers: CORS_HEADERS });
    }

    // 1. Tenta buscar por número de OS ou token
    let wo: any = null;
    if (clean) {
      const { data } = await supabase
        .from('work_orders')
        .select('id, order_number, share_token, customer_name, status')
        .or(`order_number.ilike.%${clean}%,share_token.eq.${clean}`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      wo = data;
    }

    // 2. Se não achou e tem dígitos, busca por telefone do cliente
    if (!wo && cleanPhone.length >= 8) {
      const { data: woByPhone } = await supabase
        .from('work_orders')
        .select('id, order_number, share_token, customer_name, status')
        .ilike('customer_phone', `%${cleanPhone.slice(-8)}%`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (woByPhone) wo = woByPhone;
    }

    // 3. Se ainda não achou, tenta achar por proposta (quote)
    if (!wo && cleanPhone.length >= 8) {
      const { data: quote } = await supabase
        .from('quotes')
        .select('id, share_token, customer_name')
        .ilike('customer_phone', `%${cleanPhone.slice(-8)}%`)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (quote) {
        return NextResponse.json(
          {
            found: true,
            type: 'proposta',
            url: `/manual/proposta?token=${quote.share_token}`,
            customer_name: quote.customer_name,
          },
          { status: 200, headers: CORS_HEADERS }
        );
      }
    }

    if (!wo) {
      return NextResponse.json(
        { found: false, message: 'Nenhum atendimento ativo localizado para estes dados.' },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        found: true,
        type: 'work_order',
        url: `/manual/acompanhar?token=${wo.share_token}`,
        order_number: wo.order_number,
        customer_name: wo.customer_name,
        status: wo.status,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar atendimento.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
