import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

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
    const code = (searchParams.get('code') || '').trim();
    const brand = (searchParams.get('brand') || '').trim();

    if (!code) {
      return NextResponse.json({ error: 'Código de modelo obrigatório.' }, { status: 400 });
    }

    const supabase = ctx.supabase;
    const normCode = normalize(code);

    // 1. Tenta buscar em equipment_models
    let { data: eqModel } = await supabase
      .from('equipment_models')
      .select('*, manufacturers(name, slug), equipment_types(name)')
      .eq('active', true)
      .ilike('model_code', `%${code}%`)
      .limit(1)
      .maybeSingle();

    // 2. Busca melhor manual compatível em documents
    let docQuery = supabase
      .from('documents')
      .select('id, name, document_type, storage_path, allow_download, description, related_models_text, manufacturers(name, slug)')
      .eq('is_active', true);

    if (eqModel?.manufacturer_id) {
      docQuery = docQuery.eq('manufacturer_id', eqModel.manufacturer_id);
    } else if (brand) {
      // Busca pelo fabricante fornecido
      const { data: mfg } = await supabase
        .from('manufacturers')
        .select('id, name, slug')
        .ilike('name', brand)
        .limit(1)
        .maybeSingle();
      if (mfg) {
        docQuery = docQuery.eq('manufacturer_id', mfg.id);
      }
    }

    const { data: allDocs } = await docQuery.limit(30);

    // Ranqueia o manual mais aderente
    let matchedDoc: any = null;
    let highestScore = -1;

    for (const d of allDocs || []) {
      let score = 0;
      const dNameNorm = normalize(d.name);
      const dRelatedNorm = normalize(d.related_models_text || '');
      const dDescNorm = normalize(d.description || '');

      if (dRelatedNorm.includes(normCode)) score += 50;
      if (dNameNorm.includes(normCode)) score += 40;
      if (dDescNorm.includes(normCode)) score += 20;

      // Casa palavras da linha (ex: "Dual Inverter Voice", "WindFree")
      if (eqModel?.line_name) {
        const lineWords = eqModel.line_name.toLowerCase().split(/\s+/).filter((w: string) => w.length > 2);
        for (const w of lineWords) {
          if (dNameNorm.includes(w)) score += 15;
        }
      }

      // Casa capacidade exata
      if (eqModel?.capacity_btu) {
        const capThousands = Math.round(eqModel.capacity_btu / 1000);
        if (dNameNorm.includes(`${capThousands}000`) || dNameNorm.includes(`${capThousands}k`)) {
          score += 25;
        }
      } else {
        const capMatch = code.match(/(09|12|18|24|30|36|48|60)/);
        if (capMatch && (dNameNorm.includes(capMatch[0]) || dDescNorm.includes(capMatch[0]))) {
          score += 15;
        }
      }

      // Penaliza se for Tipo Teto / Piso Teto quando o modelo é Hi-Wall
      if ((eqModel?.line_name?.includes('Voice') || normCode.startsWith('s4') || normCode.startsWith('s3')) &&
          (dNameNorm.includes('teto') || dNameNorm.includes('cassete'))) {
        score -= 20;
      }

      if (score > highestScore) {
        highestScore = score;
        matchedDoc = d;
      }
    }

    // Se nenhum manual atingiu pontuação alta mas temos documentos da marca, pega o primeiro
    if (!matchedDoc && allDocs && allDocs.length > 0) {
      matchedDoc = allDocs[0];
    }

    // 3. Busca páginas técnicas de destaque (carga de gás, códigos de erro, diagramas)
    let keyPages: any[] = [];
    if (matchedDoc) {
      const { data: pages } = await supabase
        .from('manual_pages')
        .select('page_number, section_title')
        .eq('document_id', matchedDoc.id)
        .order('page_number');
      keyPages = pages || [];
    }

    const brandName = eqModel?.manufacturers?.name || matchedDoc?.manufacturers?.name || brand || 'Marca Identificada';
    const brandSlug = eqModel?.manufacturers?.slug || matchedDoc?.manufacturers?.slug || '';

    // Monta o objeto de equipamento consolidado
    const equipment = {
      model_code: eqModel?.model_code || code,
      line_name: eqModel?.line_name || matchedDoc?.name?.split('|')?.[1]?.trim() || '',
      brand: brandName,
      brand_slug: brandSlug,
      equipment_type: eqModel?.equipment_types?.name || matchedDoc?.name?.split('|')?.[1]?.trim() || 'Split',
      capacity_btu: eqModel?.capacity_btu
        ? `${eqModel.capacity_btu.toLocaleString()} BTUs`
        : matchedDoc?.name?.split('|')?.[2]?.trim() || 'Multicapacidade',
      technology: eqModel?.technology || (matchedDoc?.name?.toLowerCase().includes('inverter') ? 'Inverter' : 'Convencional'),
      refrigerant: eqModel?.refrigerant_type || (matchedDoc?.description?.includes('R-32') ? 'R-32' : matchedDoc?.description?.includes('R-410A') ? 'R-410A' : 'R-410A / R-32'),
      voltage: eqModel?.voltage || '220V Monofásico 60Hz',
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

    return NextResponse.json({ equipment });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
