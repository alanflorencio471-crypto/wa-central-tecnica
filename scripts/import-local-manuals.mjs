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

const filesToImport = [
  "C:\\Users\\Visitante\\Downloads\\MANUAL-CONTROLE-REMOTO-INVERTER-ON-OFF.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-VIX-NEO.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-Controle-VIX-NEO.pdf",
  "C:\\Users\\Visitante\\Downloads\\vix-manual_uso_e_instalacao.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR58VX2A.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR58VX3A.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR121VX2A.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR121VX3A.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR157VX2A.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-CASSETE-1.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-INSTRUCAOE-INSTALACAO-CONDENSADORA-PISO-TETO-CASSETE.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-PISO-TETO-1.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-OPERACAO-CONTROLE-REMOTO-PISO-TETO-CASSETE.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-INSTRUCAO-E-INSTALACAO-CASSETE-EVAPORADORA.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-INSTRUCAO-E-INSTALACAO-PAINEL-CASSETE.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-INSTRUCAO-E-INSTALACAO-PISO-TETO-EVAPORADORA.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-RR157VX3A.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-Controle-Novos-PRO-AIR.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-UNIDADE-EXTERNA-1.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-VIX-AIR.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-ON-OFF.pdf",
  "C:\\Users\\Visitante\\Downloads\\MANUAL-INVERTER.pdf",
  "C:\\Users\\Visitante\\Downloads\\Manual-VIX-PRO.pdf"
];

async function main() {
  console.log('🚀 Iniciando importação dos manuais VIX...\n');

  // 1. Obter ou criar fabricante VIX
  let { data: mfg, error: mfgErr } = await supabase
    .from('manufacturers')
    .select('*')
    .ilike('name', 'VIX')
    .single();

  if (!mfg) {
    const { data: newMfg, error: createErr } = await supabase
      .from('manufacturers')
      .insert([{ name: 'VIX', slug: 'vix', country: 'Brasil', active: true }])
      .select()
      .single();
    if (createErr) {
      console.error('❌ Erro ao criar fabricante VIX:', createErr);
      process.exit(1);
    }
    mfg = newMfg;
  }

  console.log(`✅ Fabricante identificado: ${mfg.name} (ID: ${mfg.id})`);

  let importedCount = 0;
  let skippedCount = 0;

  for (let i = 0; i < filesToImport.length; i++) {
    const filePath = filesToImport[i];
    const fileName = path.basename(filePath);

    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️ Arquivo não encontrado no disco: ${filePath}`);
      continue;
    }

    const fileSize = fs.statSync(filePath).size;
    console.log(`\n[${i + 1}/${filesToImport.length}] Processando: ${fileName} (${(fileSize / (1024 * 1024)).toFixed(2)} MB)`);

    // Checar se já existe no documents
    const { data: existingDoc } = await supabase
      .from('documents')
      .select('id, name, storage_path')
      .eq('file_name', fileName)
      .limit(1);

    if (existingDoc && existingDoc.length > 0) {
      console.log(`ℹ️ Documento já existe no banco (ID: ${existingDoc[0].id}). Pulando upload.`);
      skippedCount++;
      continue;
    }

    const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${mfg.id}/${Date.now()}_${i + 1}_${sanitized}`;

    console.log(`📤 Enviando para Supabase Storage: technical-manuals/${storagePath}...`);
    const fileBuffer = fs.readFileSync(filePath);

    const { error: uploadErr } = await supabase.storage
      .from('technical-manuals')
      .upload(storagePath, fileBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadErr) {
      console.error(`❌ Erro no upload de ${fileName}:`, uploadErr.message);
      continue;
    }

    // Criar registro em documents
    const { data: insertedDoc, error: insertErr } = await supabase
      .from('documents')
      .insert([
        {
          manufacturer_id: mfg.id,
          name: `VIX | ${fileName.replace(/\.pdf$/i, '')} | Manual Técnico`,
          document_type: 'Manual de instalação',
          file_name: fileName,
          storage_path: storagePath,
          file_size_bytes: fileSize,
          mime_type: 'application/pdf',
          processing_status: 'pending',
          is_active: true,
          allow_download: true,
          category: 'Climatização',
          origin_source: 'Fabricante Oficial',
        },
      ])
      .select()
      .single();

    if (insertErr) {
      console.error(`❌ Erro ao inserir registro em documents:`, insertErr.message);
      continue;
    }

    console.log(`✅ Registrado com sucesso em documents! ID: ${insertedDoc.id}`);
    importedCount++;
  }

  console.log(`\n========================================`);
  console.log(`🎉 Importação concluída!`);
  console.log(`- Novos documentos enviados: ${importedCount}`);
  console.log(`- Documentos já existentes: ${skippedCount}`);
  console.log(`========================================\n`);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
