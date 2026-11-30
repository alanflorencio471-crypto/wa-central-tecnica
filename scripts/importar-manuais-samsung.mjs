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

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Erro: NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY ausentes.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Extrai capacidade em BTUs a partir do código do modelo
function parseCapacityFromModel(modelCode) {
  const m = modelCode.toUpperCase();
  if (m.includes('09') || m.includes('9000')) return 9000;
  if (m.includes('10')) return 10000;
  if (m.includes('12')) return 12000;
  if (m.includes('18')) return 18000;
  if (m.includes('24')) return 24000;
  if (m.includes('036') || m.includes('36')) return 36000;
  if (m.includes('048') || m.includes('48')) return 48000;
  if (m.includes('060') || m.includes('60')) return 60000;
  return null;
}

// Extrai ciclo (Quente/Frio ou Só Frio)
function parseCycleFromModel(modelCode) {
  const m = modelCode.toUpperCase();
  // Códigos Samsung: 'C' frequentemente indica Ciclo Reverso (Quente/Frio), 'V' / 'S' Frio
  if (m.includes('HP') || m.includes('HEAT') || m.includes('QF')) return 'Quente/Frio';
  return 'Frio';
}

// Estima o refrigerante pelo modelo/manual
function parseRefrigerant(fileName, modelCode) {
  const text = (fileName + ' ' + modelCode).toUpperCase();
  if (text.includes('R32') || text.includes('R-32')) return 'R-32';
  return 'R-410A';
}

// Gera um título legível para o manual
function formatDocumentTitle(fileName, sampleModel) {
  let cleanName = fileName.replace(/\.pdf$/i, '').replace(/_+/g, ' ');
  // Remove prefixos comuns de códigos internos Samsung
  cleanName = cleanName.replace(/^[A-Z0-9]+-[A-Z0-9]+-[A-Z0-9]+\s*/i, '');
  return `Samsung | ${sampleModel} | ${cleanName.slice(0, 70)}`;
}

async function main() {
  console.log('='.repeat(70));
  console.log('🚀 IMPORTAÇÃO DE MANUAIS SAMSUNG PARA A PLATAFORMA (SUPABASE)');
  console.log('='.repeat(70));

  // 1. Identificar fabricante Samsung
  let { data: mfg, error: mfgErr } = await supabase
    .from('manufacturers')
    .select('*')
    .ilike('name', 'Samsung')
    .single();

  if (mfgErr || !mfg) {
    console.error('❌ Fabricante Samsung não localizado no banco de dados:', mfgErr);
    process.exit(1);
  }
  console.log(`✅ Fabricante identificado: ${mfg.name} (ID: ${mfg.id})`);

  // 2. Buscar tipos de equipamentos disponíveis
  const { data: eqTypes } = await supabase.from('equipment_types').select('id, name, slug');
  const splitTypeId = eqTypes?.find(t => t.slug === 'split-inverter')?.id || eqTypes?.[0]?.id;
  const casseteTypeId = eqTypes?.find(t => t.slug?.includes('cassete'))?.id || splitTypeId;

  // 3. Mapear pastas e agrupar arquivos únicos
  const baseDir = path.resolve(process.cwd(), 'downloads-temp', 'pdfs');
  if (!fs.existsSync(baseDir)) {
    console.error(`❌ Diretório ${baseDir} não encontrado.`);
    process.exit(1);
  }

  const modelDirs = fs.readdirSync(baseDir).filter(f => {
    return fs.statSync(path.join(baseDir, f)).isDirectory();
  });

  console.log(`📁 Pastas de modelos encontradas no disco: ${modelDirs.length}`);

  const fileMap = new Map(); // fileName -> { filePath, size, models: Set }

  for (const modelFolder of modelDirs) {
    // Restaura barra original no código se houver (ex: AC036DN4DKG_AZ -> AC036DN4DKG/AZ)
    const originalModelCode = modelFolder.includes('_AZ') ? modelFolder.replace('_AZ', '/AZ') : modelFolder;
    const currentModelDir = path.join(baseDir, modelFolder);
    const pdfFiles = fs.readdirSync(currentModelDir).filter(f => f.toLowerCase().endsWith('.pdf'));

    for (const pdf of pdfFiles) {
      const fullPath = path.join(currentModelDir, pdf);
      if (!fileMap.has(pdf)) {
        fileMap.set(pdf, {
          fileName: pdf,
          filePath: fullPath,
          size: fs.statSync(fullPath).size,
          models: new Set()
        });
      }
      fileMap.get(pdf).models.add(originalModelCode);
    }
  }

  console.log(`📚 Total de manuais únicos para upload e registro: ${fileMap.size}\n`);

  let uploadedCount = 0;
  let skippedCount = 0;
  const createdDocIds = [];

  // 4. Upload de cada manual único para o Storage e criação de registro em documents
  let index = 0;
  for (const [fileName, item] of fileMap.entries()) {
    index++;
    const modelsList = Array.from(item.models);
    const sampleModel = modelsList[0];
    const relatedModelsText = modelsList.join(', ');
    const mb = (item.size / (1024 * 1024)).toFixed(2);

    console.log(`----------------------------------------------------------------------`);
    console.log(`[${index}/${fileMap.size}] Arquivo: ${fileName} (${mb} MB)`);
    console.log(`   Modelos atendidos (${modelsList.length}): ${modelsList.slice(0, 6).join(', ')}${modelsList.length > 6 ? '...' : ''}`);

    // Checar se já existe no banco
    const { data: existingDoc } = await supabase
      .from('documents')
      .select('id, name, storage_path')
      .eq('file_name', fileName)
      .eq('manufacturer_id', mfg.id)
      .limit(1);

    let docId = null;

    if (existingDoc && existingDoc.length > 0) {
      console.log(`   ℹ️ Documento já existe no banco (ID: ${existingDoc[0].id}). Atualizando modelos relacionados...`);
      docId = existingDoc[0].id;
      // Atualiza related_models_text com os modelos recém descobertos
      await supabase
        .from('documents')
        .update({ related_models_text: relatedModelsText })
        .eq('id', docId);
      skippedCount++;
    } else {
      // Upload para o Storage
      const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${mfg.id}/${sanitized}`;

      console.log(`   📤 Enviando para Supabase Storage: technical-manuals/${storagePath}...`);
      const fileBuffer = fs.readFileSync(item.filePath);

      const { error: uploadErr } = await supabase.storage
        .from('technical-manuals')
        .upload(storagePath, fileBuffer, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadErr) {
        console.error(`   ❌ Falha no upload:`, uploadErr.message);
        continue;
      }

      // Tipo de documento estimado
      let docType = 'Manual do usuário';
      if (/IB|Instal|manual de instala/i.test(fileName)) {
        docType = 'Manual de instalação';
      }

      const docTitle = formatDocumentTitle(fileName, sampleModel);

      // Inserção na tabela documents
      const { data: insertedDoc, error: insertErr } = await supabase
        .from('documents')
        .insert([
          {
            manufacturer_id: mfg.id,
            name: docTitle,
            document_type: docType,
            file_name: fileName,
            storage_path: storagePath,
            file_size_bytes: item.size,
            mime_type: 'application/pdf',
            processing_status: 'pending',
            is_active: true,
            allow_download: true,
            category: 'Climatização',
            origin_source: 'Fabricante Oficial',
            related_models_text: relatedModelsText
          }
        ])
        .select()
        .single();

      if (insertErr) {
        console.error(`   ❌ Erro ao registrar em documents:`, insertErr.message);
        continue;
      }

      console.log(`   ✅ Documento registrado com sucesso! (ID: ${insertedDoc.id})`);
      docId = insertedDoc.id;
      uploadedCount++;
    }

    if (docId) {
      createdDocIds.push(docId);
    }
  }

  // 5. Popular tabela equipment_models para todos os modelos Samsung atendidos
  console.log(`\n======================================================================`);
  console.log(`⚙️ SINCRONIZANDO MODELOS DE EQUIPAMENTOS (equipment_models)...`);
  console.log(`======================================================================`);

  const { data: existingModels } = await supabase
    .from('equipment_models')
    .select('model_code')
    .eq('manufacturer_id', mfg.id);

  const existingCodesSet = new Set((existingModels || []).map(m => m.model_code.toUpperCase().replace(/[^A-Z0-9]/g, '')));

  const modelsToInsert = [];
  const processedCodes = new Set();

  for (const item of fileMap.values()) {
    for (const modelCode of item.models) {
      const normalized = modelCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (processedCodes.has(normalized) || existingCodesSet.has(normalized)) {
        continue;
      }
      processedCodes.add(normalized);

      const capacity = parseCapacityFromModel(modelCode);
      const cycle = parseCycleFromModel(modelCode);
      const refrigerant = parseRefrigerant(item.fileName, modelCode);
      const isCassette = modelCode.toUpperCase().startsWith('AC');

      modelsToInsert.push({
        manufacturer_id: mfg.id,
        equipment_type_id: isCassette ? casseteTypeId : splitTypeId,
        model_code: modelCode,
        commercial_name: `Samsung ${modelCode}`,
        capacity_btu: capacity,
        cycle: cycle,
        technology: 'Inverter',
        refrigerant: refrigerant,
        is_active: true
      });
    }
  }

  if (modelsToInsert.length > 0) {
    console.log(`📥 Inserindo ${modelsToInsert.length} novos modelos de equipamentos na tabela equipment_models...`);
    const { error: modelsInsertErr } = await supabase
      .from('equipment_models')
      .insert(modelsToInsert);

    if (modelsInsertErr) {
      console.error('❌ Erro ao inserir modelos:', modelsInsertErr.message);
    } else {
      console.log(`✅ ${modelsToInsert.length} modelos de equipamentos vinculados com sucesso!`);
    }
  } else {
    console.log(`ℹ️ Todos os modelos já estavam cadastrados em equipment_models.`);
  }

  console.log(`\n======================================================================`);
  console.log(`🎉 IMPORTAÇÃO PARA A PLATAFORMA CONCLUÍDA COM SUCESSO!`);
  console.log(`======================================================================`);
  console.log(`- Novos manuais enviados ao Storage e cadastrados: ${uploadedCount}`);
  console.log(`- Manuais já existentes (atualizados):            ${skippedCount}`);
  console.log(`- Total de manuais prontos para indexação IA:      ${createdDocIds.length}`);
  console.log(`======================================================================\n`);
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
