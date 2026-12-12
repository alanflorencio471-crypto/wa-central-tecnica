import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import {
  canAssignClinicalProfessional,
  getAssignedProfessionalId,
  isClinicalProfessionalMember,
} from '@/lib/clinical-access';
import { logAuditEvent } from '@/lib/audit';

export const dynamic = 'force-dynamic';

/**
 * Vincula o profissional responsável a um prontuário (inclusive legados sem responsável)
 * SEM expor anamnese ou evoluções privadas na resposta.
 */
export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  try {
    const body = await req.json();
    const customerId = String(body.customerId || '').trim();
    const professionalId = String(body.professionalId || '').trim();

    if (!customerId || !professionalId) {
      return NextResponse.json(
        { error: 'customerId e professionalId são obrigatórios.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();
    const [{ data: customer, error: cErr }, { data: membership }, authUserRes] = await Promise.all([
      admin
        .from('customers')
        .select('id, tenant_id, metadata')
        .eq('id', customerId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
      admin
        .from('tenant_memberships')
        .select('*')
        .eq('tenant_id', ctx.tenantId)
        .eq('user_id', professionalId)
        .eq('status', 'active')
        .maybeSingle(),
      admin.auth.admin.getUserById(professionalId),
    ]);

    if (cErr || !customer) {
      return NextResponse.json({ error: 'Paciente não encontrado.' }, { status: 404 });
    }
    const isClinical = membership
      ? isClinicalProfessionalMember({
          role: membership.role,
          is_clinical_professional: (membership as any).is_clinical_professional,
          user_metadata: authUserRes?.data?.user?.user_metadata,
        })
      : false;
    if (!membership || !isClinical) {
      return NextResponse.json(
        {
          error:
            'Somente profissionais clínicos habilitados podem receber prontuários. Papéis administrativos (ex.: gerente ou recepção) não recebem vínculo clínico.',
        },
        { status: 400 }
      );
    }

    const currentAssignedId = getAssignedProfessionalId(customer);
    const allowed = canAssignClinicalProfessional(
      {
        userId: ctx.user.id,
        role: ctx.role,
        tenantId: ctx.tenantId,
        isPlatformAdmin: ctx.isPlatformAdmin,
      },
      currentAssignedId
    );

    if (!allowed) {
      return NextResponse.json(
        { error: 'Sem permissão para alterar o profissional responsável já vinculado.' },
        { status: 403 }
      );
    }

    const assignedAt = new Date().toISOString();
    const nextMeta = {
      ...(customer.metadata && typeof customer.metadata === 'object' ? customer.metadata : {}),
      assigned_professional_id: professionalId,
      assigned_by_user_id: ctx.user.id,
      assigned_by_name: ctx.profile.full_name,
      assigned_at: assignedAt,
    };

    const { error: updErr } = await admin
      .from('customers')
      .update({ metadata: nextMeta, updated_at: assignedAt })
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // Tenta gravar também na coluna dedicada caso a migration 20261211_01 já tenha sido aplicada
    await admin
      .from('customers')
      .update({ assigned_professional_id: professionalId } as any)
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId);

    await logAuditEvent({
      tenantId: ctx.tenantId,
      actorId: ctx.user.id,
      action: 'assign_clinical_professional',
      entityType: 'customer',
      entityId: customerId,
      details: {
        assigned_professional_id: professionalId,
        assigned_by_user_id: ctx.user.id,
        assigned_by_name: ctx.profile.full_name,
        assigned_at: assignedAt,
      },
    });

    return NextResponse.json({
      success: true,
      customerId,
      assignedProfessionalId: professionalId,
      assignedByUserId: ctx.user.id,
      assignedByName: ctx.profile.full_name,
      assignedAt,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || 'Erro ao vincular profissional.' },
      { status: 500 }
    );
  }
}
