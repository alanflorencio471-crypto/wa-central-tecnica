import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';
import { canReadOrWriteClinicalData } from '@/lib/clinical-access';

export const dynamic = 'force-dynamic';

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
    if (!customerId) {
      return NextResponse.json({ error: 'customerId obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: customer, error: custErr }, org] = await Promise.all([
      admin
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
      getOrganizationSettings(ctx.tenantId),
    ]);

    if (custErr || !customer) {
      return NextResponse.json({ error: 'Paciente/cliente não encontrado.' }, { status: 404 });
    }

    const access = canReadOrWriteClinicalData(
      { userId: ctx.user.id, role: ctx.role, tenantId: ctx.tenantId, isPlatformAdmin: ctx.isPlatformAdmin },
      customer,
      org.segment
    );
    if (!access.allowed) {
      return NextResponse.json({ error: access.reason || 'Acesso clínico negado.' }, { status: 403 });
    }

    const anamnesis = {
      main_complaint: String(body.main_complaint || '').trim(),
      medications: String(body.medications || '').trim(),
      allergies: String(body.allergies || '').trim(),
      emergency_contact: String(body.emergency_contact || '').trim(),
      updated_at: new Date().toISOString(),
    };

    const nextMeta = {
      ...((customer.metadata as Record<string, any>) || {}),
      anamnesis,
    };

    const { error: updErr } = await admin
      .from('customers')
      .update({ metadata: nextMeta })
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, anamnesis });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar anamnese.' }, { status: 500 });
  }
}
