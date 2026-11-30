import { NextResponse } from 'next/server';
import { interpretarComIA, interpretarPorRegras } from '@/lib/interpretar-pedido';
import { createServerSupabase } from '@/lib/supabase/server';

export const maxDuration = 30;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

// Limite simples anti-abuso: 20 interpretações por minuto por IP
const janela = new Map<string, number[]>();
function permitido(ip: string) {
  const agora = Date.now();
  const lista = (janela.get(ip) || []).filter((t) => agora - t < 60_000);
  lista.push(agora);
  janela.set(ip, lista);
  return lista.length <= 20;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const texto = String(body?.texto || '').slice(0, 3000).trim();
    if (!texto) {
      return NextResponse.json({ error: 'Cole o texto do pedido.' }, { status: 400, headers: CORS_HEADERS });
    }

    const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
    // A IA só roda para a equipe logada (evita que estranhos consumam a cota)
    const { data: auth } = await createServerSupabase().auth.getUser();
    const usarIA = !!auth?.user && body?.usarIA !== false && permitido(ip);

    const resultado = usarIA
      ? await interpretarComIA(texto, { servicoPadrao: body?.servico, aparelhosFormulario: body?.aparelhos })
      : interpretarPorRegras(texto, body?.servico);

    return NextResponse.json({ success: true, resultado }, { status: 200, headers: CORS_HEADERS });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao interpretar pedido.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
