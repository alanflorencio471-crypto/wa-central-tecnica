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
  console.error('❌ Erro: Variáveis ausentes no .env.local.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function parseCapacity(text) {
  if (!text) return null;
  const match = text.match(/(\d{1,2})[\s.]?000/);
  if (match) return parseInt(match[1], 10) * 1000;
  const matchK = text.match(/(\d{1,2})k/i);
  if (matchK) return parseInt(matchK[1], 10) * 1000;
  return null;
}

function parseRefrigerant(text) {
  if (!text) return 'R-410A';
  if (/r-?32/i.test(text)) return 'R-32';
  if (/r-?410/i.test(text)) return 'R-410A';
  if (/r-?22/i.test(text)) return 'R-22';
  return 'R-410A';
}

async function main() {
  console.log('🚀 Sincronizando modelos de equipamentos a partir dos manuais indexados...\n');

  const [{ data: types }, { data: docs }] = await Promise.all([
    supabase.from('equipment_types').select('id, name, slug'),
    supabase.from('documents').select('id, name, manufacturer_id, related_models_text, description').eq('is_active', true),
  ]);

  const defaultTypeId = types?.find((t) => t.slug === 'split-inverter')?.id || types?.[0]?.id;

  // Busca modelos existentes para não duplicar
  const { data: existingModels } = await supabase
    .from('equipment_models')
    .select('model_code, manufacturer_id');

  const existingSet = new Set(
    (existingModels || []).map((m) => `${m.manufacturer_id}_${m.model_code.toLowerCase().replace(/[^a-z0-9]/g, '')}`)
  );

  const toInsert = [];

  for (const doc of docs || []) {
    if (!doc.manufacturer_id || !doc.related_models_text) continue;

    const parts = doc.related_models_text
      .split(/[,;\n]+/)
      .map((p) => p.trim())
      .filter((p) => p.length >= 3 && !p.startsWith('http') && !p.includes('.com'));

    const lineName = doc.name.split('|')[1]?.trim() || '';
    const capBtu = parseCapacity(doc.name) || parseCapacity(doc.description);
    const refrigerant = parseRefrigerant(doc.name + ' ' + doc.description);
    const isInv = /inverter/i.test(doc.name);

    for (const modelCode of parts) {
      const cleanCode = modelCode.replace(/[\(\)]/g, '').trim();
      const normKey = `${doc.manufacturer_id}_${cleanCode.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

      if (existingSet.has(normKey)) continue;
      existingSet.add(normKey);

      toInsert.push({
        manufacturer_id: doc.manufacturer_id,
        equipment_type_id: defaultTypeId,
        line_name: lineName,
        model_code: cleanCode,
        capacity_btu: capBtu || 12000,
        technology: isInv ? 'Inverter' : 'Outro',
        refrigerant_type: refrigerant,
        voltage: '220V Monofásico',
        category: 'Residencial',
        source_reference: `Manual: ${doc.name.slice(0, 80)}`,
        active: true,
      });
    }
  }

  console.log(`Novos modelos para cadastrar: ${toInsert.length}`);

  if (toInsert.length > 0) {
    // Insere em lotes de 50
    for (let i = 0; i < toInsert.length; i += 50) {
      const chunk = toInsert.slice(i, i + 50);
      const { error } = await supabase.from('equipment_models').insert(chunk);
      if (error) {
        console.error(`Erro ao inserir lote ${i}:`, error.message);
      } else {
        console.log(`Lote ${i + 1} a ${Math.min(i + 50, toInsert.length)} inserido com sucesso!`);
      }
    }
  }

  const { count: finalCount } = await supabase
    .from('equipment_models')
    .select('*', { count: 'exact', head: true });

  console.log(`\n🎉 Sincronização concluída! Total de modelos em equipment_models: ${finalCount}`);
}

main().catch((err) => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
