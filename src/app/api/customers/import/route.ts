import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';

export const dynamic = 'force-dynamic';

interface ImportCustomerInput {
  name: string;
  phone?: string;
  cpf_cnpj?: string;
  email?: string;
  city?: string;
  address?: string;
  notes?: string;
  metadata?: Record<string, any>;
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const rawItems: ImportCustomerInput[] = Array.isArray(body?.items) ? body.items : [];
    const cleaned = rawItems
      .map((item) => ({
        tenant_id: ctx.tenantId,
        name: String(item?.name || '').trim(),
        phone: String(item?.phone || '').replace(/\D/g, ''),
        cpf_cnpj: String(item?.cpf_cnpj || '').trim() || null,
        email: String(item?.email || '').trim() || null,
        city: String(item?.city || '').trim() || null,
        address: String(item?.address || '').trim() || null,
        notes: String(item?.notes || '').trim() || null,
        metadata: item?.metadata && typeof item.metadata === 'object' ? item.metadata : {},
        updated_at: new Date().toISOString(),
      }))
      .filter((x) => x.name.length >= 2)
      .slice(0, 300);

    if (cleaned.length === 0) {
      return NextResponse.json(
        { error: 'Nenhum cadastro válido encontrado para importar.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    const { data, error } = await admin.from('customers').insert(cleaned).select('*');
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      importedCount: (data || []).length,
      customers: data || [],
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao importar lista.' }, { status: 500 });
  }
}
