// =============================================================================
// DOMÍNIO: TENANTS (Empresas Assinantes do SaaS / White-Label)
// =============================================================================

export interface Tenant {
  id: string;
  slug: string; // ex: 'wa-climatizacao', 'polar-servicos'
  companyName: string;
  tradeName: string;
  cnpj: string;
  phone: string;
  email: string;
  website?: string;
  
  // Endereço sede para cálculo de logística/deslocamento
  address: {
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
    zipCode: string;
  };

  // Identidade Visual White-Label
  branding: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string;
    documentHeaderNotes?: string;
  };

  // Responsável Técnico e Engenharia
  compliance: {
    creaCftNumber?: string;
    technicalManagerName?: string;
    technicalManagerDocument?: string;
  };

  // Configurações Logísticas
  logistics: {
    freeRadiusKm: number;
    pricePerExtraKm: number;
  };

  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
