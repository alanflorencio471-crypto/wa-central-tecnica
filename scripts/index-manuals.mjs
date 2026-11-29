import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

// Carrega .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || !GEMINI_API_KEY) {
  console.error('❌ Erro: Variáveis NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou GEMINI_API_KEY ausentes no .env.local.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Parse argumentos CLI
const args = process.argv.slice(2);
const isAll = args.includes('--all');
let limit = null;
const limitArg = args.find((a) => a.startsWith('--limit='));
if (limitArg) {
  limit = parseInt(limitArg.split('=')[1], 10);
}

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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function uploadToGeminiFilesApi(apiKey, bytes, mimeType, displayName) {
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
    throw new Error(`Falha no start do upload Gemini Files API (HTTP ${startRes.status})`);
  }

  const uploadUrl = startRes.headers.get('x-goog-upload-url');
  if (!uploadUrl) {
    throw new Error('URL de upload não retornada pelo Gemini.');
  }

  const finishRes = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Content-Length': String(bytes.byteLength),
      'X-Goog-Upload-Offset': '0',
      'X-Goog-Upload-Command': 'upload, finalize',
    },
    body: Buffer.from(bytes),
  });

  const finishData = await finishRes.json();
  const fileObj = finishData?.file;
  if (!finishRes.ok || !fileObj?.uri || !fileObj?.name) {
    throw new Error(finishData?.error?.message || 'Falha ao finalizar envio na API Gemini.');
  }

  let state = fileObj.state;
  for (let i = 0; i < 10 && state === 'PROCESSING'; i++) {
    await sleep(2000);
    const checkRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileObj.name}?key=${apiKey}`
    );
    const checkData = await checkRes.json();
    state = checkData?.state || 'ACTIVE';
  }

  return { uri: fileObj.uri, name: fileObj.name };
}

async function deleteGeminiFile(apiKey, fileName) {
  try {
    await fetch(`https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${apiKey}`, {
      method: 'DELETE',
    });
  } catch {}
}

const exhaustedModels = new Set();

async function analyzeWithGemini(apiKey, filePart, promptText) {
  let lastError = 'Falha na API Gemini.';

  for (const model of GEMINI_MODELS) {
    if (exhaustedModels.has(model)) {
      continue;
    }
    try {
      console.log(`Tentando modelo: ${model}...`);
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
          signal: AbortSignal.timeout(120000), // 120 segundos para PDFs pesados
        }
      );

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (response.ok && rawText) {
        return { ok: true, rawText, model };
      }

      console.warn(`[${model}] Falha: HTTP ${response.status} - ${data?.error?.message || 'Erro desconhecido'}`);
      lastError = data?.error?.message || `HTTP ${response.status} no modelo ${model}`;
      if (response.status === 429 && data?.error?.message?.includes('Quota exceeded')) {
        exhaustedModels.add(model);
      }
      if (![404, 429, 500, 502, 503, 504].includes(response.status)) {
        break;
      }
    } catch (e) {
      console.warn(`[${model}] Exceção: ${e?.name === 'TimeoutError' ? 'Timeout (120s)' : e?.message}`);
      lastError = e?.name === 'TimeoutError' ? `Timeout em ${model}` : e?.message || lastError;
    }
  }

  return { ok: false, error: lastError };
}

function cleanJsonString(raw) {
  return raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

async function main() {
  console.log('====================================================');
  console.log('   W.A. CENTRAL TÉCNICA — INDEXAÇÃO DE MANUAIS HVAC  ');
  console.log('====================================================');
  console.log(`Modo: ${isAll ? 'Reprocessar tudo (--all)' : 'Apenas pendentes'}`);
  if (limit) console.log(`Limite aplicado: ${limit} documentos`);

  // 1. Carrega fabricantes
  const { data: allMfgs, error: mfgErr } = await supabase
    .from('manufacturers')
    .select('id, name, slug')
    .eq('active', true);

  if (mfgErr) {
    console.error('❌ Erro ao buscar fabricantes no banco:', mfgErr.message);
    if (mfgErr.message.includes('permission denied')) {
      console.error('\n⚠️ ATENÇÃO: O banco de dados Supabase bloqueou o role service_role por falta de GRANTs.');
      console.error('Execute no SQL Editor do Supabase:');
      console.error('GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role, postgres, authenticated;');
      console.error('GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role, postgres, authenticated;\n');
    }
    process.exit(1);
  }

  // 2. Busca páginas já indexadas para evitar retrabalho
  let indexedDocIds = new Set();
  if (!isAll) {
    const { data: pages, error: pErr } = await supabase
      .from('manual_pages')
      .select('document_id');
    if (!pErr && pages) {
      indexedDocIds = new Set(pages.map((p) => p.document_id));
    }
  }

  // 3. Busca documentos
  let docQuery = supabase
    .from('documents')
    .select('id, name, file_name, storage_path, mime_type, document_type, manufacturer_id, manufacturers(name)')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  const { data: docs, error: docErr } = await docQuery;
  if (docErr) {
    console.error('❌ Erro ao buscar documentos:', docErr.message);
    process.exit(1);
  }

  let queue = (docs || []).filter((d) => (isAll ? true : !indexedDocIds.has(d.id)));

  if (limit && limit > 0) {
    queue = queue.slice(0, limit);
  }

  console.log(`\nDocumentos no banco: ${docs?.length || 0}`);
  console.log(`Documentos a processar nesta execução: ${queue.length}\n`);

  if (queue.length === 0) {
    console.log('✅ Nenhum documento pendente de indexação!');
    return;
  }

  let processedCount = 0;
  let successCount = 0;
  let errorCount = 0;

  for (const doc of queue) {
    processedCount++;
    console.log(`----------------------------------------------------`);
    console.log(`[${processedCount}/${queue.length}] Processando: "${doc.name}"`);
    console.log(`ID: ${doc.id} | Arquivo: ${doc.file_name}`);

    let uploadedGeminiFileName = null;

    try {
      // Baixa o PDF do Supabase Storage
      const { data: fileBlob, error: dlErr } = await supabase.storage
        .from('technical-manuals')
        .download(doc.storage_path);

      if (dlErr || !fileBlob) {
        throw new Error(`Falha no download do storage (${doc.storage_path}): ${dlErr?.message || 'Arquivo vazio'}`);
      }

      const arrayBuf = await fileBlob.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      const mimeType = doc.mime_type || 'application/pdf';

      console.log(`Tamanho do arquivo: ${(bytes.byteLength / (1024 * 1024)).toFixed(2)} MB`);

      let filePart;
      const TEN_MB = 10 * 1024 * 1024;
      if (bytes.byteLength <= TEN_MB) {
        const base64 = Buffer.from(bytes).toString('base64');
        filePart = {
          inline_data: {
            mime_type: mimeType,
            data: base64,
          },
        };
      } else {
        console.log(`Arquivo > 10 MB, usando Gemini Files API...`);
        const uploaded = await uploadToGeminiFilesApi(GEMINI_API_KEY, bytes, mimeType, doc.file_name);
        uploadedGeminiFileName = uploaded.name;
        filePart = {
          file_data: {
            mime_type: mimeType,
            file_uri: uploaded.uri,
          },
        };
      }

      const currentBrandName = doc.manufacturers?.name || 'Não informada';
      const knownBrands = (allMfgs || []).map((m) => m.name).join(', ');

      const prompt = `Você é um Engenheiro Especialista em Climatização HVAC-R organizando a biblioteca técnica da W.A. Ar-Condicionado.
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

      console.log('Enviando para análise no Gemini...');
      const aiRes = await analyzeWithGemini(GEMINI_API_KEY, filePart, prompt);

      if (uploadedGeminiFileName) {
        await deleteGeminiFile(GEMINI_API_KEY, uploadedGeminiFileName);
      }

      if (!aiRes.ok) {
        throw new Error(`Falha no Gemini: ${aiRes.error}`);
      }

      const parsed = JSON.parse(cleanJsonString(aiRes.rawText));

      // Casa fabricante
      const detectedBrand = String(parsed.brand || currentBrandName || '').trim();
      const matchedMfg = (allMfgs || []).find(
        (m) =>
          m.name.toLowerCase() === detectedBrand.toLowerCase() ||
          m.slug?.toLowerCase() === detectedBrand.toLowerCase() ||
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

      // Taxonomia obrigatória: MARCA | Equipamento / Linha / Modelo | Potência | Tipo de Documento
      const taxonomyName = [finalBrandLabel, equipmentPart, powerPart, finalDocType]
        .filter(Boolean)
        .join(' | ');

      const sectionsRaw = Array.isArray(parsed.sections) ? parsed.sections : [];
      const pagesToInsert = [];
      const usedPages = new Set();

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
          document_id: doc.id,
          page_number: pageNum,
          section_title: String(sec?.section_title || `Seção ${pageNum}`).slice(0, 180),
          raw_text: `${headerInfo}\n${text}`,
          has_diagram_or_image: /diagrama|esquema|placa|elétric|eletric/i.test(`${sec?.section_title || ''} ${text}`),
          ocr_applied: true,
        });
      }

      if (pagesToInsert.length === 0) {
        pagesToInsert.push({
          document_id: doc.id,
          page_number: 1,
          section_title: 'Resumo Geral',
          raw_text: `${taxonomyName}\nModelos: ${modelsText || 'Não listado'}\nFluido: ${refrigerant || 'Não informado'}\n${summary}`,
          has_diagram_or_image: false,
          ocr_applied: true,
        });
      }

      // Deleta páginas antigas deste documento
      await supabase.from('manual_pages').delete().eq('document_id', doc.id);

      // Insere novas páginas
      const { error: pageInsErr } = await supabase.from('manual_pages').insert(pagesToInsert);
      if (pageInsErr) {
        throw new Error(`Erro ao salvar páginas no banco: ${pageInsErr.message}`);
      }

      // Atualiza o documento com a taxonomia padronizada
      const { error: updateErr } = await supabase
        .from('documents')
        .update({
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
        })
        .eq('id', doc.id);

      if (updateErr) {
        throw new Error(`Erro ao atualizar dados do documento: ${updateErr.message}`);
      }

      console.log(`\n✨ SUCESSO:`);
      console.log(`   [Antes]:  ${doc.name}`);
      console.log(`   [Depois]: ${taxonomyName}`);
      console.log(`   Páginas geradas: ${pagesToInsert.length} seções técnicas.`);
      console.log(`   Modelo de IA utilizado: ${aiRes.model}\n`);

      successCount++;
    } catch (err) {
      errorCount++;
      console.error(`❌ FALHA no documento ${doc.id}:`, err.message);

      // Registra erro no banco
      await supabase
        .from('documents')
        .update({
          processing_status: 'failed',
          processing_error: err.message.slice(0, 500),
        })
        .eq('id', doc.id);

      if (uploadedGeminiFileName) {
        await deleteGeminiFile(GEMINI_API_KEY, uploadedGeminiFileName);
      }
    }

    // Pequena pausa entre documentos para evitar rate-limit
    await sleep(2500);
  }

  // Estatísticas finais
  const { count: totalPagesCount } = await supabase
    .from('manual_pages')
    .select('*', { count: 'exact', head: true });

  console.log('====================================================');
  console.log('                 RESUMO DA EXECUÇÃO                 ');
  console.log('====================================================');
  console.log(`Processados: ${processedCount}`);
  console.log(`Sucesso:     ${successCount}`);
  console.log(`Falhas:      ${errorCount}`);
  console.log(`Total de páginas indexadas agora no banco: ${totalPagesCount || 0}`);
  console.log('====================================================\n');
}

main().catch((err) => {
  console.error('Erro fatal no script:', err);
  process.exit(1);
});
