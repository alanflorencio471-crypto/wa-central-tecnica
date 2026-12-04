import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { DEFAULT_ORGANIZATION, getOrganizationSettings } from '@/lib/organization';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug') || 'wa-climatizacao';
    const settings = await getOrganizationSettings(slug);
    return NextResponse.json(settings);
  } catch (err: any) {
    return NextResponse.json(DEFAULT_ORGANIZATION);
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (authCtx.role !== 'owner' && authCtx.role !== 'admin') {
      return NextResponse.json({ error: 'Apenas administradores podem alterar os dados da empresa.' }, { status: 403 });
    }

    const body = await request.json();
    const slug = body.slug || 'wa-climatizacao';

    const supabase = createAdminSupabase();

    const payload = {
      slug,
      company_name: body.company_name || DEFAULT_ORGANIZATION.company_name,
      trade_name: body.trade_name || DEFAULT_ORGANIZATION.trade_name,
      cnpj: body.cnpj || DEFAULT_ORGANIZATION.cnpj,
      phone: body.phone || DEFAULT_ORGANIZATION.phone,
      whatsapp: body.whatsapp || DEFAULT_ORGANIZATION.whatsapp,
      email: body.email || DEFAULT_ORGANIZATION.email,
      website: body.website || DEFAULT_ORGANIZATION.website,
      city: body.city || DEFAULT_ORGANIZATION.city,
      state: body.state || DEFAULT_ORGANIZATION.state,
      service_regions: Array.isArray(body.service_regions) ? body.service_regions : DEFAULT_ORGANIZATION.service_regions,
      pix_key: body.pix_key || DEFAULT_ORGANIZATION.pix_key,
      pix_key_type: body.pix_key_type || DEFAULT_ORGANIZATION.pix_key_type,
      pix_receiver: body.pix_receiver || DEFAULT_ORGANIZATION.pix_receiver,
      pix_bank: body.pix_bank || DEFAULT_ORGANIZATION.pix_bank,
      warranty_days: Number(body.warranty_days) || DEFAULT_ORGANIZATION.warranty_days,
      primary_color: body.primary_color || DEFAULT_ORGANIZATION.primary_color,
      logo_url: body.logo_url || null,
      warranty_terms: body.warranty_terms || DEFAULT_ORGANIZATION.warranty_terms,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('organization_settings')
      .upsert(payload, { onConflict: 'slug' })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { 
          error: error.message, 
          hint: 'Execute a migração organization_settings no Supabase para salvar permanentemente no banco.' 
        }, 
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, settings: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao salvar configurações da empresa.' }, { status: 500 });
  }
}
