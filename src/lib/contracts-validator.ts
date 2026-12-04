// =============================================================================
// MOTOR DE AUDITORIA E VALIDAÇÃO CONTRATUAL AUTOMÁTICA (v2.0)
// =============================================================================
// Executa auditoria em tempo real antes de liberar qualquer contrato para
// assinatura, classificando riscos em CRITICO, ALTO, ATENCAO e INFORMATIVO.
// =============================================================================

import type {
  ServiceContract,
  ValidationSeverity,
} from './service-contracts-types';

export interface ValidationIssue {
  id: string;
  severity: ValidationSeverity;
  category: string;
  title: string;
  reason: string;
  suggestion: string;
  clauseCode?: string;
  hasException?: boolean;
}

export interface ContractAuditResult {
  score: number; // 0..100
  canReleaseForSignature: boolean;
  counts: Record<ValidationSeverity, number>;
  unresolvedCriticals: number;
  issues: ValidationIssue[];
}

function isPlaceholder(val?: string | null): boolean {
  if (!val || !val.trim()) return true;
  const s = val.trim().toLowerCase();
  return (
    s.includes('[preencher') ||
    s.includes('a definir') ||
    s.includes('a mapear') ||
    s.includes('a confirmar') ||
    s === 'empresa parceira' ||
    s === 'empresa contratante'
  );
}

export function auditServiceContract(contract: ServiceContract): ContractAuditResult {
  const issues: ValidationIssue[] = [];
  const exceptions = new Set((contract.validation_exceptions || []).map((e) => e.issue_id));
  const activeClauses = (contract.clauses || []).filter((c) => c.enabled !== false);
  const clauseCodes = new Set(activeClauses.map((c) => c.code).filter(Boolean));
  const allClausesText = activeClauses.map((c) => `${c.title} ${c.body}`).join('\n').toLowerCase();

  const push = (issue: Omit<ValidationIssue, 'hasException'>) => {
    issues.push({
      ...issue,
      hasException: exceptions.has(issue.id),
    });
  };

  const isSubcontract = contract.relationship_mode === 'subcontratacao_b2b2b';

  // ---------------------------------------------------------------------------
  // 1. IDENTIFICAÇÃO COMPLETA DAS PARTES
  // ---------------------------------------------------------------------------
  if (isPlaceholder(contract.partner_name)) {
    push({
      id: 'partes_contratante_nome',
      severity: 'CRITICO',
      category: 'Partes',
      title: 'Razão social da Contratante não preenchida',
      reason: 'Um contrato sem identificação formal da empresa contratante não possui validade jurídica executável.',
      suggestion: 'Preencha a Razão Social completa da empresa contratante na aba Dados, Financeiro & Cláusulas.',
    });
  }

  if (!contract.partner_cnpj || contract.partner_cnpj.replace(/\D/g, '').length < 11) {
    push({
      id: 'partes_contratante_cnpj',
      severity: 'CRITICO',
      category: 'Partes',
      title: 'CNPJ/CPF da Contratante ausente ou incompleto',
      reason: 'Sem CNPJ/CPF válido não é possível emitir NF vinculada ao contrato nem executar cobrança formal.',
      suggestion: 'Informe o CNPJ completo da empresa contratante antes da emissão para assinatura.',
    });
  }

  if (isSubcontract && isPlaceholder(contract.end_client_name)) {
    push({
      id: 'partes_cliente_final',
      severity: 'CRITICO',
      category: 'Subcontratação',
      title: 'Cliente Final (local de execução) não identificado',
      reason: 'Em contratos de subcontratação B2B2B é obrigatório identificar o local exato onde a equipe atuará.',
      suggestion: 'Informe o nome completo do Cliente Final e unidade/campus de atendimento.',
    });
  }

  if (isPlaceholder(contract.end_client_address)) {
    push({
      id: 'partes_endereco_local',
      severity: 'ALTO',
      category: 'Partes',
      title: 'Endereço completo do local de execução pendente',
      reason: 'O endereço exato delimita o deslocamento coberto no preço mensal e a jurisdição operacional.',
      suggestion: 'Preencha o endereço completo do campus/unidade após confirmação com a contratante.',
    });
  }

  // ---------------------------------------------------------------------------
  // 2. PROTEÇÃO FINANCEIRA & PAGAMENTO
  // ---------------------------------------------------------------------------
  if (!contract.monthly_amount || Number(contract.monthly_amount) <= 0) {
    push({
      id: 'fin_valor_zerado',
      severity: 'CRITICO',
      category: 'Financeiro',
      title: 'Valor do contrato zerado ou não definido',
      reason: 'Não é possível liberar contrato sem remuneração definida.',
      suggestion: 'Informe o valor mensal/por ciclo negociado.',
    });
  }

  if (isPlaceholder(contract.payment_terms)) {
    push({
      id: 'fin_prazo_pagamento',
      severity: 'CRITICO',
      category: 'Financeiro',
      title: 'Prazo de pagamento e vencimento indefinidos',
      reason: 'Sem prazo e vencimento objetivos (ex.: 15 ou 30 dias após emissão da NF), não há data de mora caracterizada.',
      suggestion: 'Defina claramente o prazo de pagamento (ex.: "Até 30 dias corridos após emissão da NF, vencimento todo dia 10").',
    });
  }

  const hasInadimplencia =
    clauseCodes.has('fin_inadimplencia') ||
    (allClausesText.includes('multa') && allClausesText.includes('juros'));
  if (!hasInadimplencia) {
    push({
      id: 'fin_sem_multa_juros',
      severity: 'CRITICO',
      category: 'Financeiro',
      title: 'Ausência de cláusula de multa, juros e correção por atraso',
      reason: 'Sem penalidade de mora expressa, a contratada perde proteção financeira em caso de inadimplência.',
      suggestion: 'Ative a cláusula padrão "Inadimplência — Multa, Juros de Mora e Correção Monetária" da Biblioteca Central.',
      clauseCode: 'fin_inadimplencia',
    });
  }

  const hasSuspensao =
    clauseCodes.has('fin_suspensao') || allClausesText.includes('suspender temporariamente');
  if (!hasSuspensao) {
    push({
      id: 'fin_sem_suspensao',
      severity: 'ALTO',
      category: 'Financeiro',
      title: 'Ausência de regra de suspensão por inadimplência',
      reason: 'Sem previsão contratual de suspensão, interromper o serviço por falta de pagamento pode gerar disputa de quebra de contrato.',
      suggestion: 'Ative a cláusula "Suspensão dos Serviços por Inadimplência e Retomada" na Biblioteca Central.',
      clauseCode: 'fin_suspensao',
    });
  }

  // ---------------------------------------------------------------------------
  // 3. PROTEÇÃO ESPECÍFICA DE SUBCONTRATAÇÃO (B2B2B)
  // ---------------------------------------------------------------------------
  if (isSubcontract) {
    const hasPayIndependence =
      clauseCodes.has('fin_subcontract_independence') ||
      allClausesText.includes('independentemente') ||
      allClausesText.includes('não ficando condicionada');

    if (!hasPayIndependence) {
      push({
        id: 'sub_independencia_pagamento',
        severity: 'CRITICO',
        category: 'Subcontratação',
        title: 'Falta cláusula de autonomia de pagamento (risco "pay-when-paid")',
        reason: 'Na subcontratação, a contratante pode tentar condicionar o pagamento da W.A. ao recebimento junto ao cliente final.',
        suggestion: 'Ative a cláusula "Autonomia de Pagamento na Subcontratação" da Biblioteca Central.',
        clauseCode: 'fin_subcontract_independence',
      });
    }

    // Verifica se alguma cláusula atribui obrigação diretamente a terceiro não signatário
    const assignsThirdPartyObligation =
      !contract.end_client_is_intervening &&
      /e o cliente final[^.]*comprometem-se/i.test(allClausesText);

    if (assignsThirdPartyObligation) {
      push({
        id: 'sub_obrigacao_terceiro',
        severity: 'CRITICO',
        category: 'Subcontratação',
        title: 'Obrigação atribuída diretamente a terceiro que não assina o contrato',
        reason: 'Uma cláusula atribui obrigação direta ao Cliente Final, que não é signatário nem interveniente anuente — tornando a cláusula inexigível contra ele.',
        suggestion: 'Atribua à CONTRATANTE a obrigação de providenciar e assegurar acesso/parada junto ao Cliente Final (ou inclua o Cliente Final como interveniente anuente).',
        clauseCode: 'op_acesso_parada',
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 4. ESCOPO, DIVERGÊNCIAS DE QUANTIDADES & PROCEDIMENTOS
  // ---------------------------------------------------------------------------
  const scopeCount = (contract.scope_items || []).length;
  if (scopeCount === 0) {
    push({
      id: 'esc_sem_itens',
      severity: 'CRITICO',
      category: 'Escopo',
      title: 'Anexo de Escopo / Equipamentos está vazio',
      reason: 'Sem lista individualizada de pontos/equipamentos, o escopo fica aberto a interpretações e demandas não previstas.',
      suggestion: 'Cadastre todos os pontos/equipamentos na aba Escopo & Pontos (Anexo I).',
    });
  } else {
    const unmappedCount = (contract.scope_items || []).filter((pt) => isPlaceholder(pt.location)).length;
    if (unmappedCount > 0) {
      push({
        id: 'esc_locais_pendentes',
        severity: 'ALTO',
        category: 'Escopo',
        title: `${unmappedCount} de ${scopeCount} pontos ainda sem localização/bloco mapeado`,
        reason: 'Localização e tipo de acesso (piso, escada, altura NR-35) impactam diretamente o tempo e a segurança de execução.',
        suggestion: 'Complete o mapeamento de prédio/bloco e acesso na aba Escopo & Pontos após a vistoria técnica.',
      });
    }

    // Detecta divergência clássica entre quantidades no texto das cláusulas e o resumo real
    const countBomba = (contract.scope_items || []).filter((i) => i.category === 'bomba_flangeada').length;
    if (countBomba === 5 && /4\s*a\s*5/i.test(allClausesText)) {
      push({
        id: 'esc_divergencia_4_a_5',
        severity: 'ALTO',
        category: 'Consistência',
        title: 'Divergência de quantidade entre Resumo (5 bombas) e texto da Cláusula ("4 a 5")',
        reason: 'O Anexo I lista exatamente 5 unidades de bomba/filtro flangeado, mas uma cláusula menciona faixa imprecisa "4 a 5".',
        suggestion: 'Padronize o texto da Cláusula 1 para refletir exatamente a quantidade confirmada no Anexo I.',
        clauseCode: 'com_objeto_escopo',
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. CAPACIDADE OPERACIONAL & PROTEÇÕES ESSENCIAIS
  // ---------------------------------------------------------------------------
  if (scopeCount >= 40 && contract.monthly_hours_cap > 0 && contract.monthly_hours_cap / scopeCount < 0.7) {
    push({
      id: 'op_teto_horas_apertado',
      severity: 'ATENCAO',
      category: 'Operacional',
      title: `Teto de ${contract.monthly_hours_cap}h/mês está justo para ${scopeCount} pontos (~${Math.round((contract.monthly_hours_cap * 60) / scopeCount)} min/ponto)`,
      reason: 'Considerando deslocamento entre blocos, parada de equipamentos, lavagem e teste de estanqueidade em horário extraordinário, o teto pode ser atingido rapidamente.',
      suggestion: 'Valide o tempo real na vistoria técnica e mantenha ativa a cláusula de revisão pós-60 dias e cobrança de horas excedentes.',
      clauseCode: 'op_janela_horas',
    });
  }

  if (!clauseCodes.has('com_exclusoes_pecas') && !allClausesText.includes('peças')) {
    push({
      id: 'com_sem_exclusao_pecas',
      severity: 'CRITICO',
      category: 'Comercial',
      title: 'Ausência de definição sobre fornecimento de peças e materiais',
      reason: 'Sem exclusão expressa, a contratante pode exigir fornecimento de juntas, telas ou peças dentro do valor mensal.',
      suggestion: 'Ative a cláusula "Exclusões do Escopo, Materiais e Peças de Reposição".',
      clauseCode: 'com_exclusoes_pecas',
    });
  }

  if (!clauseCodes.has('com_adicionais') && !allClausesText.includes('autorização prévia')) {
    push({
      id: 'com_sem_regra_adicionais',
      severity: 'ALTO',
      category: 'Comercial',
      title: 'Serviços adicionais sem regra formal de aprovação prévia',
      reason: 'Trabalhos extras executados sem aprovação escrita frequentemente geram glosa na hora do faturamento.',
      suggestion: 'Ative a cláusula "Serviços Adicionais, Alteração de Escopo e Autorização Prévia".',
      clauseCode: 'com_adicionais',
    });
  }

  if (!clauseCodes.has('op_anomalias_risco') && !allClausesText.includes('corrosão')) {
    push({
      id: 'op_sem_protecao_risco',
      severity: 'CRITICO',
      category: 'Operacional',
      title: 'Ausência de proteção para registros travados, corrosão e risco de intervenção',
      reason: 'Sem essa cláusula, a contratada pode ser responsabilizada por rupturas em tubulações/registros deteriorados ou sofrer desconto ao preservar a segurança.',
      suggestion: 'Ative a cláusula "Proteção Operacional — Corrosão, Registros Travados e Risco de Intervenção".',
      clauseCode: 'op_anomalias_risco',
    });
  }

  if (!clauseCodes.has('tec_relatorio_aceite') && !allClausesText.includes('contestação')) {
    push({
      id: 'tec_sem_aceite',
      severity: 'ALTO',
      category: 'Técnica & Aceite',
      title: 'Ausência de prazo de contestação e critério de aceite do relatório mensal',
      reason: 'Sem prazo definido para aceite tácito, o faturamento pode ficar travado aguardando aprovação informal.',
      suggestion: 'Ative a cláusula "Relatório Mensal de Execução, Prazo de Contestação e Aceite".',
      clauseCode: 'tec_relatorio_aceite',
    });
  }

  if (!clauseCodes.has('jur_rescisao') && !allClausesText.includes('rescis')) {
    push({
      id: 'jur_sem_rescisao',
      severity: 'CRITICO',
      category: 'Jurídico',
      title: 'Ausência de cláusula de rescisão e liquidação do ciclo em andamento',
      reason: 'Todo contrato precisa definir aviso prévio, rescisão por inadimplência e pagamento dos serviços já executados.',
      suggestion: 'Ative a cláusula "Rescisão, Aviso Prévio e Liquidação do Ciclo em Andamento".',
      clauseCode: 'jur_rescisao',
    });
  }

  if (!clauseCodes.has('jur_lgpd_confidencialidade') && !allClausesText.includes('lgpd')) {
    push({
      id: 'jur_sem_lgpd',
      severity: 'ATENCAO',
      category: 'Jurídico',
      title: 'Recomendado incluir cláusula de Confidencialidade, LGPD e Força Maior',
      reason: 'Contratos corporativos com universidades, hospitais e indústrias exigem conformidade com LGPD e sigilo.',
      suggestion: 'Ative a cláusula "Confidencialidade, Proteção de Dados (LGPD) e Caso Fortuito".',
      clauseCode: 'jur_lgpd_confidencialidade',
    });
  }

  if (!clauseCodes.has('jur_foro_notificacoes') && !allClausesText.includes('foro')) {
    push({
      id: 'jur_sem_foro',
      severity: 'ATENCAO',
      category: 'Jurídico',
      title: 'Foro de eleição não definido',
      reason: 'Definir o foro evita litígio em comarca distante da sede da empresa.',
      suggestion: 'Ative a cláusula "Notificações Formais, Interpretação Contratual e Foro".',
      clauseCode: 'jur_foro_notificacoes',
    });
  }

  // Informativo sobre SST de 2 técnicos
  const pendingSstT2 = (contract.sst_docs || []).filter(
    (d) => d.owner_group === 'Técnico 2' && d.status !== 'ok'
  ).length;
  if (pendingSstT2 > 0) {
    push({
      id: 'sst_tecnico_reserva',
      severity: 'INFORMATIVO',
      category: 'SST / Portaria',
      title: `2º Técnico (reserva/apoio) possui ${pendingSstT2} documentos SST pendentes`,
      reason: 'Manter 2 técnicos liberados na portaria evita paralisação por falta, férias ou necessidade de dupla em trabalho em altura (NR-35).',
      suggestion: 'Acompanhe a liberação do 2º técnico na aba SST & Histórico.',
    });
  }

  // Contadores e Score
  const counts: Record<ValidationSeverity, number> = {
    CRITICO: 0,
    ALTO: 0,
    ATENCAO: 0,
    INFORMATIVO: 0,
  };

  let penalty = 0;
  let unresolvedCriticals = 0;

  for (const iss of issues) {
    counts[iss.severity]++;
    if (iss.severity === 'CRITICO') {
      if (!iss.hasException) {
        unresolvedCriticals++;
        penalty += 18;
      } else {
        penalty += 4;
      }
    } else if (iss.severity === 'ALTO') {
      penalty += iss.hasException ? 2 : 9;
    } else if (iss.severity === 'ATENCAO') {
      penalty += 4;
    }
  }

  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    score,
    canReleaseForSignature: unresolvedCriticals === 0,
    counts,
    unresolvedCriticals,
    issues,
  };
}
