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
  'ar', 'condicionado', 'split', 'maquina', 'aparelho',
]);

interface HistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

function extractKeywords(text: string): string[] {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
    )
  ).slice(0, 6);
}

function buildGeminiContents(history: HistoryItem[], currentPrompt: string) {
  const sanitized: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];

  for (const item of history.slice(-8)) {
    const text = String(item?.content || '').trim();
    if (!text) continue;
    const role: 'user' | 'model' = item.role === 'assistant' ? 'model' : 'user';
    if (sanitized.length === 0 && role === 'model') continue;

    const prev = sanitized[sanitized.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text += `\n${text}`;
    } else {
      sanitized.push({ role, parts: [{ text }] });
    }
  }

  const last = sanitized[sanitized.length - 1];
  if (last && last.role === 'user') {
    last.parts[0].text += `\n${currentPrompt}`;
  } else {
    sanitized.push({ role: 'user', parts: [{ text: currentPrompt }] });
  }

  return sanitized;
}

async function callGeminiWithFallback(
  apiKey: string,
  systemInstruction: string,
  contents: { role: 'user' | 'model'; parts: { text: string }[] }[]
) {
  let lastError = 'Serviço de IA temporariamente indisponível.';

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.2,
            },
          }),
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

      if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }
    } catch (e: any) {
      lastError =
        e?.name === 'TimeoutError'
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
    const modelHint = String(body?.modelHint || '').trim();
    const history: HistoryItem[] = Array.isArray(body?.history) ? body.history : [];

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

    const recentUserText = [
      ...history.filter((h) => h.role === 'user').slice(-3).map((h) => h.content),
      modelHint,
      prompt,
    ].join(' ');

    const keywords = extractKeywords(recentUserText);

    let docQuery = ctx.supabase
      .from('documents')
      .select('id, name, document_type, manufacturers(name)')
      .eq('is_active', true)
      .limit(120);

    let modelQuery = ctx.supabase
      .from('equipment_models')
      .select('model_code, line_name, capacity_btu, technology, refrigerant_type, voltage, manufacturers(name)')
      .eq('active', true)
      .limit(40);

    let errQuery = ctx.supabase
      .from('error_codes')
      .select('code, title, compatible_line, description, diagnostic_procedure, possible_solutions, manufacturers(name)')
      .limit(40);

    if (manufacturerId) {
      docQuery = docQuery.eq('manufacturer_id', manufacturerId);
      modelQuery = modelQuery.eq('manufacturer_id', manufacturerId);
      errQuery = errQuery.eq('manufacturer_id', manufacturerId);
    }

    let pagesQuery = ctx.supabase
      .from('manual_pages')
      .select('document_id, page_number, raw_text, documents(name, manufacturer_id)')
      .limit(8);

    if (keywords.length > 0) {
      const orFilter = keywords.slice(0, 4).map((k) => `raw_text.ilike.%${k}%`).join(',');
      pagesQuery = pagesQuery.or(orFilter);
    }

    const [{ data: docs }, { data: models }, { data: errors }, { data: pages }] = await Promise.all([
      docQuery,
      modelQuery,
      errQuery,
      pagesQuery,
    ]);

    const filteredDocs = (docs || []).filter((d: any) => {
      if (keywords.length === 0) return true;
      const haystack = `${d.name} ${d.manufacturers?.name || ''} ${d.document_type}`.toLowerCase();
      return keywords.some((k) => haystack.includes(k));
    });

    const docsToShow = (filteredDocs.length > 0 ? filteredDocs : docs || []).slice(0, 35);

    const pagesBlock =
      pages && pages.length > 0
        ? pages
            .map(
              (p: any) =>
                `- [Manual: ${p.documents?.name || 'Documento'} | Pág. ${p.page_number}]: ${(p.raw_text || '').slice(0, 1000)}`
            )
            .join('\n')
        : 'NENHUMA PÁGINA INDEXADA ENCONTRADA (os manuais PDF ainda precisam ser indexados em manual_pages).';

    const systemInstruction = `Você é o Especialista Técnico Sênior em Climatização HVAC da W.A. Ar-Condicionado.
Responda sempre em português do Brasil, de forma objetiva, segura e estruturada para técnicos em campo.

PROTOCOLO OBRIGATÓRIO DE SEGURANÇA E CONFIRMAÇÃO DE MÁQUINA (REGRA RÍGIDA ANTI-CHUTE):
1. NUNCA chute, suponha, estime ou invente valores críticos específicos de equipamento (como carga de gás em gramas, complemento g/m, curva ôhmica exata de sensor NTC, pinagem de placa eletrônica, torque específico ou código de erro ambíguo).
2. REGRA MANDATÓRIA DE CONFIRMAÇÃO PRÉVIA: Se o técnico perguntar carga de gás, sensor NTC, pinagem ou código de erro específico sem informar com precisão a marca, modelo completo/exato e fluido refrigerante (exemplo: "carga de gas lg 9000 btu"), você É ESTRITAMENTE PROIBIDO de fornecer qualquer número, peso ou quantidade de gás de imediato.
   Nesse caso, você DEVE OBRIGATORIAMENTE PARAR e fazer de 2 a 3 perguntas curtas e diretas de confirmação antes de qualquer número:
   - 1) Qual é o código de modelo exato e completo da unidade condensadora/evaporadora constante na etiqueta?
   - 2) Qual é o fluido refrigerante indicado na placa de identificação (ex: R-410A ou R-32)?
   - 3) Qual é o comprimento total da tubulação instalada entre as unidades?
   (Pode também orientar o técnico a utilizar a opção "Ler Etiqueta" no app se a etiqueta estiver de difícil leitura manual).
3. Mesmo após o técnico confirmar o modelo: se o dado exato NÃO estiver nos "TRECHOS EXTRAÍDOS DOS MANUAIS" ou nos "CÓDIGOS DE ERRO CADASTRADOS" abaixo, informe com total transparência: "Este valor exato ainda não está indexado nos manuais da central — confirme diretamente na etiqueta lateral da condensadora ou abra o PDF correspondente na aba Manuais."
4. Apenas para procedimentos universais de boas práticas (ex.: como fazer vácuo abaixo de 500 mícrons, teste de estanqueidade com nitrogênio a 450 PSI, descarga de capacitores), você pode orientar diretamente sem bloquear a resposta.
5. Inclua sempre um alerta breve de segurança elétrica ou frigorífica quando envolver placas inverter, compressor ou fluido R-32/R-410A.

CONTEXTO ATUAL DA CENTRAL TÉCNICA W.A.:
Modelo informado no filtro: ${modelHint || 'Não informado pelo técnico'}

MANUAIS RELACIONADOS NA BIBLIOTECA (${(docs || []).length} no total):
${docsToShow.map((d: any) => `- ${d.name} (${d.manufacturers?.name} - ${d.document_type})`).join('\n') || 'Nenhum manual listado.'}

MODELOS CADASTRADOS:
${(models || []).map((m: any) => `- ${m.manufacturers?.name} ${m.model_code} (${m.line_name || ''}) | ${m.capacity_btu || '?'} BTU | ${m.technology} | Gás: ${m.refrigerant_type || '?'} | ${m.voltage || '?'}`).join('\n') || 'Nenhum modelo listado.'}

TRECHOS EXTRAÍDOS DOS MANUAIS (manual_pages):
${pagesBlock}

CÓDIGOS DE ERRO CADASTRADOS:
${(errors || []).map((e: any) => `- [${e.manufacturers?.name} | ${e.compatible_line}] ${e.code}: ${e.title}. Causa: ${e.description}. Teste: ${e.diagnostic_procedure}. Solução: ${e.possible_solutions}`).join('\n') || 'Nenhum código listado.'}`;

    const userPromptWithHint = modelHint
      ? `[Modelo selecionado pelo técnico: ${modelHint}]\n${prompt}`
      : prompt;

    const contents = buildGeminiContents(history, userPromptWithHint);
    const aiResult = await callGeminiWithFallback(apiKey, systemInstruction, contents);

    if (!aiResult.ok) {
      return NextResponse.json(
        {
          error: `Servidores da IA ocupados no momento (${aiResult.error}). Tente novamente em alguns segundos.`,
        },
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
