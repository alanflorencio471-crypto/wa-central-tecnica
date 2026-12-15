// =============================================================================
// MÓDULOS CONFIGURÁVEIS POR EMPRESA (FEATURE FLAGS MULTI-TENANT)
// =============================================================================

export type TenantModuleKey =
  | 'comercial'
  | 'marketing'
  | 'agenda'
  | 'ordens_servico'
  | 'financeiro'
  | 'clientes'
  | 'contratos'
  | 'estoque'
  | 'base_tecnica'
  | 'trilhas_aprendizagem';

export interface TenantModuleDef {
  key: TenantModuleKey;
  label: string;
  description: string;
}

export const TENANT_MODULES: TenantModuleDef[] = [
  { key: 'clientes', label: 'Portfólio de Clientes', description: 'Cadastro, CPF/CNPJ, histórico e faturamento por cliente' },
  { key: 'agenda', label: 'Agenda & Escala', description: 'Agendamentos, períodos e alocação de equipe' },
  { key: 'ordens_servico', label: 'Ordens de Serviço & Campo', description: 'Execução em campo, fotos antes/depois e assinatura' },
  { key: 'financeiro', label: 'Financeiro, Cobranças & NFS-e', description: 'Fluxo de caixa, PIX/Asaas e emissão de Nota Fiscal' },
  { key: 'comercial', label: 'Comercial & Orçamentos', description: 'Propostas, funil de vendas e tabela de preços' },
  { key: 'marketing', label: 'Marketing & Campanhas', description: 'Google Ads, Meta Ads e ROI/ROAS' },
  { key: 'contratos', label: 'Contratos Corporativos / PMOC', description: 'Contratos recorrentes e gestão de PMOC' },
  { key: 'estoque', label: 'Estoque & Van', description: 'Controle de insumos e peças' },
  { key: 'base_tecnica', label: 'Base Técnica & IA', description: 'Manuais, códigos de erro, scanner e IA técnica' },
  { key: 'trilhas_aprendizagem', label: 'Trilhas & Acompanhamento Familiar', description: 'Missões nos 4 formatos, Truques de Aprendizagem, Revisão D+1 e Relatório observacional' },
];

export const ALL_MODULE_KEYS: TenantModuleKey[] = TENANT_MODULES.map((m) => m.key);

export const MODULE_PRESETS: { id: string; label: string; modules: TenantModuleKey[] }[] = [
  {
    id: 'completo',
    label: 'Completo (Todos os módulos)',
    modules: ALL_MODULE_KEYS,
  },
  {
    id: 'agenda_financeiro_nfse',
    label: 'Agenda + Recebimentos + NFS-e + Clientes',
    modules: ['clientes', 'agenda', 'financeiro'],
  },
  {
    id: 'operacao_completa',
    label: 'Operação + Financeiro + Clientes',
    modules: ['clientes', 'agenda', 'ordens_servico', 'financeiro'],
  },
];

/**
 * Verifica se um módulo está habilitado para o tenant.
 * Se `enabledModules` for null/undefined (empresas antigas antes da flag), libera todos por padrão.
 */
export function isModuleEnabled(
  enabledModules: string[] | null | undefined,
  key: TenantModuleKey
): boolean {
  if (!Array.isArray(enabledModules) || enabledModules.length === 0) return true;
  return enabledModules.includes(key);
}
