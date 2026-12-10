import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext, createAdminSupabase } from '@/lib/supabase/server';

export const maxDuration = 60;
export const runtime = 'nodejs';

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
];

const ALLOWED_DOC_TYPES = new Set([
  'Manual de instalação',
  'Manual de serviço',
  'Manual do usuário',
  'Catálogo técnico',
  'Diagrama elétrico',
  'Diagrama eletrônico',
  'Diagrama explodido',
  'Lista de peças',
  'Boletim técnico',
  'Procedimentos de manutenção',
  'Documentação de placas eletrônicas',
  'Esquemas frigoríficos',
  'Documentação de equipamentos comerciais',
]);

async function uploadToGeminiFilesApi(
  apiKey: string,
  bytes: Uint8Array,
  mimeType: string,
  displayName: string
): Promise<{ uri: string; name: string }> {
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${apiKey}`,
    {
      method: 'POST',
      headers: {
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': String(bytes.byteLength),
        'X-Goog-Upload-Header-Content-Type': mimeType,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    }
  );

  if (!startRes.ok) {
    throw new Error(`Falha ao iniciar upload na API Gemini (HTTP ${startRes.status}).`);
  }

  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('URL de upload não retornada pela API Gemini.');
  }

  const finishRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(bytes.byteLength),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: Buffer.from(bytes) as unknown as BodyInit,
  });

  const finishData = await finishRes.json();
  const fileObj = finishData?.file;
  if (!finishRes.ok || !fileObj?.uri || !fileObj?.name) {
    throw new Error(finishData?.error?.message || 'Falha ao finalizar envio do PDF na IA.');
  }

  // Aguarda arquivo ficar ACTIVE se estiver em processamento
  let state = fileObj.state;
  for (let i = 0; i < 8 && state === 'PROCESSING'; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const checkRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileObj.name}?key=${apiKey}`
    );
    const checkData = await checkRes.json();
    state = checkData?.state || 'ACTIVE';
  }

  return { uri: fileObj.uri, name: fileObj.name };
}

async function deleteGeminiFile(apiKey: string, fileName: string) {
  try {
    await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${apiKey}`, {
      method: 'DELETE',
    });
  } catch {
    // Limpeza silenciosa
  }
}

async function analyzeManualWithGemini(
  apiKey: string,
  filePart: any,
  promptText: string
) {
  let lastError = 'Falha na API Gemini.';

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [filePart, { text: promptText }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(48000),
        }
      );

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (response.ok && rawText) {
        return { ok: true as const, rawText, model };
      }

      lastError = data?.error?.message || `HTTP ${response.status} em ${model}`;
      if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }
    } catch (e: any) {
      lastError = e?.name === 'TimeoutError' ? `Tempo excedido em ${model}` : e?.message || lastError;
    }
  }

  return { ok: false as const, error: lastError };
}

function cleanJsonString(raw: string): string {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export async function POST(request: Request) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (ctx.role !== 'owner' && ctx.role !== 'admin') {
    return NextResponse.json(
      { error: 'Apenas administradores podem indexar documentos.' },
      { status: 403 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY não configurada na Vercel.' }, { status: 500 });
  }

  let documentId = '';
  let db = createAdminSupabase();

  try {
    const body = await request.json();
    documentId = String(body?.documentId || '').trim();
    const discardPdfAfterExtract = Boolean(body?.discardPdfAfterExtract);
    if (!documentId) {
      return NextResponse.json({ error: 'documentId é obrigatório.' }, { status: 400 });
    }

    const docCols = 'id, name, file_name, storage_path, mime_type, document_type, manufacturer_id, manufacturers(name)';
    let { data: doc, error: docErr } = await db
      .from('documents')
      .select(docCols)
      .eq('id', documentId)
      .single();

    // Fallback para o client autenticado do admin caso SUPABASE_SERVICE_ROLE_KEY falhe no ambiente
    if (docErr || !doc) {
      const userAttempt = await ctx.supabase
        .from('documents')
        .select(docCols)
        .eq('id', documentId)
        .single();
      if (!userAttempt.error && userAttempt.data) {
        doc = userAttempt.data;
        docErr = null;
        db = ctx.supabase as any;
      } else {
        // Último retry sem join de manufacturers
        const plainAttempt = await ctx.supabase
          .from('documents')
          .select('id, name, file_name, storage_path, mime_type, document_type, manufacturer_id')
          .eq('id', documentId)
          .single();
        if (!plainAttempt.error && plainAttempt.data) {
          doc = { ...plainAttempt.data, manufacturers: null } as any;
          docErr = null;
          db = ctx.supabase as any;
        }
      }
    }

    const { data: allMfgs } = await db.from('manufacturers').select('id, name, slug').eq('active', true);

    if (docErr || !doc) {
      return NextResponse.json(
        { error: `Documento não encontrado no banco (${docErr?.message || documentId}).` },
        { status: 404 }
      );
    }

    await db
      .from('documents')
      .update({ processing_status: 'processing', processing_error: null })
      .eq('id', documentId);

    // Baixa o arquivo do bucket privado
    let fileBlob: Blob | null = null;
    const { data: adminBlob, error: dlErr } = await db.storage
      .from('technical-manuals')
      .download(doc.storage_path);

    if (!dlErr && adminBlob) {
      fileBlob = adminBlob;
    } else {
      const { data: userBlob, error: userDlErr } = await ctx.supabase.storage
        .from('technical-manuals')
        .download(doc.storage_path);
      if (userDlErr || !userBlob) {
        throw new Error(`Erro ao baixar PDF do Storage: ${dlErr?.message || userDlErr?.message}`);
      }
      fileBlob = userBlob;
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const mimeType = doc.mime_type || 'application/pdf';

    if (bytes.byteLength > 48 * 1024 * 1024) {
      throw new Error('Arquivo excede o limite máximo de 48 MB para leitura pela IA.');
    }

    let filePart: any;
    let uploadedGeminiFileName: string | null = null;

    if (bytes.byteLength <= 10 * 1024 * 1024) {
      // Arquivos até 10 MB: envio direto inline (mais rápido)
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      filePart = {
        inline_data: {
          mime_type: mimeType,
          data: base64,
        },
      };
    } else {
      // Arquivos maiores (10 MB a 48 MB): Gemini Files API
      const uploaded = await uploadToGeminiFilesApi(apiKey, bytes, mimeType, doc.file_name);
      uploadedGeminiFileName = uploaded.name;
      filePart = {
        file_data: {
          mime_type: mimeType,
          file_uri: uploaded.uri,
        },
      };
    }

    const currentBrandName = (doc as any).manufacturers?.name || 'Não informada';
    const knownBrands = (allMfgs || []).map((m) => m.name).join(', ');

    const extractionPrompt = `Você é um Engenheiro Especialista em Climatização HVAC-R organizando a biblioteca técnica da W.A. Ar-Condicionado.
Analise este documento técnico (arquivo original: "${doc.file_name}", marca atual cadastrada: "${currentBrandName}") e retorne ESTRITAMENTE um JSON válido com a estrutura abaixo, em português do Brasil:

{
  "brand": "Nome exato da marca identificada no documento (escolha entre: ${knownBrands}, ou a marca real impressa no manual)",
  "equipment_name": "Tipo + Linha/Família do equipamento de forma limpa e curta (ex: Split Hi-Wall Dual Inverter Voice, Cassete 4 Vias Inverter, Multi Split R-32, Piso-Teto)",
  "models": "Lista separada por vírgula dos códigos exatos de modelos encontrados no manual (ex: S4-Q09WA51A, S4-Q12JA31A). Se não houver, vazio.",
  "power_capacity": "Potência / Capacidade encontrada de forma padronizada (ex: 9.000 BTUs, 9.000 a 24.000 BTUs, 18.000 a 60.000 BTUs, 5 TR). Se o documento for genérico sem capacidade, use 'Multicapacidade'.",
  "document_type": "Escolha EXATAMENTE uma destas opções: Manual de instalação | Manual de serviço | Manual do usuário | Catálogo técnico | Diagrama elétrico | Diagrama eletrônico | Diagrama explodido | Lista de peças | Boletim técnico | Procedimentos de manutenção | Documentação de placas eletrônicas | Esquemas frigoríficos | Documentação de equipamentos comerciais",
  "refrigerant": "Fluido refrigerante citado (ex: R-32, R-410A, R-22 ou Não informado)",
  "summary": "Resumo técnico objetivo em 1 a 2 frases do que existe neste documento.",
  "sections": [
    {
      "page_number": 1,
      "section_title": "Nome claro da seção (ex: Especificações Técnicas e Carga de Gás, Códigos de Erro, Tabela de Sensores NTC, Diagrama Elétrico / Interligação, Procedimento de Instalação e Vácuo)",
      "content": "Extraia TODOS os dados técnicos críticos desta parte do documento de forma fiel: códigos de modelos, carga de gás exata em gramas (g) e complemento (g/m), comprimento máximo/desnível de tubulação, bitolas, tensão/corrente/disjuntor, códigos de erro completos com causa/teste, valores de sensores NTC e alertas. Nunca invente números que não estejam no documento."
    }
  ]
}

REGRAS:
- Gere entre 2 e 10 itens em "sections" cobrindo todas as tabelas e informações críticas do manual, preservando o número real da página em "page_number" (inteiro >= 1).
- Nunca invente modelo, marca ou carga de gás que não apareça no documento.`;

    const aiRes = await analyzeManualWithGemini(apiKey, filePart, extractionPrompt);

    if (uploadedGeminiFileName) {
      await deleteGeminiFile(apiKey, uploadedGeminiFileName);
    }

    if (!aiRes.ok) {
      throw new Error(aiRes.error);
    }

    let parsed: any;
    try {
      parsed = JSON.parse(cleanJsonString(aiRes.rawText));
    } catch {
      throw new Error('A IA retornou formato inválido ao extrair o manual. Tente reprocessar.');
    }

    // Identifica fabricante no banco pela marca detectada no PDF
    const detectedBrand = String(parsed.brand || currentBrandName || '').trim();
    const matchedMfg = (allMfgs || []).find(
      (m) =>
        m.name.toLowerCase() === detectedBrand.toLowerCase() ||
        m.slug.toLowerCase() === detectedBrand.toLowerCase() ||
        detectedBrand.toLowerCase().includes(m.name.toLowerCase())
    );

    const finalBrandLabel = (matchedMfg?.name || detectedBrand || currentBrandName).toUpperCase();
    const finalManufacturerId = matchedMfg?.id || doc.manufacturer_id;

    const finalDocType = ALLOWED_DOC_TYPES.has(parsed.document_type)
      ? parsed.document_type
      : doc.document_type || 'Manual de serviço';

    const equipmentPart = String(parsed.equipment_name || '').trim() || doc.name;
    const powerPart = String(parsed.power_capacity || '').trim() || 'Multicapacidade';
    const modelsText = String(parsed.models || '').trim();
    const refrigerant = String(parsed.refrigerant || '').trim();
    const summary = String(parsed.summary || '').trim();

    // TAXONOMIA PADRONIZADA: MARCA | Equipamento/Linha | Potência | Tipo
    const taxonomyName = [finalBrandLabel, equipmentPart, powerPart, finalDocType]
      .filter(Boolean)
      .join(' | ');

    const sectionsRaw = Array.isArray(parsed.sections) ? parsed.sections : [];
    const usedPages = new Set<number>();
    const pagesToInsert: any[] = [];

    for (let i = 0; i < sectionsRaw.length; i++) {
      const sec = sectionsRaw[i];
      const text = String(sec?.content || '').trim();
      if (!text) continue;

      let pageNum = Number.parseInt(String(sec?.page_number || i + 1), 10);
      if (!Number.isFinite(pageNum) || pageNum < 1) pageNum = i + 1;
      while (usedPages.has(pageNum)) {
        pageNum++;
      }
      usedPages.add(pageNum);

      const headerInfo = `Equipamento: ${taxonomyName}${modelsText ? ` | Modelos: ${modelsText}` : ''}${refrigerant ? ` | Fluido: ${refrigerant}` : ''}`;

      pagesToInsert.push({
        document_id: documentId,
        page_number: pageNum,
        section_title: String(sec?.section_title || `Seção ${pageNum}`).slice(0, 180),
        raw_text: `${headerInfo}\n${text}`,
        has_diagram_or_image: /diagrama|esquema|placa|elétric|eletric/i.test(
          `${sec?.section_title || ''} ${text}`
        ),
        ocr_applied: true,
      });
    }

    if (pagesToInsert.length === 0) {
      pagesToInsert.push({
        document_id: documentId,
        page_number: 1,
        section_title: 'Resumo Geral',
        raw_text: `${taxonomyName}\nModelos: ${modelsText || 'Não listado'}\nFluido: ${refrigerant || 'Não informado'}\n${summary}`,
        has_diagram_or_image: false,
        ocr_applied: true,
      });
    }

    // Substitui páginas antigas deste documento (permite reprocessar sem duplicar)
    await db.from('manual_pages').delete().eq('document_id', documentId);

    const { error: pagesErr } = await db.from('manual_pages').insert(pagesToInsert);
    if (pagesErr) {
      throw new Error(`Erro ao gravar manual_pages: ${pagesErr.message}`);
    }

    const updatePayload: Record<string, any> = {
      name: taxonomyName,
      manufacturer_id: finalManufacturerId,
      document_type: finalDocType,
      related_models_text: modelsText || null,
      description: summary
        ? `${summary}${refrigerant && refrigerant !== 'Não informado' ? ` (Fluido: ${refrigerant})` : ''}`
        : null,
      total_pages: pagesToInsert.length,
      processing_status: 'completed',
      processing_error: null,
    };

    let pdfRemovedFromStorage = false;
    if (discardPdfAfterExtract && doc.storage_path) {
      const { error: rmErr } = await db.storage.from('technical-manuals').remove([doc.storage_path]);
      if (!rmErr) {
        pdfRemovedFromStorage = true;
        updatePayload.allow_download = false;
        updatePayload.storage_path = '';
      }
    }

    const { error: updateErr } = await db
      .from('documents')
      .update(updatePayload)
      .eq('id', documentId);

    if (updateErr) {
      throw new Error(`Erro ao renomear documento: ${updateErr.message}`);
    }

    return NextResponse.json({
      ok: true,
      documentId,
      previousName: doc.name,
      newName: taxonomyName,
      brand: finalBrandLabel,
      powerCapacity: powerPart,
      sectionsSaved: pagesToInsert.length,
      modelUsed: aiRes.model,
      pdfRemovedFromStorage,
    });
  } catch (error: any) {
    if (documentId) {
      await db
        .from('documents')
        .update({
          processing_status: 'error',
          processing_error: String(error?.message || 'Erro no processamento').slice(0, 500),
        })
        .eq('id', documentId);
    }

    return NextResponse.json(
      { error: error?.message || 'Falha ao processar e renomear documento.' },
      { status: 500 }
    );
  }
}
