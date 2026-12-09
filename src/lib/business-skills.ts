// =============================================================================
// ORQUESTRADOR DE CONTEXTO & SKILLS POR NEGÓCIO (VERTICAL AI-FIRST SAAS)
// Fonte única de verdade para vocabulário, categorias financeiras, placeholders,
// rótulos de formulários e prompts de IA por segmento.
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
    professionals: string;
    itemLabel: string;
    itemPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    additionalPlaceholder: string;
    publicFormSubtitle: string;
    publicServiceOptions: string[];
  };
  revenueCategories: string[];
  expenseCategories: string[];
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
      professionals: 'Técnicos',
      itemLabel: 'Equipamento / BTUs',
      itemPlaceholder: 'Ex: Split Inverter 12.000 BTUs — Daikin / LG',
      notesLabel: 'Observações / Equipamentos',
      notesPlaceholder: 'Contato interno, horários de atendimento, máquinas instaladas...',
      additionalPlaceholder: 'Ex: Troca de capacitor 35uF + 2m de cobre extra',
      publicFormSubtitle: 'Solicite instalação, manutenção preventiva, higienização ou visita técnica.',
      publicServiceOptions: ['Instalação', 'Manutenção / Conserto', 'Higienização / Limpeza', 'PMOC / Contrato', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Técnicos / OS', 'Instalação', 'Contrato Corporativo', 'Contrato PMOC', 'Venda de Peças / Equipamentos', 'Visita Técnica', 'Outras Receitas'],
    expenseCategories: ['Tráfego Pago / Google & Meta Ads (Reembolso)', 'Repasse de Participação / Comissão', 'Peças e Insumos (Gás, Cobre, Filtros)', 'Combustível e Deslocamento', 'Ferramentas e Equipamentos', 'Mão de Obra / Terceiros', 'Impostos e NF', 'Aluguel / Escritório / Fixo', 'Marketing / Software', 'Outras Despesas'],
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
      professionals: 'Professores',
      itemLabel: 'Matéria / Série / Objetivo',
      itemPlaceholder: 'Ex: Matemática 7º ano — Preparatório prova / ETEC',
      notesLabel: 'Perfil Pedagógico / Matérias',
      notesPlaceholder: 'Série, escola, matérias de foco, horários preferidos dos pais...',
      additionalPlaceholder: 'Ex: Aula extra de revisão pré-prova ou apostila impressa',
      publicFormSubtitle: 'Agende aulas particulares, reforço escolar ou mentoria personalizada.',
      publicServiceOptions: ['Reforço Escolar', 'Aula Particular Avulsa', 'Pacote Mensal', 'Preparatório Vestibular / ETEC', 'Mentoria / Idiomas'],
    },
    revenueCategories: ['Mensalidade / Pacote de Aulas', 'Aula Avulsa', 'Material Didático', 'Preparatório / Intensivo', 'Outras Receitas'],
    expenseCategories: ['Material Didático / Impressões', 'Aluguel / Sala de Aula', 'Internet / Plataformas de Ensino', 'Marketing / Divulgação', 'Impostos / DAS MEI', 'Transporte / Deslocamento', 'Outras Despesas'],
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
      professionals: 'Profissionais',
      itemLabel: 'Modalidade / Observação',
      itemPlaceholder: 'Ex: Sessão Presencial ou Online — Reembolso Convênio',
      notesLabel: 'Observações Administrativas / Convênio',
      notesPlaceholder: 'Modalidade (presencial/online), frequência semanal, pedido de NF p/ reembolso...',
      additionalPlaceholder: 'Ex: Sessão extra, relatório/laudo ou avaliação complementar',
      publicFormSubtitle: 'Solicite agendamento de consulta ou sessão presencial/online.',
      publicServiceOptions: ['Primeira Consulta / Avaliação', 'Sessão Presencial', 'Sessão Online', 'Pacote Mensal', 'Retorno'],
    },
    revenueCategories: ['Pacote Mensal Psicoterapia', 'Sessão Avulsa', 'Avaliação / Laudo', 'Convênio / Reembolso', 'Outras Receitas'],
    expenseCategories: ['Aluguel / Sublocação Consultório', 'Plataforma de Atendimento Online', 'Supervisão / Formação Continuada', 'Anuidade Conselho (CRP/CRM)', 'Marketing / Site', 'Impostos e NF', 'Outras Despesas'],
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
      professionals: 'Entregadores',
      itemLabel: 'Itens / Combos do Pedido',
      itemPlaceholder: 'Ex: 2x Heineken Lata + 1x Gin Tanqueray + Gelo',
      notesLabel: 'Preferências / Endereço de Entrega',
      notesPlaceholder: 'Condomínio, portaria, bebidas favoritas, observações de entrega...',
      additionalPlaceholder: 'Ex: Gelo extra, copos descartáveis ou taxa de entrega adicional',
      publicFormSubtitle: 'Faça seu pedido de bebidas geladas e combos com entrega rápida.',
      publicServiceOptions: ['Combo Festa / Churrasco', 'Cervejas / Fardos', 'Destilados & Gelo', 'Vinhos & Espumantes', 'Pedido Personalizado'],
    },
    revenueCategories: ['Venda Delivery', 'Venda Balcão', 'Eventos / Encomendas', 'Taxa de Entrega', 'Outras Receitas'],
    expenseCategories: ['Reposição de Estoque (Bebidas)', 'Gelo / Embalagens / Copos', 'Repasse Entregadores / Motoboy', 'Energia / Freezers', 'Aluguel / Ponto Comercial', 'Marketing / Tráfego Pago', 'Impostos e NF', 'Outras Despesas'],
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
      professionals: 'Especialistas',
      itemLabel: 'Veículo / Modelo / Ano',
      itemPlaceholder: 'Ex: Jeep Compass 2024 — Preto',
      notesLabel: 'Veículo / Placa / Histórico',
      notesPlaceholder: 'Modelo, placa, cor, serviços anteriores (vitrificação, polimento)...',
      additionalPlaceholder: 'Ex: Revitalização de faróis ou higienização de ar-condicionado automotivo',
      publicFormSubtitle: 'Solicite orçamento ou agende seu horário para polimento, vitrificação ou higienização.',
      publicServiceOptions: ['Lavagem Detalhada', 'Polimento Técnico', 'Vitrificação Cerâmica', 'Higienização Interna', 'Pacote Completo'],
    },
    revenueCategories: ['Vitrificação / Polimento', 'Higienização Interna', 'Lavagem Premium', 'Venda de Produtos', 'Outras Receitas'],
    expenseCategories: ['Produtos Químicos / Vitrificadores / Ceras', 'Água / Energia / Insumos', 'Aluguel do Galpão / Box', 'Mão de Obra / Comissão', 'Marketing / Instagram Ads', 'Impostos e NF', 'Outras Despesas'],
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
      professionals: 'Eletricistas',
      itemLabel: 'Serviço / Quadro / Carga',
      itemPlaceholder: 'Ex: Quadro trifásico 220V, tomadas, iluminação LED',
      notesLabel: 'Observações Técnicas / Instalações',
      notesPlaceholder: 'Tipo de rede (monofásica/trifásica), quadros, horários permitidos...',
      additionalPlaceholder: 'Ex: Disjuntor DIN 40A + 15m de cabo 6mm extra',
      publicFormSubtitle: 'Solicite orçamento ou atendimento elétrico residencial, comercial ou predial.',
      publicServiceOptions: ['Instalação Elétrica', 'Manutenção / Curto', 'Quadro de Distribuição', 'Iluminação / LED', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Elétricos / OS', 'Instalação / Obra', 'Contrato Manutenção', 'Materiais Elétricos', 'Outras Receitas'],
    expenseCategories: ['Cabos, Disjuntores e Materiais Elétricos', 'Combustível e Deslocamento', 'Ferramentas e EPIs', 'Mão de Obra / Ajudante', 'Marketing / Anúncios', 'Impostos e NF', 'Outras Despesas'],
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
      professionals: 'Consultores',
      itemLabel: 'Assunto / Escopo',
      itemPlaceholder: 'Ex: Planejamento tributário, revisão contratual',
      notesLabel: 'Observações / Contrato',
      notesPlaceholder: 'Contato principal, regime tributário, escopo contratado...',
      additionalPlaceholder: 'Ex: Parecer complementar ou hora técnica adicional',
      publicFormSubtitle: 'Agende uma reunião ou solicite proposta de consultoria.',
      publicServiceOptions: ['Reunião de Diagnóstico', 'Consultoria Mensal', 'Projeto Pontual', 'Parecer / Revisão'],
    },
    revenueCategories: ['Honorários Mensais', 'Consultoria Pontual', 'Projeto / Parecer', 'Êxito', 'Outras Receitas'],
    expenseCategories: ['Softwares / Sistemas', 'Aluguel / Escritório', 'Terceiros / Parceiros', 'Marketing', 'Impostos e NF', 'Outras Despesas'],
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
      professionals: 'Profissionais',
      itemLabel: 'Procedimento desejado',
      itemPlaceholder: 'Ex: Corte + Barba, Coloração, Massagem',
      notesLabel: 'Preferências do Cliente',
      notesPlaceholder: 'Alergias, preferências de corte/cor, horários habituais...',
      additionalPlaceholder: 'Ex: Hidratação extra ou produto finalizado',
      publicFormSubtitle: 'Agende seu horário com praticidade e confirmação pelo WhatsApp.',
      publicServiceOptions: ['Agendamento Avulso', 'Combo / Pacote', 'Avaliação'],
    },
    revenueCategories: ['Atendimentos', 'Pacotes / Assinaturas', 'Venda de Produtos', 'Outras Receitas'],
    expenseCategories: ['Cosméticos e Produtos', 'Aluguel / Cadeira', 'Comissões', 'Marketing / Instagram', 'Impostos / MEI', 'Outras Despesas'],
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
      professionals: 'Responsáveis',
      itemLabel: 'Descrição do Serviço',
      itemPlaceholder: 'Descreva o que você precisa...',
      notesLabel: 'Observações',
      notesPlaceholder: 'Detalhes importantes sobre o cliente ou local...',
      additionalPlaceholder: 'Ex: Serviço adicional ou material extra',
      publicFormSubtitle: 'Solicite um orçamento ou agende seu atendimento online.',
      publicServiceOptions: ['Orçamento', 'Agendamento de Serviço', 'Manutenção', 'Visita Técnica'],
    },
    revenueCategories: ['Serviços Prestados', 'Contratos / Mensalidades', 'Venda de Materiais', 'Outras Receitas'],
    expenseCategories: ['Materiais e Insumos', 'Combustível e Deslocamento', 'Ferramentas', 'Mão de Obra / Terceiros', 'Marketing', 'Impostos e NF', 'Outras Despesas'],
    aiSystemPrompt: 'Você é o assistente operacional da empresa. Ajude a organizar clientes, agendamentos, execução de serviços, cobranças PIX e emissão de NFS-e.',
  },
};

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
