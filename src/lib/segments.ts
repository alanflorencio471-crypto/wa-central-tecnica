export type TenantSegment =
  | 'climatizacao'
  | 'eletrica'
  | 'energia_solar'
  | 'facilities'
  | 'servicos_gerais';

export interface SegmentConfig {
  id: TenantSegment;
  label: string;
  shortLabel: string;
  description: string;
  showPmoc: boolean;
  showHvacKnowledgeBase: boolean;
}

export const TENANT_SEGMENTS: Record<TenantSegment, SegmentConfig> = {
  climatizacao: {
    id: 'climatizacao',
    label: 'Climatização & Refrigeração (HVAC)',
    shortLabel: 'Climatização',
    description: 'ERP completo + Contratos PMOC + Base Técnica HVAC (Manuais, Erros, IA, Scanner).',
    showPmoc: true,
    showHvacKnowledgeBase: true,
  },
  eletrica: {
    id: 'eletrica',
    label: 'Elétrica & Automação',
    shortLabel: 'Elétrica',
    description: 'Comercial, Contratos Corporativos, Agenda, OS de Campo, Estoque e Financeiro.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
  energia_solar: {
    id: 'energia_solar',
    label: 'Energia Solar / Fotovoltaica',
    shortLabel: 'Energia Solar',
    description: 'Orçamentos, Contratos, Instalações/OS, Estoque e Financeiro.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
  facilities: {
    id: 'facilities',
    label: 'Manutenção Predial & Facilities',
    shortLabel: 'Facilities',
    description: 'Contratos Corporativos recorrentes, OS, Estoque, PMOC e Financeiro.',
    showPmoc: true,
    showHvacKnowledgeBase: false,
  },
  servicos_gerais: {
    id: 'servicos_gerais',
    label: 'Serviços Técnicos Gerais',
    shortLabel: 'Serviços Gerais',
    description: 'ERP limpo para prestadores de serviços (sem módulos exclusivos de climatização).',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
};

export const TENANT_SEGMENT_LIST: SegmentConfig[] = Object.values(TENANT_SEGMENTS);

export function getSegmentConfig(segment?: string | null): SegmentConfig {
  if (segment && segment in TENANT_SEGMENTS) {
    return TENANT_SEGMENTS[segment as TenantSegment];
  }
  return TENANT_SEGMENTS.climatizacao;
}
