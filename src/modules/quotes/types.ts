// =============================================================================
// DOMÍNIO: QUOTES & PRICING (Motor de Orçamentos com Precisão)
// =============================================================================

export type QuoteStatus = 'Pendente' | 'Aprovado' | 'Recusado' | 'Em Negociação' | 'Cancelado';

export interface QuoteItem {
  id: string;
  description: string;
  category: 'servico' | 'material' | 'adicional';
  brand?: string;
  model?: string;
  capacityBtu?: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  internalTechnicalNotes?: string;
}

export interface Quote {
  id: string;
  tenantId: string;
  quoteNumber: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  
  serviceType: string;
  items: QuoteItem[];
  
  subtotal: number;
  discountAmount: number;
  total: number;
  totalPix: number;
  pixDiscountPct: number;
  
  logisticsKm: number;
  logisticsFee: number;
  tollFee: number;
  
  status: QuoteStatus;
  shareToken: string;
  validityDays: number;
  notes?: string;
  createdBy: string;
  
  createdAt: string;
  updatedAt: string;
}
