import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

export const maxDuration = 60;

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
];

const STOP_WORDS = new Set([
  'para', 'qual', 'quais', 'como', 'com', 'sem', 'dos', 'das', 'nos', 'nas',
  'que', 'uma', 'uns', 'por', 'mais', 'menos', 'sobre', 'entre', 'pelo',
  'pela', 'esse', 'esta', 'isso', 'correta', 'correto', 'fazer', 'monte',
  'passo', 'tecnico', 'tecnica', 'checklist', 'ferramentas', 'cuidados',
]);

async function callGeminiWithFallback(apiKey: string, parts: any[]) {
  let lastError = 'Serviço de IA temporariamente indisponível.';

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts }] }),
          signal: AbortSignal.timeout(22000),
        }
      );

      const data = await response.json();

      if (response.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return { ok: true as const, text, model };
        }
      }

      lastError = data?.error?.message || `HTTP ${response.status} em ${model}`;

      // Se não for erro temporário de demanda/limite/disponibilidade, ainda tenta próximo modelo
      if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }
    } catch (e: any) {
      lastError = e?.name === 'TimeoutError'
        ? `Tempo excedido em ${model}`
        : e?.message || `Falha de rede em ${model}`;
    }
  }

  return { ok: false as const, error: lastError };
}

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
      .limit(25);

    if (manufacturerId) {
      docQuery = docQuery.eq('manufacturer_id', manufacturerId);
      errQuery = errQuery.eq('manufacturer_id', manufacturerId);
    }

    const keywords = prompt
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
      .slice(0, 3);

    let pagesQuery = ctx.supabase
      .from('manual_pages')
      .select('document_id, page_number, raw_text, documents(name)')
      .limit(6);

    if (keywords.length > 0) {
      const orFilter = keywords.map((k) => `raw_text.ilike.%${k}%`).join(',');
      pagesQuery = pagesQuery.or(orFilter);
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
Use prioritariamente os dados e trechos de manuais fornecidos abaixo. Se algum valor específico (como carga exata em gramas de R-32 ou R-410A) depender do código exato da condensadora e metragem da linha, informe a faixa típica de referência, oriente conferir a etiqueta lateral e nunca invente especificação exata de modelo não confirmado. Inclua um alerta rápido de segurança elétrica/frigorífica.

${contextBlock}

PERGUNTA DO TÉCNICO:
${prompt}`;

    const aiResult = await callGeminiWithFallback(apiKey, [{ text: fullPrompt }]);

    if (!aiResult.ok) {
      return NextResponse.json(
        { error: `Servidores da IA ocupados no momento (${aiResult.error}). Tente novamente em alguns segundos.` },
        { status: 503 }
      );
    }

    const citations = (pages || []).slice(0, 3).map((p: any) => ({
      document_id: p.document_id,
      document_name: p.documents?.name || 'Manual Técnico',
      page_number: p.page_number,
    }));

    return NextResponse.json({
      answer: aiResult.text,
      reply: aiResult.text,
      modelUsed: aiResult.model,
      citations,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro interno ao consultar IA Técnica.' },
      { status: 500 }
    );
  }
}
