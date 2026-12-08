import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { BLANK_ORGANIZATION, getOrganizationSettings } from '@/lib/organization';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedSlug = searchParams.get('slug');
    const authCtx = await getAuthenticatedUserContext().catch(() => null);
    const identifier = requestedSlug || authCtx?.tenantId || 'wa-climatizacao';
    const settings = await getOrganizationSettings(identifier);
    return NextResponse.json({ ...settings, organization: settings });
  } catch {
    return NextResponse.json({ ...BLANK_ORGANIZATION, organization: BLANK_ORGANIZATION });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (authCtx.role !== 'owner' && authCtx.role !== 'admin') {
      return NextResponse.json(
        { error: 'Apenas administradores podem alterar os dados da empresa.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const supabase = createAdminSupabase();
    const nowIso = new Date().toISOString();

    const tenantPayload: Record<string, any> = {
      company_name: String(body.company_name || '').trim() || 'Minha Empresa',
      trade_name: String(body.trade_name || '').trim() || null,
      cnpj: String(body.cnpj || '').trim() || null,
      phone: String(body.phone || '').trim() || null,
      whatsapp: String(body.whatsapp || '').replace(/\D/g, '') || null,
      email: String(body.email || '').trim() || null,
      website: String(body.website || '').trim() || null,
      city: String(body.city || '').trim() || null,
      state: String(body.state || 'SP').trim() || 'SP',
      service_regions: Array.isArray(body.service_regions) ? body.service_regions : [],
      pix_key: String(body.pix_key || '').trim() || null,
      pix_key_type: String(body.pix_key_type || 'CNPJ').trim(),
      pix_receiver: String(body.pix_receiver || '').trim() || null,
      pix_bank: String(body.pix_bank || '').trim() || null,
      warranty_days: Number(body.warranty_days) || 90,
      primary_color: String(body.primary_color || '#0B2545').trim(),
      accent_color: String(body.accent_color || '#0EA5E9').trim(),
      logo_url: body.logo_url ? String(body.logo_url).trim() : null,
      warranty_terms: String(body.warranty_terms || '').trim() || null,
      updated_at: nowIso,
    };

    // 1. Atualiza na tabela principal multi-tenant `tenants`
    const { data: updatedTenant, error: tErr } = await supabase
      .from('tenants')
      .update(tenantPayload)
      .eq('id', authCtx.tenantId)
      .select('*')
      .single();

    if (tErr) {
      return NextResponse.json({ error: tErr.message }, { status: 500 });
    }

    // 2. Mantém `organization_settings` sincronizado para compatibilidade legada
    if (updatedTenant?.slug) {
      try {
        await supabase
          .from('organization_settings')
          .upsert(
            {
              slug: updatedTenant.slug,
              ...tenantPayload,
            },
            { onConflict: 'slug' }
          );
      } catch {
        // Ignora se tabela legada não tiver alguma coluna nova
      }
    }

    return NextResponse.json({ success: true, settings: updatedTenant });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao salvar configurações da empresa.' },
      { status: 500 }
    );
  }
}
