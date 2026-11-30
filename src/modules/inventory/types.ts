// =============================================================================
// DOMÍNIO: INVENTORY (Gestão de Estoque Auditável & Materiais de Campo)
// =============================================================================

export type ItemCategory = 
  | 'refrigerant'   // Gás refrigerante (R-410A, R-32, etc.) medido em KG/gramas
  | 'piping'        // Tubulação de cobre (1/4", 3/8", 1/2", etc.) em metros
  | 'insulation'    // Isolamento térmico / esponjoso em metros
  | 'cable'         // Cabo PP em metros
  | 'bracket'       // Suporte de condensadora em pares/unidades
  | 'electrical'    // Capacitores, disjuntores, contatoras, relés
  | 'chemical'      // Detergentes bactericidas, desengraxantes
  | 'tool';         // Ferramentas rastreáveis (bomba vácuo, manômetro)

export interface InventoryItem {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  category: ItemCategory;
  unit: 'un' | 'kg' | 'm' | 'par' | 'litro';
  
  // Saldos
  totalStock: number;
  minStockAlert: number;
  costPrice: number; // Preço de custo interno
  sellingPrice: number; // Preço sugerido para venda/orçamento
  
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MovementType = 
  | 'purchase_in'      // Entrada por compra
  | 'work_order_out'   // Saída/baixa por consumo em Ordem de Serviço
  | 'vehicle_transfer' // Transferência do galpão para o carro do técnico
  | 'adjustment';      // Ajuste de inventário com justificativa obrigatória

export interface StockMovement {
  id: string;
  tenantId: string;
  itemId: string;
  workOrderId?: string;
  technicianUserId?: string;
  movementType: MovementType;
  quantity: number; // Positivo para entrada, negativo para saída
  previousStock: number;
  newStock: number;
  reason: string;
  registeredBy: string;
  createdAt: string;
}
