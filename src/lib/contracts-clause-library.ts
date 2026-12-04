// =============================================================================
// BIBLIOTECA CENTRAL DE CLÁUSULAS & PROTEÇÕES EMPRESARIAIS (v2.0)
// =============================================================================
// Organizada nas 6 categorias obrigatórias (A–F), com seleção inteligente por
// modalidade (B2B, B2C, Subcontratação B2B2B) e interpolação dinâmica de campos.
// =============================================================================

import type {
  ClauseCategory,
  ClauseLegalStatus,
  ContractClause,
  ContractRelationship,
  ContractTemplateId,
  ServiceContract,
} from './service-contracts-types';
import { ASSET_CATEGORY_LABELS, FREQUENCY_LABELS } from './service-contracts-types';

export interface LibraryClauseDefinition {
  code: string;
  category: ClauseCategory;
  title: string;
  purpose: string;
  applicable_templates: ContractTemplateId[] | ['all'];
  applicable_relationships: ContractRelationship[] | ['all'];
  conditions: string;
  dynamic_fields: string[];
  version: string;
  legal_status: ClauseLegalStatus;
  default_body: string;
}

export const CLAUSE_LIBRARY_VERSION = '2.0.0';

export const CENTRAL_CLAUSE_LIBRARY: LibraryClauseDefinition[] = [
  // ===========================================================================
  // B. PROTEÇÃO COMERCIAL & ESCOPO
  // ===========================================================================
  {
    code: 'com_objeto_escopo',
    category: 'comercial',
    title: 'Objeto e Escopo Fechado (Não constitui PMOC)',
    purpose: 'Delimita exatamente os pontos contratados e afasta responsabilidade sanitária de PMOC quando não contratado.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todo contrato de manutenção corporativa ou subcontratação.',
    dynamic_fields: ['frequency_label', 'total_points', 'scope_breakdown', 'end_client_name'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'O presente instrumento tem por objeto exclusivamente a execução de 1 (um) ciclo {{frequency_label}} de manutenção preventiva nos {{total_points}} pontos/equipamentos individualizados no Anexo I ({{scope_breakdown}}), instalados nas dependências de {{end_client_name}}. Este contrato NÃO constitui PMOC (Lei Federal nº 13.589/2018 e Portaria MS nº 3.523/1998), não englobando responsabilidade técnica sobre qualidade do ar interior, manutenção geral de equipamentos não listados ou chamados corretivos emergenciais.',
  },
  {
    code: 'com_exclusoes_pecas',
    category: 'comercial',
    title: 'Prestação Exclusiva de Mão de Obra — Materiais e Peças',
    purpose: 'Deixa objetivo e direto que o escopo é exclusivamente mão de obra e que todo material/peça é por conta da Contratante.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória para evitar absorção indevida de custos de peças e materiais.',
    dynamic_fields: [],
    version: '2.1',
    legal_status: 'padrao_sistema',
    default_body:
      'O presente contrato compreende exclusivamente a prestação de serviços de mão de obra técnica especializada, ferramental padrão e deslocamento operacional. Todo e qualquer material, insumo específico ou peça de reposição necessário à execução dos serviços ou a eventuais reparos corretivos será integralmente custeado e fornecido pela CONTRATANTE.',
  },
  {
    code: 'com_adicionais',
    category: 'comercial',
    title: 'Serviços Adicionais, Alteração de Escopo e Autorização Prévia',
    purpose: 'Impede execução de extras sem aprovação escrita da Contratante ("efeito já que está aí").',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos corporativos.',
    dynamic_fields: [],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Qualquer atividade fora do escopo descrito na Cláusula de Objeto, inclusão de novos pontos/equipamentos ou intervenção corretiva identificada em campo dependerá de orçamento complementar e autorização prévia por escrito (e-mail ou meio eletrônico oficial) da CONTRATANTE antes de sua execução. A CONTRATADA não assume obrigações baseadas em informações incompletas ou imprecisas fornecidas antes da vistoria técnica.',
  },

  // ===========================================================================
  // A. PROTEÇÃO FINANCEIRA
  // ===========================================================================
  {
    code: 'fin_preco_pagamento',
    category: 'financeira',
    title: 'Preço, Faturamento, Nota Fiscal e Vencimento',
    purpose: 'Define valor exato, emissão de NF, prazo de pagamento e dia de vencimento.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos.',
    dynamic_fields: ['monthly_amount_brl', 'frequency_label', 'payment_terms', 'nf_rule'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Pelos serviços objeto deste contrato, a CONTRATANTE pagará à CONTRATADA o valor fixo de {{monthly_amount_brl}} por ciclo ({{frequency_label}}). Condições de pagamento e vencimento: {{payment_terms}}. Faturamento: {{nf_rule}}. Eventuais retenções tributárias obrigatórias por lei deverão ser formalmente comprovadas mediante envio dos respectivos comprovantes de recolhimento.',
  },
  {
    code: 'fin_subcontract_independence',
    category: 'financeira',
    title: 'Autonomia de Pagamento na Subcontratação (Vedação a Repasse Condicionado)',
    purpose: 'Impede que a contratante parceira atrase ou condicione o pagamento da W.A. ao recebimento junto ao cliente final.',
    applicable_templates: ['all'],
    applicable_relationships: ['subcontratacao_b2b2b'],
    conditions: 'CRÍTICA em qualquer contrato de subcontratação B2B2B.',
    dynamic_fields: [],
    version: '2.1',
    legal_status: 'revisao_juridica_recomendada',
    default_body:
      'A obrigação de pagamento pelos serviços regularmente executados é de responsabilidade direta, autônoma e integral da CONTRATANTE, não ficando condicionada, vinculada ou subordinada ao faturamento, medição interna ou efetivo recebimento de valores junto ao CLIENTE FINAL.',
  },
  {
    code: 'fin_inadimplencia',
    category: 'financeira',
    title: 'Inadimplência — Multa, Juros de Mora e Correção Monetária',
    purpose: 'Protege o fluxo de caixa contra atrasos de pagamento.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos.',
    dynamic_fields: ['late_fee_pct', 'monthly_interest_pct', 'adjustment_index'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'O atraso no pagamento de qualquer parcela sujeitará a CONTRATANTE, independentemente de notificação prévia, à multa moratória de {{late_fee_pct}}% (por cento) sobre o valor em aberto, acrescida de juros de mora de {{monthly_interest_pct}}% ao mês calculados pro rata die e correção monetária acumulada pelo índice {{adjustment_index}} até a data da efetiva liquidação.',
  },
  {
    code: 'fin_suspensao',
    category: 'financeira',
    title: 'Suspensão Imediata dos Serviços por Inadimplência e Retomada',
    purpose: 'Autoriza suspender execuções imediatamente após atraso no pagamento sem configurar descumprimento.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Recomendada para todos os contratos recorrentes.',
    dynamic_fields: [],
    version: '2.1',
    legal_status: 'padrao_sistema',
    default_body:
      'Constatado o atraso no pagamento de qualquer parcela vencida conforme o prazo contratado, a CONTRATADA poderá suspender imediatamente a execução dos serviços mediante comunicação formal, sem que tal medida configure inadimplemento contratual ou enseje qualquer penalidade. A retomada ocorrerá após a quitação integral dos débitos e novo agendamento conforme disponibilidade operacional.',
  },
  {
    code: 'fin_reajuste',
    category: 'financeira',
    title: 'Prazo Contratual, Revisão Pós-60 Dias e Reajuste Anual',
    purpose: 'Garante equilíbrio econômico em contratos longos e revisão após validação de campo.',
    applicable_templates: ['cag_filtros', 'preventiva_corporativa', 'plantao_sla', 'personalizado'],
    applicable_relationships: ['all'],
    conditions: 'Aplicável a contratos recorrentes.',
    dynamic_fields: ['duration_months', 'adjustment_index'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'O presente contrato vigorará pelo prazo de {{duration_months}} meses a contar da data de início, renovável por acordo entre as partes. O valor mensal será reajustado a cada período de 12 (doze) meses pela variação positiva acumulada do índice {{adjustment_index}} (ou índice substitutivo oficial). As partes preveem ainda revisão operacional conjunta após os primeiros 60 (sessenta) dias caso o tempo real de execução ou condições de acesso difiram substancialmente da premissa inicial.',
  },

  // ===========================================================================
  // C. PROTEÇÃO OPERACIONAL
  // ===========================================================================
  {
    code: 'op_janela_horas',
    category: 'operacional',
    title: 'Janela de Execução, Teto Operacional e Horas Adicionais',
    purpose: 'Define janela (ex.: após 18h/sábados), teto de horas sem cessão de mão de obra e regra de horas extras.',
    applicable_templates: ['cag_filtros', 'preventiva_corporativa', 'plantao_sla', 'personalizado'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória para contratos recorrentes com limitação de esforço.',
    dynamic_fields: ['execution_window', 'monthly_hours_cap'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Os serviços serão executados na janela operacional: {{execution_window}}, no regime de entregável por ciclo (sem caracterizar cessão de mão de obra ou dedicação exclusiva). O valor pactuado considera teto operacional de até {{monthly_hours_cap}} horas técnicas por ciclo em condições normais de acesso e parada. Horas excedentes decorrentes de impedimentos alheios à CONTRATADA, esperas de liberação ou atividades adicionais serão registradas em relatório e faturadas à parte mediante aprovação prévia.',
  },
  {
    code: 'op_acesso_parada',
    category: 'operacional',
    title: 'Acesso às Instalações, Parada de Equipamentos e Ponto de Descarte',
    purpose: 'Atribui formalmente à CONTRATANTE a obrigação de obter acesso e parada junto ao local (nunca a terceiro não signatário).',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória — protege contra obrigações nulas atribuídas a terceiros.',
    dynamic_fields: ['end_client_name'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Compete exclusivamente à CONTRATANTE providenciar e assegurar junto às dependências de {{end_client_name}}: (i) liberação prévia de portaria, chaves e acesso físico aos ambientes técnicos; (ii) autorização e coordenação para desligamento, bloqueio e religamento seguro dos equipamentos nas datas agendadas; e (iii) ponto de água e descarte adequado próximo às áreas de trabalho. Impedimentos de acesso não imputáveis à CONTRATADA serão registrados para reprogramação sem desconto no ciclo.',
  },
  {
    code: 'op_anomalias_risco',
    category: 'operacional',
    title: 'Proteção Operacional — Corrosão, Registros Travados e Risco de Intervenção',
    purpose: 'Autoriza não abrir pontos com risco de ruptura/alagamento sem sofrer glosa ou desconto.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'CRÍTICA em sistemas pressurizados / água gelada / instalações antigas.',
    dynamic_fields: [],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Constatada condição insegura ou risco mecânico/hidráulico — incluindo corrosão severa, parafusos ou conexões oxidados, flanges danificadas, tampas travadas, registros sem estanqueidade (passando água), equipamentos pressurizados sem bloqueio efetivo, vazamentos preexistentes ou ausência de condições seguras de acesso (inclusive altura NR-35) — a CONTRATADA fica expressamente autorizada a NÃO realizar a abertura/intervenção no ponto afetado, documentando a anomalia com registro fotográfico no relatório mensal para providência corretiva da CONTRATANTE, sem prejuízo, glosa ou desconto no valor contratado.',
  },

  // ===========================================================================
  // D. RESPONSABILIDADE TÉCNICA & ACEITE
  // ===========================================================================
  {
    code: 'tec_procedimentos_limites',
    category: 'tecnica',
    title: 'Procedimentos Técnicos, Condições Preexistentes e Limites de Responsabilidade',
    purpose: 'Alinha procedimentos reais por equipamento, exclui falhas preexistentes e limita responsabilidade a danos comprovadamente causados.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos técnicos.',
    dynamic_fields: [],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'As atividades preventivas compreendem, conforme a natureza técnica de cada equipamento e as recomendações do fabricante: isolamento/bloqueio seguro, desmontagem quando tecnicamente aplicável, limpeza do elemento/componente, inspeção visual de vedações e conexões, remontagem, teste de estanqueidade/verificação de vazamentos e registro de anomalias. A CONTRATADA responde exclusivamente pelos danos diretos comprovadamente decorrentes de falha na execução de seus serviços, não respondendo por vícios ocultos, desgaste natural, fadiga de materiais ou condições preexistentes das instalações.',
  },
  {
    code: 'tec_relatorio_aceite',
    category: 'tecnica',
    title: 'Relatório Mensal de Execução, Prazo de Contestação e Aceite para Faturamento',
    purpose: 'Estabelece critério objetivo de medição, prazo para contestação fundamentada e aceite tácito.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória para blindar faturamento mensal.',
    dynamic_fields: ['acceptance_days'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Ao final de cada ciclo, a CONTRATADA disponibilizará Relatório Técnico de Execução contendo: identificação dos pontos atendidos, evidências fotográficas quando aplicável, registro de turnos/horas, anomalias identificadas e justificativa de eventuais pontos não executados por impedimento técnico ou de acesso. A CONTRATANTE terá o prazo de {{acceptance_days}} (cinco) dias úteis após o envio para apresentar contestação escrita e tecnicamente fundamentada; decorrido esse prazo sem manifestação formal, o ciclo será considerado integralmente aceito para fins de medição e faturamento.',
  },

  // ===========================================================================
  // E. PROTEÇÃO TRABALHISTA E SEGURANÇA (SST)
  // ===========================================================================
  {
    code: 'sst_autonomia_seguranca',
    category: 'trabalhista_sst',
    title: 'Autonomia Trabalhista, SST, EPIs e Regras de Integração',
    purpose: 'Afasta vínculo empregatício e define obrigações de SST (PGR, PCMSO, ASO, EPI com CA, NR-18, NR-35).',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em contratos corporativos e industriais/universitários.',
    dynamic_fields: [],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'A CONTRATADA atuará com total autonomia técnica, administrativa e operacional, inexistindo qualquer vínculo empregatício ou subordinação entre sua equipe e a CONTRATANTE ou o local atendido, assumindo integralmente encargos trabalhistas, previdenciários e fiscais de seus profissionais. A CONTRATADA obriga-se a manter sua equipe devidamente documentada (PGR, PCMSO, ASO, Ficha de EPI com CA válido e treinamentos aplicáveis — NR-01, NR-18 e NR-35 quando houver trabalho em altura > 2m), cabendo à CONTRATANTE informar previamente quaisquer regras internas de integração e segurança do local.',
  },

  // ===========================================================================
  // F. PROTEÇÃO JURÍDICA E INSTITUCIONAL
  // ===========================================================================
  {
    code: 'jur_lgpd_confidencialidade',
    category: 'juridica',
    title: 'Confidencialidade, Proteção de Dados (LGPD) e Caso Fortuito',
    purpose: 'Protege informações corporativas, fotos de instalações e afasta penalidades em força maior.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em contratos B2B corporativos.',
    dynamic_fields: [],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'As partes obrigam-se a manter sigilo sobre informações técnicas, comerciais e operacionais obtidas em razão deste contrato, tratando eventuais dados pessoais estritamente em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD). Nenhuma das partes será responsabilizada por atrasos ou inexecuções decorrentes de caso fortuito ou força maior devidamente comunicados.',
  },
  {
    code: 'jur_rescisao',
    category: 'juridica',
    title: 'Rescisão, Aviso Prévio e Liquidação do Ciclo em Andamento',
    purpose: 'Garante saída limpa e pagamento proporcional de serviços já executados ou despesas autorizadas.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos.',
    dynamic_fields: ['notice_days'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Qualquer das partes poderá rescindir o presente contrato imotivadamente mediante aviso prévio escrito com antecedência mínima de {{notice_days}} (trinta) dias. O contrato poderá ainda ser rescindido motivadamente em caso de inadimplência não sanada ou descumprimento grave de obrigação contratual não regularizado em 10 (dez) dias após notificação formal. Em qualquer hipótese de encerramento, permanecerão integralmente devidos os serviços já executados, o valor proporcional do ciclo mensal em andamento e eventuais despesas previamente autorizadas.',
  },
  {
    code: 'jur_foro_notificacoes',
    category: 'juridica',
    title: 'Notificações Formais, Interpretação Contratual e Foro',
    purpose: 'Define validade de comunicações eletrônicas, prevalência dos anexos e foro competente.',
    applicable_templates: ['all'],
    applicable_relationships: ['all'],
    conditions: 'Obrigatória em todos os contratos.',
    dynamic_fields: ['forum_city'],
    version: '2.0',
    legal_status: 'padrao_sistema',
    default_body:
      'Todas as notificações, aprovações de escopo adicional e relatórios enviados pelos canais eletrônicos oficiais indicados pelas partes terão plena validade jurídica. Este instrumento e seus Anexos constituem o acordo integral entre as partes, prevalecendo sobre tratativas anteriores. Fica eleito o foro da Comarca de {{forum_city}} para dirimir quaisquer controvérsias oriundas deste contrato, com renúncia expressa a qualquer outro, por mais privilegiado que seja.',
  },
];

/** Interpola campos dinâmicos do contrato nos textos da biblioteca central. */
export function interpolateClauseBody(templateBody: string, contract: Partial<ServiceContract>): string {
  const scopeItems = contract.scope_items || [];
  const counts = new Map<string, number>();
  for (const pt of scopeItems) {
    const lbl = ASSET_CATEGORY_LABELS[pt.category] || pt.category;
    counts.set(lbl, (counts.get(lbl) || 0) + 1);
  }
  const scopeBreakdown =
    counts.size > 0
      ? Array.from(counts.entries())
          .map(([lbl, qty]) => `${qty} ${lbl}`)
          .join(', ')
      : 'pontos a especificar no Anexo I';

  const monthlyAmount = Number(contract.monthly_amount) || 0;
  const amountBrl = monthlyAmount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const replacements: Record<string, string> = {
    frequency_label: (FREQUENCY_LABELS[contract.frequency || 'mensal'] || 'Mensal').toLowerCase(),
    total_points: String(scopeItems.length),
    scope_breakdown: scopeBreakdown,
    end_client_name: contract.end_client_name || '[Cliente / Local]',
    partner_name: contract.partner_name || '[Empresa Contratante]',
    parts_responsibility:
      contract.parts_responsibility || 'Contratante (peças, insumos específicos e corretivas fora do escopo)',
    monthly_amount_brl: amountBrl,
    payment_terms: contract.payment_terms || '[Definir prazo de pagamento e vencimento]',
    nf_rule: contract.requires_nf !== false ? 'mediante emissão de Nota Fiscal de Serviços' : 'mediante emissão de recibo/fatura',
    late_fee_pct: String(contract.late_fee_pct ?? 2),
    monthly_interest_pct: String(contract.monthly_interest_pct ?? 1),
    adjustment_index: contract.adjustment_index || 'IPCA',
    suspension_days: String(contract.suspension_days ?? 10),
    duration_months: String(contract.duration_months ?? 12),
    execution_window: contract.execution_window || 'Horário comercial (seg. a sex.)',
    monthly_hours_cap: String(contract.monthly_hours_cap ?? 32),
    acceptance_days: String(contract.acceptance_days ?? 5),
    notice_days: String(contract.notice_days ?? 30),
    forum_city: contract.forum_city || `${contract.end_client_city || 'Campinas'}/SP`,
  };

  return templateBody.replace(/\{\{(\w+)\}\}/g, (_, key) => replacements[key] ?? `{{${key}}}`);
}

/**
 * Seleciona inteligentemente todas as cláusulas pertinentes da Biblioteca Central
 * para a modalidade e template do contrato, já numeradas e interpoladas.
 */
export function buildIntelligentClausesForContract(contract: Partial<ServiceContract>): ContractClause[] {
  const tpl: ContractTemplateId = contract.template_id || 'personalizado';
  const rel: ContractRelationship = contract.relationship_mode || 'direto_b2b';

  const selected = CENTRAL_CLAUSE_LIBRARY.filter((def) => {
    const matchTpl =
      def.applicable_templates[0] === 'all' ||
      (def.applicable_templates as ContractTemplateId[]).includes(tpl);
    const matchRel =
      def.applicable_relationships[0] === 'all' ||
      (def.applicable_relationships as ContractRelationship[]).includes(rel);
    return matchTpl && matchRel;
  });

  return selected.map((def, idx) => ({
    id: `cl-${def.code}`,
    code: def.code,
    category: def.category,
    purpose: def.purpose,
    title: `${idx + 1}. ${def.title}`,
    body: interpolateClauseBody(def.default_body, contract),
    enabled: true,
    version: def.version,
    legal_status: def.legal_status,
  }));
}
