import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { sanitizePostgrestValue } from '@/lib/security';

export const maxDuration = 30;

function normalize(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export async function GET(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = sanitizePostgrestValue(searchParams.get('q') || '');

    if (!query || query.length < 2) {
      return NextResponse.json({ suggestions: [] });
    }

    const normQuery = normalize(query);
    const supabase = ctx.supabase;

    // 1. Busca em equipment_models
    const { data: dbModels } = await supabase
      .from('equipment_models')
      .select('id, model_code, line_name, capacity_btu, technology, refrigerant_type, voltage, manufacturers(name, slug)')
      .eq('active', true)
      .or(`model_code.ilike.%${query}%,line_name.ilike.%${query}%,indoor_unit_code.ilike.%${query}%,outdoor_unit_code.ilike.%${query}%`)
      .limit(15);

    // 2. Busca em documents (para cobrir todos os 101 manuais e modelos relacionados)
    const { data: dbDocs } = await supabase
      .from('documents')
      .select('id, name, related_models_text, document_type, manufacturers(name, slug)')
      .eq('is_active', true)
      .or(`name.ilike.%${query}%,related_models_text.ilike.%${query}%`)
      .limit(15);

    const suggestionsMap = new Map<string, any>();

    // Adiciona modelos cadastrados em equipment_models
    for (const m of dbModels || []) {
      const brandName = (m as any).manufacturers?.name || '';
      const brandSlug = (m as any).manufacturers?.slug || '';
      const key = `${brandName}-${m.model_code}`;
      suggestionsMap.set(key, {
        model_code: m.model_code,
        brand: brandName,
        brand_slug: brandSlug,
        line_name: m.line_name || '',
        capacity: m.capacity_btu ? `${m.capacity_btu.toLocaleString()} BTUs` : '',
        refrigerant: m.refrigerant_type || '',
        voltage: m.voltage || '',
        source: 'equipment_models',
        equipment_model_id: m.id,
      });
    }

    // Extrai modelos individuais de related_models_text nos manuais
    for (const d of dbDocs || []) {
      const brandName = (d as any).manufacturers?.name || '';
      const brandSlug = (d as any).manufacturers?.slug || '';

      if (d.related_models_text) {
        const parts = d.related_models_text
          .split(/[,;\n]+/)
          .map((p: string) => p.trim())
          .filter(Boolean);

        for (const modelCandidate of parts) {
          const normCandidate = normalize(modelCandidate);
          if (normCandidate.includes(normQuery) || normQuery.includes(normCandidate)) {
            const key = `${brandName}-${modelCandidate}`;
            if (!suggestionsMap.has(key)) {
              suggestionsMap.set(key, {
                model_code: modelCandidate,
                brand: brandName,
                brand_slug: brandSlug,
                line_name: d.name.split('|')[1]?.trim() || '',
                capacity: d.name.split('|')[2]?.trim() || '',
                document_id: d.id,
                document_name: d.name,
                source: 'documents',
              });
            }
          }
        }
      }

      // Se o próprio nome do documento contiver o termo e não tiver muitos modelos ainda
      if (normalize(d.name).includes(normQuery) && suggestionsMap.size < 12) {
        const lineOrModel = d.name.split('|')[1]?.trim() || d.name;
        const key = `${brandName}-${lineOrModel}`;
        if (!suggestionsMap.has(key)) {
          suggestionsMap.set(key, {
            model_code: lineOrModel,
            brand: brandName,
            brand_slug: brandSlug,
            line_name: lineOrModel,
            capacity: d.name.split('|')[2]?.trim() || '',
            document_id: d.id,
            document_name: d.name,
            source: 'documents',
          });
        }
      }
    }

    // Classifica relevância: modelos que começam com o termo primeiro
    const results = Array.from(suggestionsMap.values()).sort((a, b) => {
      const aStarts = normalize(a.model_code).startsWith(normQuery);
      const bStarts = normalize(b.model_code).startsWith(normQuery);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return a.model_code.localeCompare(b.model_code);
    });

    return NextResponse.json({ suggestions: results.slice(0, 10) });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
