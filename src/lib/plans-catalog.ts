export interface PlanCatalogItem {
  slug: 'starter' | 'pro' | 'enterprise';
  name: string;
  priceMonthlyCents: number | null;
  priceDisplay: string;
  periodDisplay: string;
  maxUsers: number | null;
  maxUsersDisplay: string;
  desc: string;
  highlight: boolean;
  items: string[];
}

/**
 * Fonte única de verdade para preços e limites de planos (novas vendas).
 * Vitrine (/plataforma), cadastro/super-admin e cobrança devem referenciar este catálogo.
 */
export const PLANS_CATALOG: PlanCatalogItem[] = [
  {
    slug: 'starter',
    name: 'Starter',
    priceMonthlyCents: 14900,
    priceDisplay: 'R$ 149',
    periodDisplay: '/mês',
    maxUsers: 2,
    maxUsersDisplay: 'Até 2 usuários',
    desc: 'Para autônomos, consultórios individuais e pequenas operações em estruturação.',
    highlight: false,
    items: [
      'Até 2 usuários com controle de acesso',
      'Portfólio de clientes + Dossiê e Pacotes',
      'Portal público de solicitações com sua marca',
      'Agenda, Fluxo de Caixa e PIX Direto Taxa Zero',
      'Exportação mensal em Excel para o contador',
    ],
  },
  {
    slug: 'pro',
    name: 'Profissional',
    priceMonthlyCents: 29900,
    priceDisplay: 'R$ 299',
    periodDisplay: '/mês',
    maxUsers: 8,
    maxUsersDisplay: 'Até 8 usuários',
    desc: 'Para empresas com equipe que buscam controle operacional e automações sob ativação.',
    highlight: true,
    items: [
      'Até 8 usuários (Admin, Comercial/Recepção e Equipe)',
      'Todos os módulos operacionais habilitados',
      'Relatório de repasse e comissões da equipe',
      'Integração Asaas (em homologação — requer conta e chave própria)',
      'NFS-e integrada (em homologação — requer certificado A1 e município compatível)',
      'Suporte prioritário direto no WhatsApp',
    ],
  },
  {
    slug: 'enterprise',
    name: 'Enterprise',
    priceMonthlyCents: null,
    priceDisplay: 'Sob consulta',
    periodDisplay: '',
    maxUsers: null,
    maxUsersDisplay: 'Capacidade definida na proposta',
    desc: 'Para operações consolidadas, múltiplas unidades ou domínio próprio, com preço e capacidade sob medida.',
    highlight: false,
    items: [
      'Preço e limite de usuários definidos na proposta comercial',
      'Múltiplas operações e implantação assistida',
      'Domínio próprio personalizado (app.suaempresa.com.br)',
      'Customizações e fluxos dedicados',
    ],
  },
];

export function getPlanCatalogBySlug(slug?: string | null): PlanCatalogItem | undefined {
  return PLANS_CATALOG.find((p) => p.slug === slug);
}
