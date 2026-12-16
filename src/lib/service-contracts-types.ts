// =============================================================================
// TIPOS E HELPERS PUROS (CLIENT-SAFE): MOTOR CORPORATIVO DE CONTRATOS (v2.0)
// =============================================================================

export type ContractRelationship = 'direto_b2b' | 'b2c' | 'subcontratacao_b2b2b';

export type ContractTemplateId =
  | 'cag_filtros'
  | 'preventiva_corporativa'
  | 'plantao_sla'
  | 'instalacao_corporativa'
  | 'personalizado';

export type ContractFrequency =
  | 'mensal'
  | 'quinzenal'
  | 'bimestral'
  | 'trimestral'
  | 'semestral'
  | 'sob_demanda'
  | 'unico';

export type ContractStatus =
  | 'rascunho'
  | 'em_revisao'
  | 'aprovado_assinatura'
  | 'assinado'
  | 'ativo'
  | 'pausado'
  | 'encerrado';

export type AssetCategory =
  | 'filtro_y'
  | 'bomba_flangeada'
  | 'chiller'
  | 'fancoil_uta'
  | 'split_cassete'
  | 'vrf_vrv'
  | 'torre_exaustao'
  | 'outro';

export type AccessType = 'piso' | 'escada' | 'altura_nr35';
export type FilterCheckStatus = 'pendente' | 'limpo_ok' | 'anomalia_bloqueado';

export type ClauseCategory =
  | 'financeira'
  | 'comercial'
  | 'operacional'
  | 'tecnica'
  | 'trabalhista_sst'
  | 'juridica';

export type ClauseLegalStatus =
  | 'padrao_sistema'
  | 'revisao_juridica_recomendada'
  | 'aprovada_juridico';

export type ValidationSeverity = 'CRITICO' | 'ALTO' | 'ATENCAO' | 'INFORMATIVO';

export const CLAUSE_CATEGORY_LABELS: Record<ClauseCategory, string> = {
  financeira: 'A. Proteção Financeira',
  comercial: 'B. Proteção Comercial & Escopo',
  operacional: 'C. Proteção Operacional',
  tecnica: 'D. Responsabilidade Técnica & Aceite',
  trabalhista_sst: 'E. Trabalhista & Segurança (SST)',
  juridica: 'F. Jurídica & Institucional',
};

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  filtro_y: 'Filtro Y (Água Gelada)',
  bomba_flangeada: 'Bomba / Filtro Flangeado',
  chiller: 'Chiller',
  fancoil_uta: 'Fancoil / UTA',
  split_cassete: 'Split / Cassete / Piso-Teto',
  vrf_vrv: 'Sistema VRF / VRV',
  torre_exaustao: 'Torre / Exaustão / Ventilação',
  outro: 'Outro Equipamento / Ponto',
};

export const FREQUENCY_LABELS: Record<ContractFrequency, string> = {
  mensal: 'Mensal',
  quinzenal: 'Quinzenal',
  bimestral: 'Bimestral',
  trimestral: 'Trimestral',
  semestral: 'Semestral',
  sob_demanda: 'Sob Demanda / Plantão',
  unico: 'Execução Única / Obra',
};

export const TEMPLATE_META: Record<
  ContractTemplateId,
  {
    name: string;
    badge: string;
    description: string;
    defaultTitle: string;
    defaultRelationship: ContractRelationship;
    version: string;
  }
> = {
  cag_filtros: {
    name: 'CAG / Filtros de Água Gelada (Subcontratação)',
    badge: 'Água Gelada / CAG',
    description: 'Limpeza mensal de filtros Y, bombas flangeadas e chillers com cláusulas de proteção (não é PMOC).',
    defaultTitle: 'Manutenção Preventiva Mensal de Filtros de Água Gelada (CAG)',
    defaultRelationship: 'subcontratacao_b2b2b',
    version: '2.0.0',
  },
  preventiva_corporativa: {
    name: 'Preventiva Corporativa (Splits / VRF / Fancoils)',
    badge: 'B2B Recorrente',
    description: 'Manutenção preventiva periódica de climatização corporativa sem vínculo de PMOC sanitário.',
    defaultTitle: 'Contrato de Manutenção Preventiva Corporativa de Climatização',
    defaultRelationship: 'direto_b2b',
    version: '2.0.0',
  },
  plantao_sla: {
    name: 'Plantão Técnico / Cobertura de SLA',
    badge: 'SLA & Corretivas',
    description: 'Cobertura de chamados prioritários, inspeções programadas e tempo de resposta garantido.',
    defaultTitle: 'Contrato de Cobertura Técnica, Plantão e Atendimento SLA',
    defaultRelationship: 'direto_b2b',
    version: '2.0.0',
  },
  instalacao_corporativa: {
    name: 'Instalação / Obra Corporativa HVAC',
    badge: 'Projeto / Obra',
    description: 'Execução de instalação, infraestrutura frigorígena ou retrofit com medição por etapa.',
    defaultTitle: 'Contrato de Execução e Instalação de Sistema de Climatização',
    defaultRelationship: 'direto_b2b',
    version: '2.0.0',
  },
  personalizado: {
    name: 'Contrato Corporativo em Branco (Personalizado)',
    badge: 'Livre',
    description: 'Monte do zero qualquer escopo de HVAC, exaustão, câmara fria ou facilities.',
    defaultTitle: 'Contrato de Prestação de Serviços Técnicos Recorrentes',
    defaultRelationship: 'direto_b2b',
    version: '2.0.0',
  },
};

export interface ContractClause {
  id: string;
  code?: string;
  category?: ClauseCategory;
  purpose?: string;
  title: string;
  body: string;
  enabled?: boolean;
  version?: string;
  legal_status?: ClauseLegalStatus;
}

export interface FilterPoint {
  tag: string;
  category: AssetCategory;
  label: string;
  location: string;
  access_type: AccessType;
  diameter?: string;
  notes?: string;
}

export interface FilterCheckRecord {
  status: FilterCheckStatus;
  checked_at?: string;
  technician_name?: string;
  notes?: string;
  photo_url?: string;
}

export interface ContractVisit {
  id: string;
  date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time: string; // HH:mm
  hours: number;
  technicians: string;
  notes?: string;
}

export interface MonthlyCycleData {
  month: string; // YYYY-MM
  checks: Record<string, FilterCheckRecord>;
  visits: ContractVisit[];
  summary_notes?: string;
  closed_at?: string;
}

export interface SstDocument {
  id: string;
  owner_group: 'Empresa' | 'Técnico 1' | 'Técnico 2';
  owner_name?: string;
  doc_name: string;
  status: 'ok' | 'pendente' | 'vencendo' | 'vencido';
  expires_at?: string; // YYYY-MM-DD
  notes?: string;
}

export interface ValidationException {
  issue_id: string;
  justification: string;
  approved_by: string;
  approved_at: string;
}

export interface ContractVersionSnapshot {
  version: number;
  template_version: string;
  saved_at: string;
  saved_by: string;
  summary: string;
  monthly_amount: number;
  scope_count: number;
  clauses_count: number;
  status: ContractStatus;
  clauses: ContractClause[];
}

export interface ContractAuditEntry {
  id: string;
  timestamp: string;
  user_name: string;
  action: string;
  description: string;
}

export interface ServiceContract {
  id: string;
  tenant_id?: string;
  contract_number: string;
  title: string;
  contract_type: 'subcontratacao_cag' | 'manutencao_corporativa' | 'outro';
  relationship_mode?: ContractRelationship;
  template_id?: ContractTemplateId;
  template_version?: string;
  frequency?: ContractFrequency;
  status: ContractStatus;

  // Versionamento e Imutabilidade
  version?: number;
  is_locked?: boolean;
  signed_at?: string | null;
  signed_by?: string | null;
  versions?: ContractVersionSnapshot[];
  audit_trail?: ContractAuditEntry[];
  validation_exceptions?: ValidationException[];

  // Contratante (ou Parceira na Subcontratação)
  partner_name: string;
  partner_cnpj?: string;
  partner_contact?: string;
  partner_phone?: string;
  partner_email?: string;
  partner_address?: string;

  // Cliente Final / Local de Execução
  end_client_name: string;
  end_client_unit?: string;
  end_client_address?: string;
  end_client_city?: string;
  end_client_is_intervening?: boolean; // true somente se o cliente final assinar como interveniente anuente

  // Condições Comerciais, Financeiras e Inadimplência
  monthly_amount: number;
  payment_terms: string;
  payment_due_day?: number;
  late_fee_pct?: number; // ex.: 2%
  monthly_interest_pct?: number; // ex.: 1% a.m.
  suspension_days?: number; // ex.: 10 dias de atraso
  acceptance_days?: number; // ex.: 5 dias úteis para contestação do relatório
  forum_city?: string; // ex.: Indaiatuba/SP ou Campinas/SP
  requires_nf: boolean;
  duration_months: number;
  adjustment_index: string;
  notice_days: number;
  review_60_days: boolean;
  execution_window: string;
  monthly_hours_cap: number;
  additional_hour_rate?: number;
  parts_responsibility: string;
  start_date?: string | null;

  clauses: ContractClause[];
  scope_items: FilterPoint[];
  monthly_cycles: Record<string, MonthlyCycleData>;
  sst_docs: SstDocument[];
  notes?: string;
  share_token: string;
  created_at: string;
  updated_at?: string;
}

export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
