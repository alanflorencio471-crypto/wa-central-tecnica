export type TenantSegment =
  | 'climatizacao'
  | 'educacao'
  | 'saude_estetica'
  | 'consultoria'
  | 'beleza_bem_estar'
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
  educacao: {
    id: 'educacao',
    label: 'Educação, Aulas Particulares & Reforço',
    shortLabel: 'Educação / Aulas',
    description: 'Agenda de aulas, Portfólio de alunos/responsáveis, Recebimentos PIX/Asaas e NFS-e.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
  saude_estetica: {
    id: 'saude_estetica',
    label: 'Saúde, Clínicas, Estética & Terapias',
    shortLabel: 'Saúde / Estética',
    description: 'Agendamento de sessões/consultas, Portfólio de pacientes, Financeiro e NFS-e.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
  consultoria: {
    id: 'consultoria',
    label: 'Consultoria, Jurídico & Contabilidade',
    shortLabel: 'Consultoria',
    description: 'Contratos, Propostas, Portfólio de clientes, Financeiro recorrente e NFS-e.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
  },
  beleza_bem_estar: {
    id: 'beleza_bem_estar',
    label: 'Beleza, Barbearia & Bem-Estar',
    shortLabel: 'Beleza / Bem-Estar',
    description: 'Agenda de horários, Clientes, Cobrança PIX/Cartão e controle financeiro.',
    showPmoc: false,
    showHvacKnowledgeBase: false,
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
    label: 'Serviços Gerais & Autônomos',
    shortLabel: 'Serviços Gerais',
    description: 'ERP enxuto para prestadores de serviços em geral (sem módulos exclusivos de HVAC).',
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
