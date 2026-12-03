import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { checkTenantAiQuota, recordTenantAiUsage } from '@/lib/ai-quota';

export const maxDuration = 60;

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
];

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function cleanJsonString(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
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
      feature: 'scanner',
    }).catch(() => {});

    const { imageBase64, mimeType } = await request.json();
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'Envie uma foto válida da etiqueta.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY não configurada no servidor.' },
        { status: 500 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `Analise esta fotografia de etiqueta técnica ou etiqueta de eficiência energética (ENCE / Inmetro / placa do fabricante) de equipamento de ar-condicionado HVAC (evaporadora, condensadora ou conjunto).

Você DEVE retornar ESTRITAMENTE um objeto JSON válido (sem comentários) com as seguintes chaves:
{
  "brand": "Nome da marca ou fabricante identificado (ex: LG, Samsung, Midea, VIX, Gree, Daikin, Carrier, Elgin, Philco, etc.)",
  "model_code": "Código do modelo principal ou conjunto (ex: S4-Q09WA51A, AR12CVFAMWKNAZ, RR58VX2A, etc.)",
  "indoor_model": "Código do modelo da unidade interna (evaporadora) se visível, senão vazio",
  "outdoor_model": "Código do modelo da unidade externa (condensadora) se visível, senão vazio",
  "equipment_type": "Tipo do equipamento (ex: Split Hi-Wall Inverter, Cassete, Piso-Teto, Multi Split, Portátil, Frigobar)",
  "capacity_btu": "Capacidade térmica padronizada (ex: 9.000 BTUs, 12.000 BTUs, 18.000 BTUs, 24.000 BTUs, etc.)",
  "technology": "Inverter ou Convencional (On-Off)",
  "refrigerant": "Fluido refrigerante identificado (ex: R-32, R-410A, R-22)",
  "gas_charge_grams": "Carga de refrigerante de fábrica (ex: 550g, 850g, 1150g) ou vazio se ilegível",
  "voltage": "Tensão e frequência (ex: 220V Monofásico 60Hz, 127V)",
  "current_amperes": "Corrente nominal de operação (ex: 4.2 A) ou vazio",
  "energy_efficiency_class": "Classificação energética (ex: Classe A, Selo Procel) ou vazio",
  "analysis_text": "Resumo técnico objetivo em texto corrido (markdown com tópicos) contendo: 1. Fabricante e Modelo identificado, 2. Capacidade e Fluido, 3. Tensão e Corrente, 4. Recomendações práticas e bitolas para o técnico em campo."
}

REGRAS:
- Nunca invente códigos de modelo. Se estiver parcialmente ilegível, extraia a melhor sequência visível.
- Se a etiqueta for de eficiência energética ENCE Inmetro, extraia o modelo do conjunto ou evaporadora indicado na tabela.`;

    const parts = [
      { text: prompt },
      {
        inline_data: {
          mime_type: mimeType || 'image/jpeg',
          data: cleanBase64,
        },
      },
    ];

    let lastError = 'Erro ao analisar etiqueta.';
    let aiResponseText: string | null = null;
    let modelUsed: string = '';

    for (const model of GEMINI_MODELS) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(30000),
          }
        );

        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (response.ok && text) {
          aiResponseText = text;
          modelUsed = model;
          break;
        }

        lastError = data?.error?.message || `HTTP ${response.status} em ${model}`;
      } catch (e: any) {
        lastError = e?.message || `Falha em ${model}`;
      }
    }

    if (!aiResponseText) {
      return NextResponse.json(
        { error: `Não foi possível ler a etiqueta agora (${lastError}). Tente novamente com foto mais nítida.` },
        { status: 503 }
      );
    }

    // 1. Faz o parse estruturado do JSON retornado pela IA
    let parsed: any = {};
    try {
      parsed = JSON.parse(cleanJsonString(aiResponseText));
    } catch {
      parsed = {
        brand: '',
        model_code: '',
        analysis_text: aiResponseText,
      };
    }

    const detectedBrand = (parsed.brand || '').trim();
    const detectedModel = (parsed.model_code || parsed.indoor_model || parsed.outdoor_model || '').trim();
    const supabase = ctx.supabase;

    // 2. Localiza o fabricante no Supabase
    let matchedMfg: any = null;
    if (detectedBrand) {
      const { data: mfgs } = await supabase
        .from('manufacturers')
        .select('id, name, slug')
        .eq('active', true);

      matchedMfg = (mfgs || []).find(
        (m) =>
          m.name.toLowerCase() === detectedBrand.toLowerCase() ||
          m.slug.toLowerCase() === detectedBrand.toLowerCase() ||
          detectedBrand.toLowerCase().includes(m.name.toLowerCase()) ||
          m.name.toLowerCase().includes(detectedBrand.toLowerCase())
      );
    }

    // 3. Localiza o melhor manual em documents correspondente ao equipamento
    let matchedDoc: any = null;
    if (detectedModel || matchedMfg) {
      let docQuery = supabase
        .from('documents')
        .select('id, name, document_type, storage_path, allow_download, description, related_models_text, manufacturers(name, slug)')
        .eq('is_active', true);

      if (matchedMfg) {
        docQuery = docQuery.eq('manufacturer_id', matchedMfg.id);
      }

      const { data: candidateDocs } = await docQuery.limit(30);

      const normModel = normalize(detectedModel);
      let highestScore = -1;

      for (const d of candidateDocs || []) {
        let score = 0;
        const dNameNorm = normalize(d.name);
        const dRelatedNorm = normalize(d.related_models_text || '');
        const dDescNorm = normalize(d.description || '');

        if (normModel && dRelatedNorm.includes(normModel)) score += 60;
        if (normModel && dNameNorm.includes(normModel)) score += 40;
        if (normModel && dDescNorm.includes(normModel)) score += 20;

        // Bônus de capacidade (ex: 9000, 12000)
        const capMatch = detectedModel.match(/(09|12|18|24|30|36|48|60)/);
        if (capMatch && (dNameNorm.includes(capMatch[0]) || dDescNorm.includes(capMatch[0]))) {
          score += 15;
        }

        // Bônus/Penalidade de tecnologia Inverter vs ON-OFF (Convencional)
        const isOnOff = /on-?off|convencional|fixo/i.test(`${parsed.technology || ''} ${detectedModel}`);
        if (isOnOff) {
          if (dNameNorm.includes('onoff') || dNameNorm.includes('convencional') || dNameNorm.includes('frio')) {
            score += 55;
          }
          if (dNameNorm.includes('inverter')) {
            score -= 45;
          }
        } else if (parsed.technology === 'Inverter') {
          if (dNameNorm.includes('inverter')) {
            score += 25;
          }
          if (dNameNorm.includes('onoff') || dNameNorm.includes('convencional')) {
            score -= 30;
          }
        }

        // Bônus do tipo do equipamento
        if (parsed.equipment_type && dNameNorm.includes(normalize(parsed.equipment_type))) {
          score += 25;
        }

        // Penalidade para descompasso entre Hi-Wall e Teto/Cassete
        const isHiWall = /hi-?wall|parede|s4|s3|windfree/i.test(`${detectedModel} ${parsed.equipment_type || ''}`);
        if (isHiWall && (dNameNorm.includes('teto') || dNameNorm.includes('cassete'))) {
          score -= 25;
        }

        if (score > highestScore) {
          highestScore = score;
          matchedDoc = d;
        }
      }

      if (!matchedDoc && candidateDocs && candidateDocs.length > 0) {
        matchedDoc = candidateDocs[0];
      }

      // Aprendizado dinâmico: registra o modelo escaneado e vincula ao manual
      if (detectedModel && matchedMfg) {
        try {
          const { data: existingModel } = await supabase
            .from('equipment_models')
            .select('id')
            .eq('manufacturer_id', matchedMfg.id)
            .ilike('model_code', `%${detectedModel}%`)
            .limit(1);

          if (!existingModel || existingModel.length === 0) {
            const { data: splitType } = await supabase
              .from('equipment_types')
              .select('id')
              .eq('slug', 'split-hi-wall')
              .maybeSingle();

            await supabase.from('equipment_models').insert({
              manufacturer_id: matchedMfg.id,
              equipment_type_id: splitType?.id || '76936ff1-f4cf-4ddd-85e3-641a27aebf45',
              line_name: matchedDoc?.name?.split('|')?.[1]?.trim() || parsed.equipment_type || 'Split Hi-Wall',
              model_code: detectedModel,
              indoor_unit_code: parsed.indoor_model || null,
              outdoor_unit_code: parsed.outdoor_model || null,
              capacity_btu: parseInt(parsed.capacity_btu?.replace(/[^0-9]/g, '') || '9000', 10),
              technology: parsed.technology === 'Inverter' ? 'Inverter' : 'Outro',
              refrigerant_type: parsed.refrigerant || 'R-410A',
              voltage: parsed.voltage || '220V',
              category: 'Residencial',
              source_reference: `Etiqueta Digitalizada: ${matchedMfg.name} ${detectedModel}`,
              active: true,
            });
          }

          if (matchedDoc && (!matchedDoc.related_models_text || !matchedDoc.related_models_text.includes(detectedModel))) {
            const newRelated = matchedDoc.related_models_text
              ? `${matchedDoc.related_models_text}, ${detectedModel}`
              : detectedModel;
            await supabase.from('documents').update({ related_models_text: newRelated }).eq('id', matchedDoc.id);
          }
        } catch (saveErr) {
          console.warn('Erro não-bloqueante ao registrar modelo escaneado:', saveErr);
        }
      }
    }

    // 4. Busca páginas técnicas essenciais (códigos de erro, carga de gás, sensores)
    let keyPages: any[] = [];
    if (matchedDoc) {
      const { data: pages } = await supabase
        .from('manual_pages')
        .select('page_number, section_title')
        .eq('document_id', matchedDoc.id)
        .order('page_number');
      keyPages = pages || [];
    }

    // 5. Constrói o objeto consolidado do Equipamento Carregado
    const brandName = matchedMfg?.name || detectedBrand || 'Equipamento Reconhecido';
    const brandSlug = matchedMfg?.slug || '';

    const equipment = {
      brand: brandName,
      brand_slug: brandSlug,
      model_code: detectedModel || 'Modelo Detectado',
      indoor_model: parsed.indoor_model || null,
      outdoor_model: parsed.outdoor_model || null,
      equipment_type: parsed.equipment_type || matchedDoc?.name?.split('|')?.[1]?.trim() || 'Split Hi-Wall',
      capacity_btu: parsed.capacity_btu || matchedDoc?.name?.split('|')?.[2]?.trim() || 'Multicapacidade',
      technology: parsed.technology || (matchedDoc?.name?.toLowerCase().includes('inverter') ? 'Inverter' : 'Convencional'),
      refrigerant: parsed.refrigerant || 'R-410A / R-32',
      gas_charge: parsed.gas_charge_grams || null,
      voltage: parsed.voltage || '220V Monofásico 60Hz',
      current: parsed.current_amperes || null,
      efficiency: parsed.energy_efficiency_class || null,
      matched_document: matchedDoc
        ? {
            id: matchedDoc.id,
            name: matchedDoc.name,
            document_type: matchedDoc.document_type,
            storage_path: matchedDoc.storage_path,
          }
        : null,
      key_pages: keyPages.slice(0, 5),
    };

    return NextResponse.json({
      equipment,
      analysis: parsed.analysis_text || aiResponseText,
      modelUsed,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar foto da etiqueta.' },
      { status: 500 }
    );
  }
}
