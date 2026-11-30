// =============================================================================
// DOMÍNIO: CRM & INVENTÁRIO DE EQUIPAMENTOS
// Clientes, locais de atendimento e histórico individual de cada máquina
// =============================================================================

export interface Customer {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email?: string;
  document?: string; // CPF ou CNPJ
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddress {
  id: string;
  tenantId: string;
  customerId: string;
  label: string; // ex: 'Residência', 'Filial 01', 'Escritório'
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
  zipCode?: string;
  distanceKm?: number;
}

export interface CustomerEquipment {
  id: string;
  tenantId: string;
  customerId: string;
  addressId?: string;
  
  // Dados do Equipamento
  brand: string;
  model: string;
  capacityBtu: number;
  equipmentType: 'hiwall' | 'pisoteto' | 'cassete' | 'multi' | 'vrf' | 'chiller';
  technology: 'inverter' | 'convencional';
  refrigerantType?: string; // R-410A, R-32, R-22
  voltage?: '220V' | '110V' | '380V';
  
  // Identificação e Rastreabilidade
  serialNumber?: string;
  qrCodeToken?: string; // Para escanear a etiqueta da máquina
  installedLocation?: string; // ex: 'Sala de Reunião', 'Quarto Casal'
  installedAt?: string;
  warrantyUntil?: string;
  
  status: 'operacional' | 'em_manutencao' | 'desativado';
  createdAt: string;
  updatedAt: string;
}
