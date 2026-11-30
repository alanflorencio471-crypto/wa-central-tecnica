import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export const revalidate = 3600; // Cache por 1 hora

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  try {
    const supabase = createAdminSupabase();

    // 1. Busca marcas ativas
    const { data: manufacturers, error: errM } = await supabase
      .from('manufacturers')
      .select('id, name, slug')
      .order('name');

    if (errM) {
      return NextResponse.json({ error: errM.message }, { status: 500, headers: CORS_HEADERS });
    }

    // 2. Busca todos os 459+ modelos do catálogo
    const { data: models, error: errMod } = await supabase
      .from('equipment_models')
      .select('id, manufacturer_id, line_name, model_code, capacity_btu, technology, refrigerant_type, voltage')
      .eq('active', true)
      .order('line_name');

    if (errMod) {
      return NextResponse.json({ error: errMod.message }, { status: 500, headers: CORS_HEADERS });
    }

    // Mapa de marca id -> nome da marca
    const brandMap = new Map((manufacturers || []).map((m) => [m.id, m.name]));

    const formattedModels = (models || []).map((mod) => ({
      id: mod.id,
      brand: brandMap.get(mod.manufacturer_id) || 'Outro',
      line: mod.line_name,
      code: mod.model_code,
      btu: mod.capacity_btu,
      technology: mod.technology,
      gas: mod.refrigerant_type,
      voltage: mod.voltage,
      display: `${brandMap.get(mod.manufacturer_id) || ''} ${mod.line_name ? mod.line_name + ' - ' : ''}${mod.model_code} (${mod.capacity_btu || '?'} BTUs)`.trim(),
    }));

    return NextResponse.json(
      {
        manufacturers: (manufacturers || []).map((m) => m.name),
        models: formattedModels,
      },
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao carregar catálogo público.' },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
