import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';
import { canReadOrWriteClinicalData } from '@/lib/clinical-access';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const isClinicalUser = ctx.user?.user_metadata?.is_clinical_professional === true;
  if (!isAdminOrCommercial(ctx.role) && !isClinicalUser) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const customerId = req.nextUrl.searchParams.get('customerId');
  if (!customerId) return NextResponse.json({ error: 'customerId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const [org, { data: customer }] = await Promise.all([
    getOrganizationSettings(ctx.tenantId),
    admin.from('customers').select('*').eq('id', customerId).eq('tenant_id', ctx.tenantId).maybeSingle(),
  ]);

  if (!customer) {
    return NextResponse.json({ error: 'Paciente/aluno não encontrado.' }, { status: 404 });
  }

  // Garante que o aluno/paciente possua share_token para compartilhamento opcional com os pais via WhatsApp
  let shareToken = customer.share_token;
  if (!shareToken) {
    shareToken = crypto.randomBytes(12).toString('hex');
    await admin.from('customers').update({ share_token: shareToken }).eq('id', customer.id);
  }

  const access = canReadOrWriteClinicalData(
    { userId: ctx.user.id, role: ctx.role, tenantId: ctx.tenantId, isPlatformAdmin: ctx.isPlatformAdmin },
    customer,
    org.segment
  );
  if (!access.allowed) {
    return NextResponse.json(
      { error: access.reason || 'Acesso clínico restrito.', needsAssignment: Boolean(access.needsAssignment) },
      { status: 403 }
    );
  }
  const { data, error } = await admin
    .from('customer_records')
    .select('*')
    .eq('tenant_id', ctx.tenantId)
    .eq('customer_id', customerId)
    .order('record_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    if (error.code === '42P01') {
      return NextResponse.json({ records: [], migrationPending: true });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ records: data || [], migrationPending: false, shareToken });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const isClinicalUser = ctx.user?.user_metadata?.is_clinical_professional === true;
  if (!isAdminOrCommercial(ctx.role) && !isClinicalUser) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerId = String(body.customerId || '').trim();
    const title = String(body.title || '').trim();
    if (!customerId || !title) {
      return NextResponse.json({ error: 'Informe o cliente e o título do registro.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [org, { data: customer }] = await Promise.all([
      getOrganizationSettings(ctx.tenantId),
      admin.from('customers').select('*').eq('id', customerId).eq('tenant_id', ctx.tenantId).maybeSingle(),
    ]);
    if (!customer) {
      return NextResponse.json({ error: 'Paciente/aluno não encontrado.' }, { status: 404 });
    }
    const access = canReadOrWriteClinicalData(
      { userId: ctx.user.id, role: ctx.role, tenantId: ctx.tenantId, isPlatformAdmin: ctx.isPlatformAdmin },
      customer,
      org.segment
    );
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason || 'Acesso clínico restrito.' }, { status: 403 });
    }

    const { data, error } = await admin
      .from('customer_records')
      .insert({
        tenant_id: ctx.tenantId,
        customer_id: customerId,
        record_date: String(body.record_date || new Date().toISOString().slice(0, 10)),
        record_type: String(body.record_type || 'aula').trim(),
        title,
        summary: String(body.summary || '').trim() || null,
        next_steps: String(body.next_steps || '').trim() || null,
        status_tag: ['excelente', 'evolucao', 'atencao'].includes(body.status_tag)
          ? body.status_tag
          : 'evolucao',
        visible_to_client: body.visible_to_client !== false,
      })
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Se o cliente tiver um pacote ativo em customers.metadata, abate automaticamente 1 aula/sessão
    try {
      const { data: cust } = await admin
        .from('customers')
        .select('metadata')
        .eq('id', customerId)
        .eq('tenant_id', ctx.tenantId)
        .maybeSingle();
      const pkg = cust?.metadata?.active_package;
      if (pkg && typeof pkg.total_sessions === 'number') {
        const nextUsed = Math.min(pkg.total_sessions, (Number(pkg.used_sessions) || 0) + 1);
        await admin
          .from('customers')
          .update({
            metadata: {
              ...cust.metadata,
              active_package: { ...pkg, used_sessions: nextUsed },
            },
            updated_at: new Date().toISOString(),
          })
          .eq('id', customerId)
          .eq('tenant_id', ctx.tenantId);
      }
    } catch {
      // Não bloqueia o registro caso metadata ainda não exista
    }

    return NextResponse.json({ success: true, record: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar registro.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const isClinicalUser = ctx.user?.user_metadata?.is_clinical_professional === true;
  if (!isAdminOrCommercial(ctx.role) && !isClinicalUser) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const [org, { data: rec }] = await Promise.all([
    getOrganizationSettings(ctx.tenantId),
    admin.from('customer_records').select('id, customer_id').eq('id', id).eq('tenant_id', ctx.tenantId).maybeSingle(),
  ]);
  if (!rec) {
    return NextResponse.json({ error: 'Registro não encontrado.' }, { status: 404 });
  }
  if (org.segment === 'saude_estetica') {
    const { data: customer } = await admin
      .from('customers')
      .select('*')
      .eq('id', rec.customer_id)
      .eq('tenant_id', ctx.tenantId)
      .maybeSingle();
    const access = canReadOrWriteClinicalData(
      { userId: ctx.user.id, role: ctx.role, tenantId: ctx.tenantId, isPlatformAdmin: ctx.isPlatformAdmin },
      customer,
      org.segment
    );
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason || 'Acesso clínico restrito.' }, { status: 403 });
    }
  }

  const { error } = await admin
    .from('customer_records')
    .delete()
    .eq('id', id)
    .eq('tenant_id', ctx.tenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const isClinicalUser = ctx.user?.user_metadata?.is_clinical_professional === true;
  if (!isAdminOrCommercial(ctx.role) && !isClinicalUser) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

    const admin = createAdminSupabase();
    const [org, { data: rec }] = await Promise.all([
      getOrganizationSettings(ctx.tenantId),
      admin
        .from('customer_records')
        .select('id, customer_id, visible_to_client')
        .eq('id', id)
        .eq('tenant_id', ctx.tenantId)
        .maybeSingle(),
    ]);
    if (!rec) return NextResponse.json({ error: 'Registro não encontrado.' }, { status: 404 });

    if (org.segment === 'saude_estetica') {
      const { data: customer } = await admin
        .from('customers')
        .select('*')
        .eq('id', rec.customer_id)
        .eq('tenant_id', ctx.tenantId)
        .maybeSingle();
      const access = canReadOrWriteClinicalData(
        { userId: ctx.user.id, role: ctx.role, tenantId: ctx.tenantId, isPlatformAdmin: ctx.isPlatformAdmin },
        customer,
        org.segment
      );
      if (!access.allowed) {
        return NextResponse.json({ error: access.reason || 'Acesso clínico restrito.' }, { status: 403 });
      }
    }

    const nextVisible =
      typeof body.visible_to_client === 'boolean' ? body.visible_to_client : !rec.visible_to_client;

    const { data: updated, error } = await admin
      .from('customer_records')
      .update({ visible_to_client: nextVisible })
      .eq('id', id)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, record: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao atualizar visibilidade.' }, { status: 500 });
  }
}
