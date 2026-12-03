import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { checkTenantAiQuota, recordTenantAiUsage } from '@/lib/ai-quota';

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
  ).slice(0, 30);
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

    const quota = await checkTenantAiQuota(ctx.tenantId);
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: `Limite mensal de IA do plano atingido (${quota.usedThisMonth}/${quota.monthlyLimit}). Faça upgrade para continuar.`,
        },
        { status: 429 }
      );
    }

    recordTenantAiUsage({
      tenantId: ctx.tenantId,
      userId: ctx.user.id,
      feature: 'chat',
    }).catch(() => {});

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

    const [{ data: docs }, { data: models }, { data: errors }] = await Promise.all([
      docQuery,
      modelQuery,
      errQuery,
    ]);

    const userTokens = [
      ...extractKeywords(recentUserText),
      ...extractKeywords(modelHint),
      ...extractKeywords(prompt),
    ];

    const fullText = (recentUserText + ' ' + modelHint + ' ' + prompt).toLowerCase();

    // Detecção de capacidade típica em climatização
    const is9k = /09|9000|9\.000|\b9k\b/.test(fullText);
    const is12k = /12|12000|12\.000|\b12k\b/.test(fullText);
    const is18k = /18|18000|18\.000|\b18k\b/.test(fullText);
    const is24k = /24|24000|24\.000|\b24k\b/.test(fullText);
    const is36k = /36|36000|36\.000|\b36k\b/.test(fullText);
    const is60k = /60|60000|60\.000|\b60k\b/.test(fullText);

    // Ranqueia documentos por relevância semântica à pergunta e modelo
    const scoredDocs = (docs || [])
      .map((d: any) => {
        let score = 0;
        const nameLower = d.name.toLowerCase();
        const haystack = `${nameLower} ${(d.related_models_text || '').toLowerCase()} ${(d.document_type || '').toLowerCase()}`;

        for (const token of userTokens) {
          if (haystack.includes(token)) {
            if (['voice', 'dual', 'artcool', 'compact'].includes(token)) score += 30;
            else if (['inverter', 'hi-wall', 'cassete', 'teto', 'piso', 'multi'].includes(token)) score += 15;
            else if (['r32', 'r-32', 'r410a', 'r-410a'].includes(token)) score += 15;
            else score += 5;
          }
        }

        if (is9k && (nameLower.includes('9.000') || nameLower.includes('9k') || nameLower.includes('9-12k') || nameLower.includes('9 e 12'))) score += 50;
        if (is12k && (nameLower.includes('12.000') || nameLower.includes('12k') || nameLower.includes('9-12k') || nameLower.includes('12-18k'))) score += 35;
        if (is18k && (nameLower.includes('18.000') || nameLower.includes('18k') || nameLower.includes('18-24k'))) score += 35;
        if (is24k && (nameLower.includes('24.000') || nameLower.includes('24k') || nameLower.includes('18-24k'))) score += 35;
        if (is36k && (nameLower.includes('36.000') || nameLower.includes('36k') || nameLower.includes('30-36k') || nameLower.includes('36-60k'))) score += 35;
        if (is60k && (nameLower.includes('60.000') || nameLower.includes('60k') || nameLower.includes('36-60k'))) score += 35;

        if (modelHint && haystack.includes(modelHint.toLowerCase())) score += 60;
        return { ...d, score };
      })
      .sort((a: any, b: any) => b.score - a.score);

    const topDoc = scoredDocs.find((d: any) => d.score > 0);
    const topDocIds = scoredDocs
      .filter((d: any) => d.score > 0)
      .slice(0, 3)
      .map((d: any) => d.id);

    const targetDocIds =
      topDocIds.length > 0
        ? topDocIds
        : (docs || []).slice(0, 5).map((d: any) => d.id);

    let pages: any[] = [];
    if (topDoc) {
      // 1. Busca primeiro todas as seções do manual mais relevante identificado
      const { data: topPages } = await ctx.supabase
        .from('manual_pages')
        .select('document_id, page_number, raw_text, documents(name, manufacturer_id)')
        .eq('document_id', topDoc.id)
        .order('page_number', { ascending: true })
        .limit(10);

      pages = topPages || [];

      // 2. Se houver espaço, complementa com seções de tópicos dos outros documentos relevantes
      if (pages.length < 8 && topDocIds.length > 1) {
        const otherDocIds = topDocIds.filter((id: string) => id !== topDoc.id);
        const { data: extraPages } = await ctx.supabase
          .from('manual_pages')
          .select('document_id, page_number, raw_text, documents(name, manufacturer_id)')
          .in('document_id', otherDocIds)
          .or('raw_text.ilike.%carga%,raw_text.ilike.%gas%,raw_text.ilike.%vacuo%,raw_text.ilike.%refrigerante%')
          .limit(8 - pages.length);

        if (extraPages) {
          pages.push(...extraPages);
        }
      }
    } else {
      const { data: fallbackPages } = await ctx.supabase
        .from('manual_pages')
        .select('document_id, page_number, raw_text, documents(name, manufacturer_id)')
        .in('document_id', targetDocIds)
        .limit(10);
      pages = fallbackPages || [];
    }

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
