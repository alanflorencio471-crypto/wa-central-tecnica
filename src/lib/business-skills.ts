// =============================================================================
// ORQUESTRADOR DE CONTEXTO & SKILLS POR NEGÓCIO (VERTICAL AI-FIRST SAAS)
// Cada segmento carrega automaticamente vocabulário, contexto de IA, categorias
// financeiras e textos públicos — sem duplicar telas nem código.
// =============================================================================

export interface BusinessSkill {
  id: string;
  name: string;
  labels: {
    customer: string;
    customers: string;
    portfolioTitle: string;
    order: string;
    orders: string;
    agendaTitle: string;
    professional: string;
    itemLabel: string;
    itemPlaceholder: string;
    publicFormSubtitle: string;
    publicServiceOptions: string[];
  };
  revenueCategories: string[];
  aiSystemPrompt: string;
}

const SKILLS: Record<string, BusinessSkill> = {
  climatizacao: {
    id: 'climatizacao',
    name: 'Climatização & Refrigeração (HVAC)',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Ordem de Serviço',
      orders: 'Ordens de Serviço',
      agendaTitle: 'Agenda & Escala',
      professional: 'Técnico',
      itemLabel: 'Equipamento / BTUs',
      itemPlaceholder: 'Ex: Split Inverter 12.000 BTUs — Daikin / LG',
      publicFormSubtitle: 'Solicite instalação, manutenção preventiva, higienização ou visita técnica.',
      publicServiceOptions: ['Instalação', 'Manutenção / Conserto', 'Higienização / Limpeza', 'PMOC / Contrato', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Técnicos / OS', 'Instalação', 'Contrato Corporativo', 'Contrato PMOC', 'Venda de Peças', 'Visita Técnica'],
    aiSystemPrompt: 'Você é o assistente especialista em Climatização e Refrigeração (HVAC). Ajude com diagnósticos técnicos, BTUs, carga térmica, PMOC, orçamentos e atendimento de campo.',
  },
  educacao: {
    id: 'educacao',
    name: 'Educação, Aulas Particulares & Reforço',
    labels: {
      customer: 'Aluno / Responsável',
      customers: 'Alunos & Responsáveis',
      portfolioTitle: 'Portfólio de Alunos',
      order: 'Aula / Pacote',
      orders: 'Aulas & Atendimentos',
      agendaTitle: 'Agenda de Aulas',
      professional: 'Professor(a)',
      itemLabel: 'Matéria / Série / Objetivo',
      itemPlaceholder: 'Ex: Matemática 7º ano — Preparatório prova / ETEC',
      publicFormSubtitle: 'Agende aulas particulares, reforço escolar ou mentoria personalizada.',
      publicServiceOptions: ['Reforço Escolar', 'Aula Particular Avulsa', 'Pacote Mensal', 'Preparatório Vestibular / ETEC', 'Mentoria / Idiomas'],
    },
    revenueCategories: ['Mensalidade / Pacote de Aulas', 'Aula Avulsa', 'Material Didático', 'Preparatório / Intensivo'],
    aiSystemPrompt: 'Você é o assistente de gestão para Educação e Aulas Particulares. Fale em linguagem acolhedora com pais e alunos, focando em horários de aula, evolução escolar, pacotes mensais e recibos/NFS-e.',
  },
  saude_estetica: {
    id: 'saude_estetica',
    name: 'Saúde, Psicologia, Clínicas & Terapias',
    labels: {
      customer: 'Paciente',
      customers: 'Pacientes',
      portfolioTitle: 'Portfólio de Pacientes',
      order: 'Sessão / Consulta',
      orders: 'Sessões & Atendimentos',
      agendaTitle: 'Agenda de Sessões',
      professional: 'Profissional',
      itemLabel: 'Modalidade / Observação',
      itemPlaceholder: 'Ex: Sessão Presencial ou Online — Reembolso Convênio',
      publicFormSubtitle: 'Solicite agendamento de consulta ou sessão presencial/online.',
      publicServiceOptions: ['Primeira Consulta / Avaliação', 'Sessão Presencial', 'Sessão Online', 'Pacote Mensal', 'Retorno'],
    },
    revenueCategories: ['Pacote Mensal Psicoterapia', 'Sessão Avulsa', 'Avaliação / Laudo', 'Convênio / Reembolso'],
    aiSystemPrompt: 'Você é o assistente de gestão para Clínicas de Saúde e Psicologia. Mantenha tom ético, reservado e acolhedor, auxiliando em agendamentos recorrentes, pacotes e emissão de NFS-e para reembolso/IR.',
  },
  adega_delivery: {
    id: 'adega_delivery',
    name: 'Adega & Delivery Rápido',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Pedido / Entrega',
      orders: 'Pedidos & Entregas',
      agendaTitle: 'Fila de Entregas',
      professional: 'Entregador',
      itemLabel: 'Itens / Combos do Pedido',
      itemPlaceholder: 'Ex: 2x Heineken Lata + 1x Gin Tanqueray + Gelo',
      publicFormSubtitle: 'Faça seu pedido de bebidas geladas e combos com entrega rápida.',
      publicServiceOptions: ['Combo Festa / Churrasco', 'Cervejas / Fardos', 'Destilados & Gelo', 'Vinhos & Espumantes', 'Pedido Personalizado'],
    },
    revenueCategories: ['Venda Delivery', 'Venda Balcão', 'Eventos / Encomendas', 'Taxa de Entrega'],
    aiSystemPrompt: 'Você é o assistente comercial de uma Adega Delivery. Seja ágil, direto e focado em confirmar itens, endereço de entrega, forma de pagamento PIX e status do entregador.',
  },
  estetica_automotiva: {
    id: 'estetica_automotiva',
    name: 'Estética Automotiva & Detailing',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes & Veículos',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Serviço no Box',
      orders: 'Serviços no Box',
      agendaTitle: 'Agenda de Boxes',
      professional: 'Especialista',
      itemLabel: 'Veículo / Modelo / Ano',
      itemPlaceholder: 'Ex: Jeep Compass 2024 — Preto',
      publicFormSubtitle: 'Solicite orçamento ou agende seu horário para polimento, vitrificação ou higienização.',
      publicServiceOptions: ['Lavagem Detalhada', 'Polimento Técnico', 'Vitrificação Cerâmica', 'Higienização Interna', 'Pacote Completo'],
    },
    revenueCategories: ['Vitrificação / Polimento', 'Higienização Interna', 'Lavagem Premium', 'Venda de Produtos'],
    aiSystemPrompt: 'Você é o assistente de um Estúdio de Estética Automotiva. Valorize o cuidado com o veículo, fotos Antes/Depois no box, tempo de entrega e garantia dos serviços.',
  },
  eletrica: {
    id: 'eletrica',
    name: 'Elétrica & Automação',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Ordem de Serviço',
      orders: 'Ordens de Serviço',
      agendaTitle: 'Agenda & Escala',
      professional: 'Eletricista',
      itemLabel: 'Serviço / Quadro / Carga',
      itemPlaceholder: 'Ex: Quadro trifásico 220V, tomadas, iluminação LED',
      publicFormSubtitle: 'Solicite orçamento ou atendimento elétrico residencial, comercial ou predial.',
      publicServiceOptions: ['Instalação Elétrica', 'Manutenção / Curto', 'Quadro de Distribuição', 'Iluminação / LED', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Elétricos / OS', 'Instalação / Obra', 'Contrato Manutenção', 'Materiais Elétricos'],
    aiSystemPrompt: 'Você é o assistente técnico para Elétrica e Automação (NBR 5410 / NR-10). Auxilie em orçamentos, laudos, agendamentos e atendimento em campo.',
  },
  consultoria: {
    id: 'consultoria',
    name: 'Consultoria, Jurídico & Contabilidade',
    labels: {
      customer: 'Cliente / Empresa',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Demanda / Projeto',
      orders: 'Demandas & Projetos',
      agendaTitle: 'Agenda de Reuniões',
      professional: 'Consultor(a)',
      itemLabel: 'Assunto / Escopo',
      itemPlaceholder: 'Ex: Planejamento tributário, revisão contratual',
      publicFormSubtitle: 'Agende uma reunião ou solicite proposta de consultoria.',
      publicServiceOptions: ['Reunião de Diagnóstico', 'Consultoria Mensal', 'Projeto Pontual', 'Parecer / Revisão'],
    },
    revenueCategories: ['Honorários Mensais', 'Consultoria Pontual', 'Projeto / Parecer', 'Êxito'],
    aiSystemPrompt: 'Você é o assistente executivo para Consultoria e Serviços Profissionais. Mantenha comunicação formal, objetiva e orientada a contratos, entregas e faturamento recorrente.',
  },
  beleza_bem_estar: {
    id: 'beleza_bem_estar',
    name: 'Beleza, Barbearia & Bem-Estar',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Atendimento',
      orders: 'Atendimentos',
      agendaTitle: 'Agenda de Horários',
      professional: 'Profissional',
      itemLabel: 'Procedimento desejado',
      itemPlaceholder: 'Ex: Corte + Barba, Coloração, Massagem',
      publicFormSubtitle: 'Agende seu horário com praticidade e confirmação pelo WhatsApp.',
      publicServiceOptions: ['Agendamento Avulso', 'Combo / Pacote', 'Avaliação'],
    },
    revenueCategories: ['Atendimentos', 'Pacotes / Assinaturas', 'Produtos'],
    aiSystemPrompt: 'Você é o assistente de atendimento para Beleza e Bem-Estar. Seja simpático, rápido para confirmar horários, pacotes e pagamento via PIX.',
  },
  servicos_gerais: {
    id: 'servicos_gerais',
    name: 'Serviços Gerais & Prestadores',
    labels: {
      customer: 'Cliente',
      customers: 'Clientes',
      portfolioTitle: 'Portfólio de Clientes',
      order: 'Atendimento / OS',
      orders: 'Atendimentos & OS',
      agendaTitle: 'Agenda & Escala',
      professional: 'Responsável',
      itemLabel: 'Descrição do Serviço',
      itemPlaceholder: 'Descreva o que você precisa...',
      publicFormSubtitle: 'Solicite um orçamento ou agende seu atendimento online.',
      publicServiceOptions: ['Orçamento', 'Agendamento de Serviço', 'Manutenção', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Prestados', 'Contratos / Mensalidades', 'Venda de Materiais', 'Outros'],
    aiSystemPrompt: 'Você é o assistente operacional da empresa. Ajude a organizar clientes, agendamentos, execução de serviços, cobranças PIX e emissão de NFS-e.',
  },
};

/**
 * Orquestrador Central: resolve a Skill de Negócio ideal a partir do segmento
 * e (opcionalmente) do slug da empresa (para sub-nichos como Adega ou Estética Automotiva).
 */
export function getBusinessSkill(segment?: string | null, slug?: string | null): BusinessSkill {
  const s = (slug || '').toLowerCase();
  if (s.includes('adega') || s.includes('delivery') || s.includes('bebida')) {
    return SKILLS.adega_delivery;
  }
  if (s.includes('estetica-automotiva') || s.includes('detail') || s.includes('brilho')) {
    return SKILLS.estetica_automotiva;
  }
  if (segment && segment in SKILLS) {
    return SKILLS[segment];
  }
  return SKILLS.servicos_gerais;
}
