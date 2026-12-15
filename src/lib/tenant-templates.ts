// =============================================================================
// TEMPLATES PRÉ-SETADOS DE PRODUTO (BLUEPRINTS END-TO-END POR VERTICAL)
// =============================================================================

import type { TenantModuleKey } from './modules';
import type { TenantSegment } from './segments';

export interface TenantTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  segment: TenantSegment;
  primaryColor: string;
  accentColor: string;
  modules: TenantModuleKey[];
  e2eSummary: string;
}

export const TENANT_TEMPLATES: TenantTemplate[] = [
  {
    id: 'educacao_reforco',
    name: 'Educação & Reforço Particular',
    badge: 'Aulas & Agenda',
    description: 'Ideal para professores particulares, reforço escolar, idiomas e mentorias.',
    segment: 'educacao',
    primaryColor: '#3B0764',
    accentColor: '#A855F7',
    modules: ['clientes', 'agenda', 'financeiro', 'trilhas_aprendizagem'],
    e2eSummary: 'Cadastro Aluno/Responsável → Agenda de Aulas → Trilhas & Revisão D+1 → Mensalidade/Pacote PIX',
  },
  {
    id: 'clinica_psicologia',
    name: 'Clínica de Psicologia & Terapias',
    badge: 'Saúde & Sessões',
    description: 'Ideal para psicólogos, terapeutas, nutricionistas e clínicas de atendimento recorrente.',
    segment: 'saude_estetica',
    primaryColor: '#064E3B',
    accentColor: '#10B981',
    modules: ['clientes', 'agenda', 'contratos', 'financeiro', 'trilhas_aprendizagem'],
    e2eSummary: 'Cadastro Paciente (CPF) → Agenda Sessões → Pacote Mensal PIX/Asaas → NFS-e (IR)',
  },
  {
    id: 'adega_delivery',
    name: 'Adega & Delivery (App / WhatsApp)',
    badge: 'Pedidos & Entrega',
    description: 'Ideal para adegas, conveniências e entregas locais com controle de estoque e rota.',
    segment: 'servicos_gerais',
    primaryColor: '#0F172A',
    accentColor: '#F59E0B',
    modules: ['clientes', 'comercial', 'estoque', 'agenda', 'ordens_servico', 'financeiro'],
    e2eSummary: 'Pedido WhatsApp → Estoque → Motoboy Link Sem Login (A Caminho/Entregue) → PIX Caixa',
  },
  {
    id: 'prestador_servicos',
    name: 'Prestador de Serviços (Elétrica / Reformas)',
    badge: 'Campo & OS',
    description: 'Ideal para eletricistas, encanadores, maridos de aluguel e manutenção predial.',
    segment: 'eletrica',
    primaryColor: '#7C2D12',
    accentColor: '#F97316',
    modules: ['clientes', 'comercial', 'agenda', 'ordens_servico', 'financeiro'],
    e2eSummary: 'Lead → Orçamento → Agenda → Campo Sem Login (Fotos + Assinatura + Laudo) → PIX + NFS-e',
  },
  {
    id: 'estetica_automotiva',
    name: 'Estética Automotiva & Detailing',
    badge: 'Antes/Depois + Ads',
    description: 'Ideal para estúdios de polimento, vitrificação, lavagem premium e funilaria.',
    segment: 'servicos_gerais',
    primaryColor: '#1E293B',
    accentColor: '#0EA5E9',
    modules: ['clientes', 'comercial', 'agenda', 'ordens_servico', 'marketing', 'financeiro'],
    e2eSummary: 'Anúncio Instagram → Orçamento → Box Agendado → Fotos Antes/Depois → PIX + NFS-e + ROAS',
  },
];
