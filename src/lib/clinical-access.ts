import type { UserRole } from '@/modules/iam/types';

export interface ClinicalActor {
  userId: string;
  role: UserRole | string;
  tenantId: string;
  isPlatformAdmin?: boolean;
  isClinicalProfessional?: boolean;
}

/**
 * Verifica se o membro da clínica está explicitamente habilitado como profissional clínico
 * (separado de papéis administrativos como gerente/recepção).
 */
export function isClinicalProfessionalMember(member: {
  role?: string | null;
  is_clinical_professional?: boolean | null;
  user_metadata?: Record<string, any> | null;
}): boolean {
  if (member.is_clinical_professional === true) return true;
  if (member.user_metadata?.is_clinical_professional === true) return true;
  if (member.role === 'clinical') return true;
  return false;
}

export function getAssignedProfessionalId(customer: any): string | null {
  const direct = customer?.assigned_professional_id;
  if (typeof direct === 'string' && direct.trim()) return direct.trim();
  const meta = customer?.metadata?.assigned_professional_id;
  if (typeof meta === 'string' && meta.trim()) return meta.trim();
  return null;
}

/**
 * Em clínicas (saude_estetica), somente o profissional responsável vinculado ao paciente
 * pode ler ou editar anamnese e evoluções privadas.
 * Ser dono, admin da clínica ou super-admin da SF Solution, por si só, NÃO concede leitura clínica.
 */
export function canReadOrWriteClinicalData(
  actor: ClinicalActor,
  customer: any,
  segment?: string | null
): { allowed: boolean; reason?: string; needsAssignment?: boolean } {
  if (segment !== 'saude_estetica') {
    const ok =
      actor.role === 'owner' ||
      actor.role === 'admin' ||
      actor.role === 'manager' ||
      actor.role === 'commercial';
    return ok ? { allowed: true } : { allowed: false, reason: 'Sem permissão.' };
  }

  const assignedId = getAssignedProfessionalId(customer);
  if (!assignedId) {
    return {
      allowed: false,
      needsAssignment: true,
      reason:
        'Prontuário sem profissional responsável vinculado. Vincule o profissional antes de acessar anamnese ou evoluções.',
    };
  }

  if (assignedId !== actor.userId) {
    return {
      allowed: false,
      reason:
        'Sigilo clínico: somente o profissional responsável por este paciente pode acessar anamnese e evoluções privadas.',
    };
  }

  return { allowed: true };
}

/**
 * Permite vincular um profissional a prontuário legado sem expor as notas clínicas.
 * Recepção/admin pode vincular apenas quando ainda não há responsável definido;
 * reatribuição posterior exige perfil admin/owner.
 */
export function canAssignClinicalProfessional(
  actor: ClinicalActor,
  currentAssignedId: string | null
): boolean {
  if (!currentAssignedId) {
    return (
      actor.role === 'owner' ||
      actor.role === 'admin' ||
      actor.role === 'manager' ||
      actor.role === 'commercial'
    );
  }
  return actor.role === 'owner' || actor.role === 'admin';
}

/**
 * Permissão específica da Recepção para registrar e consultar pagamentos de pacientes
 * sem liberar o financeiro completo da clínica (despesas, caixa global, repasses).
 */
export function canManagePatientPayments(role?: UserRole | string | null): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager' || role === 'commercial';
}

/**
 * Remove campos clínicos sigilosos (anamnesis) de payloads de listagem quando o usuário
 * não é o profissional responsável em clínicas.
 */
export function sanitizeCustomerForActor(
  customer: any,
  actor: ClinicalActor,
  segment?: string | null
) {
  if (!customer || segment !== 'saude_estetica') return customer;
  const check = canReadOrWriteClinicalData(actor, customer, segment);
  if (check.allowed) return customer;

  const rawMeta = customer.metadata && typeof customer.metadata === 'object' ? { ...customer.metadata } : {};
  delete rawMeta.anamnesis;
  return {
    ...customer,
    metadata: rawMeta,
  };
}
