import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { message, manufacturerId } = await request.json();
    if (!message || typeof message !== 'string') {
      return NextResponse.json({ error: 'Pergunta inválida.' }, { status: 400 });
    }

    let errorQuery = ctx.supabase
      .from('error_codes')
      .select('code, title, compatible_line, description, diagnostic_procedure, possible_solutions, manufacturers(name)')
      .limit(15);

    let docQuery = ctx.supabase
      .from('documents')
      .select('name, document_type, manufacturers(name)')
      .eq('is_active', true)
      .limit(20);

    if (manufacturerId) {
      errorQuery = errorQuery.eq('manufacturer_id', manufacturerId);
      docQuery = docQuery.eq('manufacturer_id', manufacturerId);
    }

    const [{ data: errors }, { data: docs }] = await Promise.all([errorQuery, docQuery]);

    const contextBlock = `
DOCUMENTOS CADASTRADOS NA CENTRAL:
${(docs || []).map((d: any) => `- ${d.name} (${d.manufacturers?.name} - ${d.document_type})`).join('\n') || 'Nenhum documento cadastrado ainda.'}

CÓDIGOS DE ERRO CADASTRADOS:
${(errors || []).map((e: any) => `- [${e.manufacturers?.name} | ${e.compatible_line}] Código ${e.code}: ${e.title}. Causa: ${e.description}. Teste: ${e.diagnostic_procedure}. Solução: ${e.possible_solutions}`).join('\n') || 'Nenhum código cadastrado ainda.'}
    `.trim();

    const prompt = `Você é o Especialista Técnico Sênior em Climatização HVAC da W.A. Ar-Condicionado.
Responda em português do Brasil, de forma prática, direta e segura para um técnico em campo usando celular.
Use prioritariamente os dados cadastrados abaixo. Se a dúvida for sobre procedimentos gerais de HVAC (desmontagem de evaporadora, retirada de turbina, vácuo, superaquecimento, teste de sensores NTC, IPM, compressor inverter), responda com precisão técnica e inclua sempre um alerta rápido de segurança elétrica/frigorífica. Nunca invente valores específicos de um modelo se não tiver certeza.

${contextBlock}

PERGUNTA DO TÉCNICO:
${message}`;

    const apiKey = process.env.GEMINI_API_KEY;
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      data?.error?.message ||
      'Sem resposta da IA no momento.';

    return NextResponse.json({ reply });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao consultar IA Técnica.' },
      { status: 500 }
    );
  }
}
