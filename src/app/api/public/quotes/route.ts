import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { isAdminOrCommercial } from '@/lib/security';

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
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const quoteNumber = searchParams.get('numero');

    const supabase = createAdminSupabase();

    if (token) {
      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('share_token', token)
        .single();

      if (error || !data) {
        return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
      }
      return NextResponse.json({ quote: data }, { status: 200, headers: CORS_HEADERS });
    }

    if (quoteNumber) {
      const authCtx = await getAuthenticatedUserContext();
      if (!authCtx) {
        return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
      }
      const { data, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('quote_number', quoteNumber)
        .single();

      if (error || !data) {
        return NextResponse.json({ error: 'Orçamento não encontrado.' }, { status: 404, headers: CORS_HEADERS });
      }
      return NextResponse.json({ quote: data }, { status: 200, headers: CORS_HEADERS });
    }

    // Listagem geral exige usuário autenticado
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
    }

    // Retorna os últimos 50 orçamentos
    const { data: quotes, error } = await supabase
      .from('quotes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500, headers: CORS_HEADERS });
    }

    return NextResponse.json({ quotes: quotes || [] }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao listar orçamentos.' }, { status: 500, headers: CORS_HEADERS });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    const body = await request.json();
    const supabase = createAdminSupabase();

    const {
      numero,
      cliente,
      fone,
      cidade = 'Indaiatuba',
      status = 'Pendente',
      servico = 'instalacao',
      marca,
      modelo,
      btus,
      qtd = 1,
      metros = 0,
      total = 0,
      totalPix = 0,
      pixPct = 5,
      operador = 'Alan',
      itens = [],
      observacoes = '',
    } = body;

    // Nunca confiar em tenantId vindo do corpo da requisição
    const tenantId = authCtx?.tenantId || '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

    if (!numero || !cliente) {
      return NextResponse.json({ error: 'Campos número e cliente são obrigatórios.' }, { status: 400, headers: CORS_HEADERS });
    }

    const cleanPhone = (fone || '').replace(/\D/g, '');

    // 1. Cadastra ou atualiza o cliente na base unificada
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
          .update({ name: cliente, city: cidade, updated_at: new Date().toISOString() })
          .eq('id', customerId);
      } else {
        const custData: any = { name: cliente, phone: cleanPhone, city: cidade };
        let { data: newCustomer, error: cErr } = await supabase
          .from('customers')
          .insert({ tenant_id: tenantId, ...custData })
          .select('id')
          .single();
        if (cErr) {
          const retry = await supabase.from('customers').insert(custData).select('id').single();
          newCustomer = retry.data;
        }
        if (newCustomer) customerId = newCustomer.id;
      }
    }

    // 2. Salva ou atualiza o orçamento
    const { data: existingQuote } = await supabase
      .from('quotes')
      .select('id, share_token, operator_name')
      .eq('quote_number', numero)
      .maybeSingle();

    let savedQuote;
    if (existingQuote) {
      if (!authCtx || !isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json(
          { error: 'Apenas equipe comercial autenticada pode atualizar orçamentos existentes.' },
          { status: 403, headers: CORS_HEADERS }
        );
      }
      const updatePayload: any = {
        customer_id: customerId,
        customer_name: cliente,
        customer_phone: cleanPhone,
        customer_city: cidade,
        status,
        service_type: servico,
        equipment_brand: marca || null,
        equipment_model: modelo || null,
        equipment_btus: btus ? String(btus) : null,
        quantity: Number(qtd) || 1,
        pipe_length_meters: Number(metros) || 0,
        subtotal: Number(total) || 0,
        total: Number(total) || 0,
        total_pix: Number(totalPix) || 0,
        pix_discount_pct: Number(pixPct) || 0,
        operator_name: existingQuote.operator_name || operador,
        notes: observacoes,
        items: Array.isArray(itens) ? itens : [],
        updated_at: new Date().toISOString(),
      };

      const { data, error } = await supabase
        .from('quotes')
        .update(updatePayload)
        .eq('id', existingQuote.id)
        .select()
        .single();

      if (error) throw error;
      savedQuote = data;

      // Mantém eventual OS vinculada sincronizada caso nome/cidade/aparelho sejam editados
      await supabase
        .from('work_orders')
        .update({
          customer_name: cliente,
          customer_phone: cleanPhone,
          customer_city: cidade,
          equipment_brand: marca || null,
          equipment_model: modelo || null,
          total_service: Number(total) || 0,
          updated_at: new Date().toISOString(),
        })
        .eq('quote_id', existingQuote.id);
    } else {
      const insertPayload: any = {
        quote_number: numero,
        customer_id: customerId,
        customer_name: cliente,
        customer_phone: cleanPhone,
        customer_city: cidade,
        status,
        service_type: servico,
        equipment_brand: marca || null,
        equipment_model: modelo || null,
        equipment_btus: btus ? String(btus) : null,
        quantity: Number(qtd) || 1,
        pipe_length_meters: Number(metros) || 0,
        subtotal: Number(total) || 0,
        total: Number(total) || 0,
        total_pix: Number(totalPix) || 0,
        pix_discount_pct: Number(pixPct) || 0,
        operator_name: operador,
        notes: observacoes,
        items: Array.isArray(itens) ? itens : [],
      };

      let { data, error } = await supabase
        .from('quotes')
        .insert({ tenant_id: tenantId, ...insertPayload })
        .select()
        .single();

      if (error) {
        const retry = await supabase.from('quotes').insert(insertPayload).select().single();
        data = retry.data;
        error = retry.error;
      }
      if (error) throw error;
      savedQuote = data;
    }

    const publicBase = await getTenantPublicBaseUrl(savedQuote.tenant_id);
    const shareUrl = `${publicBase}/proposta?token=${savedQuote.share_token}`;

    return NextResponse.json(
      {
        success: true,
        quote: savedQuote,
        share_url: shareUrl,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao salvar orçamento.' }, { status: 500, headers: CORS_HEADERS });
  }
}
