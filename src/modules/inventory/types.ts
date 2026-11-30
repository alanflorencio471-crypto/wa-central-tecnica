// =============================================================================
// DOMÍNIO: INVENTORY (Gestão de Estoque Auditável & Materiais de Campo)
// =============================================================================

export type ItemCategory = 
  | 'pipe'          // Tubulação de cobre e isolamentos
  | 'gas'           // Gás refrigerante (R-410A, R-32, R-22)
  | 'bracket'       // Suporte de condensadora
  | 'electrical'    // Cabos PP, capacitores, disjuntores
  | 'chemical'      // Detergentes bactericidas Anvisa, fitas PVC
  | 'part'          // Peças avulsas de reposição
  | 'tool';         // Ferramentas rastreáveis

export type StockLocation = 'central' | 'vehicle' | 'client_site' | 'supplier';

export interface InventoryItem {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  costPrice: number;
  salePrice: number;
  stockCentral: number;
  stockVehicle: number;
  minStockAlert: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MovementType = 
  | 'in_purchase'          // Entrada por compra
  | 'out_work_order'       // Saída/baixa por consumo em Ordem de Serviço
  | 'transfer_to_vehicle'  // Transferência do galpão para a van do técnico
  | 'transfer_to_central'  // Retorno da van do técnico para o galpão
  | 'loss_adjustment'      // Ajuste por perda/dano
  | 'return';              // Devolução de sobra de obra

export interface StockMovement {
  id: string;
  tenantId: string;
  itemId: string;
  movementType: MovementType;
  quantity: number;
  fromLocation: StockLocation;
  toLocation: StockLocation;
  workOrderId?: string;
  technicianId?: string;
  performedBy: string;
  reason?: string;
  createdAt: string;
}
