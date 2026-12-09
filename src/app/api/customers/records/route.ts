import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const customerId = req.nextUrl.searchParams.get('customerId');
  if (!customerId) return NextResponse.json({ error: 'customerId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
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

  return NextResponse.json({ records: data || [], migrationPending: false });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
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
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { error } = await admin
    .from('customer_records')
    .delete()
    .eq('id', id)
    .eq('tenant_id', ctx.tenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
