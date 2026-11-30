import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  try {
    const supabase = createAdminSupabase();

    // Retorna os últimos leads/solicitações do site pendentes
    const { data: leads, error } = await supabase
      .from('quotes')
      .select('*')
      .eq('operator_name', 'Site W.A.')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500, headers: CORS_HEADERS });
    }

    return NextResponse.json({ success: true, leads: leads || [] }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao buscar leads.' }, { status: 500, headers: CORS_HEADERS });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supabase = createAdminSupabase();

    const {
      nome,
      telefone = '',
      cidade = 'Indaiatuba',
      servico = 'Higienização',
      qtd = 1,
      detalhes = '',
      tipoLocal = '',
      periodo = '',
      raw = '',
    } = body;

    if (!nome) {
      return NextResponse.json(
        { error: 'Nome do cliente é obrigatório.' },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const cleanPhone = String(telefone).replace(/\D/g, '');

    // Mapeamento amigável do serviço para a chave do sistema
    let serviceKey = 'instalacao';
    const sLower = String(servico).toLowerCase();
    if (sLower.includes('higieniz') || sLower.includes('limpeza')) {
      serviceKey = 'higienizacao';
    } else if (sLower.includes('conserto') || sLower.includes('manuten') || sLower.includes('gás')) {
      serviceKey = 'manutencao';
    } else if (sLower.includes('pmoc') || sLower.includes('contrato')) {
      serviceKey = 'pmoc';
    } else if (sLower.includes('visita')) {
      serviceKey = 'visita';
    }

    // Extrair BTUs dos detalhes se houver
    let btus = '12000';
    const dLower = String(detalhes).toLowerCase();
    if (/30\.?000|36\.?000|30k|36k/.test(dLower)) btus = '30000';
    else if (/22\.?000|24\.?000|22k|24k/.test(dLower)) btus = '24000';
    else if (/18\.?000|18k/.test(dLower)) btus = '18000';
    else if (/9\.?000|9k/.test(dLower)) btus = '9000';

    // 1. Cadastra ou atualiza o cliente se tiver telefone
    let customerId: string | null = null;
    if (cleanPhone) {
      const { data: existingCustomer } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', cleanPhone)
        .maybeSingle();

      if (existingCustomer) {
        customerId = existingCustomer.id;
        await supabase
          .from('customers')
          .update({ name: nome, city: cidade, updated_at: new Date().toISOString() })
          .eq('id', customerId);
      } else {
        const { data: newCustomer } = await supabase
          .from('customers')
          .insert({ name: nome, phone: cleanPhone, city: cidade, address: tipoLocal })
          .select('id')
          .single();
        if (newCustomer) customerId = newCustomer.id;
      }
    }

    // 2. Cria o orçamento pendente do site
    const quoteNumber = `SITE-${Date.now().toString().slice(-6)}`;
    const shareToken = crypto.randomUUID().replace(/-/g, '');

    const { data: newQuote, error: quoteError } = await supabase
      .from('quotes')
      .insert({
        quote_number: quoteNumber,
        customer_id: customerId,
        customer_name: nome,
        customer_phone: cleanPhone || 'Não informado',
        customer_city: cidade,
        service_type: serviceKey,
        equipment_btus: btus,
        equipment_model: detalhes,
        status: 'Pendente',
        operator_name: 'Site W.A.',
        share_token: shareToken,
        items: [
          {
            desc: servico + (detalhes ? ` (${detalhes})` : ''),
            qtd: parseInt(String(qtd), 10) || 1,
            tipoLocal,
            periodo,
            raw,
          },
        ],
      })
      .select('*')
      .single();

    if (quoteError) {
      console.error('Erro ao inserir lead do site:', quoteError);
      return NextResponse.json(
        { error: quoteError.message },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Lead registrado com sucesso!',
        lead: newQuote,
      },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('Erro ao processar lead:', err);
    return NextResponse.json(
      { error: err?.message || 'Erro interno no servidor.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
