import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { interpretarComIA, extrairServico } from '@/lib/interpretar-pedido';
import { isAdminOrCommercial } from '@/lib/security';

export const maxDuration = 30;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

// Tira o pedido da fila (já atendido ou descartado)
export async function PATCH(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
    }
    if (!isAdminOrCommercial(authCtx.role)) {
      return NextResponse.json({ error: 'Sem permissão para atualizar leads.' }, { status: 403, headers: CORS_HEADERS });
    }

    const { id, status } = await request.json();
    if (!id || !['Em Negociação', 'Cancelado'].includes(status)) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400, headers: CORS_HEADERS });
    }
    const { error } = await createAdminSupabase()
      .from('quotes')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('operator_name', 'Site W.A.');
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500, headers: CORS_HEADERS });
    }
    return NextResponse.json({ success: true }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar pedido.' }, { status: 500, headers: CORS_HEADERS });
  }
}

// Lista os pedidos do site que ainda não viraram orçamento
export async function GET() {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401, headers: CORS_HEADERS });
    }
    if (!isAdminOrCommercial(authCtx.role)) {
      return NextResponse.json({ error: 'Sem permissão para listar leads.' }, { status: 403, headers: CORS_HEADERS });
    }

    const supabase = createAdminSupabase();
    const { data: leads, error } = await supabase
      .from('quotes')
      .select('*')
      .eq('operator_name', 'Site W.A.')
      .eq('status', 'Pendente')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500, headers: CORS_HEADERS });
    }

    const lista = (leads || []).map((l: any) => {
      let analise = null;
      try {
        analise = l.notes ? JSON.parse(l.notes) : null;
      } catch {
        analise = null;
      }
      return { ...l, analise };
    });

    return NextResponse.json({ success: true, leads: lista }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao buscar leads.' }, { status: 500, headers: CORS_HEADERS });
  }
}

// Recebe o pedido do formulário do site
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supabase = createAdminSupabase();

    const {
      nome: rawNome = '',
      telefone = '',
      cidade = 'Indaiatuba',
      servico = '',
      detalhes = '',
      tipoLocal = '',
      periodo = '',
      raw = '',
      aparelhos = [],
      origem = 'Site W.A.',
    } = body;

    const cleanPhone = String(telefone).replace(/\D/g, '');
    const nome = String(rawNome).trim() || (cleanPhone ? `Cliente ${cleanPhone.slice(-4)}` : '');

    if (!nome) {
      return NextResponse.json({ error: 'Informe o nome ou telefone do cliente.' }, { status: 400, headers: CORS_HEADERS });
    }
    const serviceKey = extrairServico(String(servico)) || 'instalacao';

    // Interpreta o pedido (formulário estruturado + texto livre + IA quando faltar algo)
    const textoBase = [raw, detalhes ? `Detalhes: ${detalhes}` : ''].filter(Boolean).join('\n');
    const analise = await interpretarComIA(textoBase || `${servico} ${detalhes}`, {
      servicoPadrao: String(servico),
      aparelhosFormulario: Array.isArray(aparelhos) ? aparelhos.slice(0, 15) : [],
    });

    const principal = analise.aparelhos[0];
    const qtdTotal = analise.aparelhos.reduce((s, a) => s + (a.qtd || 1), 0);

    const authCtx = await getAuthenticatedUserContext();
    let tenantId = authCtx?.tenantId || '';
    if (!tenantId && typeof body.tenantSlug === 'string' && body.tenantSlug.trim()) {
      const { data: tRow } = await supabase
        .from('tenants')
        .select('id')
        .eq('slug', body.tenantSlug.trim().toLowerCase())
        .maybeSingle();
      if (tRow?.id) tenantId = tRow.id;
    }
    if (!tenantId) tenantId = '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

    // 1. Cadastra ou vincula cliente existente no tenant (SEM sobrescrever nome de familiar/cadastro antigo!)
    let customerId: string | null = null;
    if (cleanPhone) {
      const { data: existing } = await supabase
        .from('customers')
        .select('id')
        .eq('tenant_id', tenantId)
        .eq('phone', cleanPhone)
        .limit(1)
        .maybeSingle();
      if (existing) {
        customerId = existing.id;
      } else {
        const custData: any = {
          name: nome,
          phone: cleanPhone,
          city: cidade,
          address: body.endereco || tipoLocal || '',
        };
        const { data: novo } = await supabase
          .from('customers')
          .insert({ ...custData, tenant_id: tenantId })
          .select('id')
          .single();
        if (novo) customerId = novo.id;
      }
    }

    // 2. Cria o pedido pendente (vira orçamento quando a equipe revisar)
    const quotePayload: any = {
      quote_number: `SITE-${Date.now().toString().slice(-6)}`,
      customer_id: customerId,
      customer_name: nome,
      customer_phone: cleanPhone || 'Não informado',
      customer_city: cidade,
      service_type: serviceKey,
      equipment_brand: principal?.marca || null,
      equipment_btus: principal?.btus ? String(principal.btus) : null,
      equipment_model: detalhes || null,
      quantity: qtdTotal,
      status: 'Pendente',
      operator_name: String(origem || 'Site W.A.'),
      share_token: crypto.randomUUID().replace(/-/g, ''),
      items: analise.aparelhos.map((a) => ({
        desc: `${servico || a.servico}${a.marca ? ' — ' + a.marca : ''}${a.btus ? ' ' + a.btus + ' BTUs' : ''}`,
        ...a,
      })),
      notes: JSON.stringify({ ...analise, tipoLocal, periodo, raw, endereco_instalacao: body.endereco || undefined }),
    };

    let { data: newQuote, error: quoteError } = await supabase
      .from('quotes')
      .insert({ ...quotePayload, tenant_id: tenantId })
      .select('*')
      .single();

    if (quoteError) {
      const retry = await supabase.from('quotes').insert(quotePayload).select('*').single();
      newQuote = retry.data;
      quoteError = retry.error;
    }

    if (quoteError) {
      console.error('Erro ao inserir lead do site:', quoteError);
      return NextResponse.json({ error: quoteError.message }, { status: 500, headers: CORS_HEADERS });
    }

    return NextResponse.json(
      { success: true, message: 'Lead registrado com sucesso!', lead: newQuote, quote: newQuote, analise },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    console.error('Erro ao processar lead:', err);
    return NextResponse.json({ error: err?.message || 'Erro interno no servidor.' }, { status: 500, headers: CORS_HEADERS });
  }
}
