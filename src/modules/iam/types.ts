// =============================================================================
// DOMÍNIO: IAM & PERMISSÕES (Controle de Acesso por Perfil)
// =============================================================================

export type UserRole =
  | 'owner'         // Proprietário do Tenant: Acesso total + assinatura/plano
  | 'admin'         // Administrador: Acesso total operacional (faturamento, equipe, estoque)
  | 'manager'       // Gestor Operacional: Agenda, OS, comercial e estoque
  | 'commercial'    // Vendedor: Cria orçamentos, atende leads, mas não vê custos internos
  | 'technician'    // Técnico de Campo: Executa OS, tira fotos, assina, baixa estoque do carro
  | 'client';       // Cliente Final: Apenas visualiza e aprova seu orçamento / rastreia OS

export interface UserProfile {
  id: string;
  tenantId: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PermissionCheck {
  canViewFinances: boolean;
  canManageTeam: boolean;
  canEditPricing: boolean;
  canExecuteWorkOrder: boolean;
  canManageInventory: boolean;
}

export function getRolePermissions(role: UserRole): PermissionCheck {
  switch (role) {
    case 'owner':
    case 'admin':
      return {
        canViewFinances: true,
        canManageTeam: true,
        canEditPricing: true,
        canExecuteWorkOrder: true,
        canManageInventory: true,
      };
    case 'manager':
      return {
        canViewFinances: true,
        canManageTeam: false,
        canEditPricing: true,
        canExecuteWorkOrder: true,
        canManageInventory: true,
      };
    case 'commercial':
      return {
        canViewFinances: false,
        canManageTeam: false,
        canEditPricing: false,
        canExecuteWorkOrder: false,
        canManageInventory: false,
      };
    case 'technician':
      return {
        canViewFinances: false,
        canManageTeam: false,
        canEditPricing: false,
        canExecuteWorkOrder: true,
        canManageInventory: true, // Apenas itens do próprio carro/OS
      };
    case 'client':
      return {
        canViewFinances: false,
        canManageTeam: false,
        canEditPricing: false,
        canExecuteWorkOrder: false,
        canManageInventory: false,
      };
  }
}
