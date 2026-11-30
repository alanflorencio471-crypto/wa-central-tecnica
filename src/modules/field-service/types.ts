// =============================================================================
// DOMÍNIO: FIELD SERVICE (Central Técnica & Ordens de Serviço em Campo)
// =============================================================================

export type WorkOrderStatus = 
  | 'aberta'
  | 'em_deslocamento'
  | 'em_execucao'
  | 'aguardando_peca'
  | 'concluida'
  | 'cancelada';

export interface WorkOrderPhoto {
  id: string;
  url: string;
  type: 'antes' | 'depois' | 'etiqueta' | 'pressao' | 'adicional';
  description?: string;
  uploadedAt: string;
}

export interface WorkOrderChecklistItem {
  id: string;
  label: string;
  done: boolean;
  notes?: string;
}

export interface WorkOrder {
  id: string;
  tenantId: string;
  orderNumber: string; // ex: 'OS-2026-001'
  quoteId?: string;
  customerId: string;
  equipmentId?: string;
  technicianUserId?: string;
  
  status: WorkOrderStatus;
  serviceType: string;
  scheduledDate: string;
  scheduledPeriod?: string;
  
  // Georastreabilidade
  checkInAt?: string;
  checkInLocation?: { lat: number; lng: number };
  checkOutAt?: string;
  checkOutLocation?: { lat: number; lng: number };
  
  // Execução
  checklist: WorkOrderChecklistItem[];
  photos: WorkOrderPhoto[];
  technicalNotes?: string;
  clientSignatureUrl?: string;
  clientSignedAt?: string;
  clientNameSigned?: string;
  
  createdAt: string;
  updatedAt: string;
}
