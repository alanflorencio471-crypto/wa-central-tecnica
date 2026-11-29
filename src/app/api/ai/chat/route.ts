import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const body = await request.json();
    const prompt = String(body?.prompt || body?.message || '').trim();
    const manufacturerId = body?.manufacturerId || null;

    if (!prompt) {
      return NextResponse.json({ error: 'Digite sua dúvida técnica.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    let docQuery = ctx.supabase
      .from('documents')
      .select('id, name, document_type, manufacturers(name)')
      .eq('is_active', true)
      .limit(25);

    let errQuery = ctx.supabase
      .from('error_codes')
      .select('code, title, compatible_line, description, diagnostic_procedure, possible_solutions, manufacturers(name)')
      .limit(20);

    if (manufacturerId) {
      docQuery = docQuery.eq('manufacturer_id', manufacturerId);
      errQuery = errQuery.eq('manufacturer_id', manufacturerId);
    }

    const keywords = prompt
      .replace(/[^\w\sÀ-ÿ-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
      .slice(0, 4);

    let pagesQuery = ctx.supabase
      .from('manual_pages')
      .select('document_id, page_number, raw_text, documents(name)')
      .limit(6);

    if (keywords.length > 0) {
      pagesQuery = pagesQuery.ilike('raw_text', `%${keywords[0]}%`);
    }

    const [{ data: docs }, { data: errors }, { data: pages }] = await Promise.all([
      docQuery,
      errQuery,
      pagesQuery,
    ]);

    const pagesBlock =
      pages && pages.length > 0
        ? pages
            .map(
              (p: any) =>
                `- [Manual: ${p.documents?.name || 'Documento'} | Pág. ${p.page_number}]: ${(p.raw_text || '').slice(0, 900)}`
            )
            .join('\n')
        : 'Nenhum trecho indexado encontrado para estas palavras-chave.';

    const contextBlock = `
MANUAIS DISPONÍVEIS NA CENTRAL:
${(docs || []).map((d: any) => `- ${d.name} (${d.manufacturers?.name} - ${d.document_type})`).join('\n') || 'Nenhum manual cadastrado.'}

TRECHOS EXTRAÍDOS DOS MANUAIS:
${pagesBlock}

CÓDIGOS DE ERRO CADASTRADOS:
${(errors || []).map((e: any) => `- [${e.manufacturers?.name} | ${e.compatible_line}] ${e.code}: ${e.title}. Causa: ${e.description}. Teste: ${e.diagnostic_procedure}. Solução: ${e.possible_solutions}`).join('\n') || 'Nenhum código cadastrado.'}
    `.trim();

    const fullPrompt = `Você é o Especialista Técnico Sênior em Climatização HVAC da W.A. Ar-Condicionado.
Responda em português do Brasil de forma prática, estruturada e segura para um técnico em campo.
Use prioritariamente os dados e trechos de manuais fornecidos abaixo. Se a carga exata em gramas variar conforme o modelo específico (ex: R-32 vs R-410A ou comprimento da linha), informe a faixa típica de referência, oriente conferir a etiqueta da condensadora e nunca invente valores exatos sem confirmar o código do modelo. Inclua um alerta rápido de segurança elétrica/frigorífica.

${contextBlock}

PERGUNTA DO TÉCNICO:
${prompt}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: fullPrompt }] }],
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Erro na API Gemini.' },
        { status: response.status }
      );
    }

    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Não foi possível gerar resposta no momento.';

    const citations = (pages || []).slice(0, 3).map((p: any) => ({
      document_id: p.document_id,
      document_name: p.documents?.name || 'Manual Técnico',
      page_number: p.page_number,
    }));

    return NextResponse.json({ answer, reply: answer, citations });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro interno ao consultar IA Técnica.' },
      { status: 500 }
    );
  }
}
