import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';
import { sanitizeCustomerForActor } from '@/lib/clinical-access';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const admin = createAdminSupabase();
  const [{ data, error }, org] = await Promise.all([
    admin
      .from('customers')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .order('created_at', { ascending: false })
      .limit(500),
    getOrganizationSettings(ctx.tenantId),
  ]);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const actor = {
    userId: ctx.user.id,
    role: ctx.role,
    tenantId: ctx.tenantId,
    isPlatformAdmin: ctx.isPlatformAdmin,
  };
  return NextResponse.json({
    customers: (data || []).map((c: any) => sanitizeCustomerForActor(c, actor, org.segment)),
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = body.id ? String(body.id).trim() : null;
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Informe o nome ou razão social do cliente.' }, { status: 400 });
    }

    const payload: Record<string, any> = {
      tenant_id: ctx.tenantId,
      name,
      // Coluna customers.phone é NOT NULL DEFAULT '' — nunca enviar null quando telefone ficar em branco
      phone: String(body.phone || '').replace(/\D/g, ''),
      city: String(body.city || '').trim() || null,
      address: String(body.address || '').trim() || null,
      cpf_cnpj: String(body.cpf_cnpj || '').trim() || null,
      email: String(body.email || '').trim() || null,
      notes: String(body.notes || '').trim() || null,
      updated_at: new Date().toISOString(),
    };

    const metaPatch =
      body.metadata_patch && typeof body.metadata_patch === 'object' ? body.metadata_patch : null;

    const admin = createAdminSupabase();
    if (id) {
      let mergedPayload: any = payload;
      if (metaPatch) {
        const { data: existing } = await admin
          .from('customers')
          .select('metadata')
          .eq('id', id)
          .eq('tenant_id', ctx.tenantId)
          .maybeSingle();
        const prevMeta =
          existing?.metadata && typeof existing.metadata === 'object' ? existing.metadata : {};
        mergedPayload = { ...payload, metadata: { ...prevMeta, ...metaPatch } };
      }

      const { data, error } = await admin
        .from('customers')
        .update(mergedPayload)
        .eq('id', id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, customer: data });
    }

    const insertPayload: any = metaPatch ? { ...payload, metadata: metaPatch } : payload;
    const { data, error } = await admin.from('customers').insert(insertPayload).select('*').single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, customer: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar cliente.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { error } = await admin
    .from('customers')
    .delete()
    .eq('id', id)
    .eq('tenant_id', ctx.tenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
