import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { normalizeHost } from '@/lib/tenant-domain';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!authCtx.isPlatformAdmin) {
    return NextResponse.json({ error: 'Acesso restrito ao ADM Master.' }, { status: 403 });
  }

  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from('tenant_domains')
    .select('id, tenant_id, domain, is_primary, verified_at, created_at')
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });

  if (error) {
    if (error.code === '42P01' || error.message?.includes('tenant_domains')) {
      return NextResponse.json({ domains: [], migrationPending: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ domains: data || [] });
}

export async function POST(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!authCtx.isPlatformAdmin) {
    return NextResponse.json({ error: 'Acesso restrito ao ADM Master.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const tenantId = typeof body?.tenant_id === 'string' ? body.tenant_id.trim() : '';
    const domain = normalizeHost(typeof body?.domain === 'string' ? body.domain : '');
    const isPrimary = Boolean(body?.is_primary ?? true);

    if (!tenantId || !domain || !domain.includes('.')) {
      return NextResponse.json(
        { error: 'Informe uma empresa e um domínio válido (ex.: app.suaempresa.com.br).' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();

    if (isPrimary) {
      await admin
        .from('tenant_domains')
        .update({ is_primary: false })
        .eq('tenant_id', tenantId);
    }

    const { data, error } = await admin
      .from('tenant_domains')
      .insert({
        tenant_id: tenantId,
        domain,
        is_primary: isPrimary,
        verified_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message.includes('duplicate')
            ? 'Este domínio já está vinculado a uma empresa.'
            : error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ domain: data }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar domínio.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!authCtx.isPlatformAdmin) {
    return NextResponse.json({ error: 'Acesso restrito ao ADM Master.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'ID do domínio obrigatório.' }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const { error } = await admin.from('tenant_domains').delete().eq('id', id);
  if (error) {
    if (error.code === '42P01' || error.message?.includes('tenant_domains')) {
      return NextResponse.json({ domains: [], migrationPending: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
