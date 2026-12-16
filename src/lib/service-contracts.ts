// =============================================================================
// DOMÍNIO: CONTRATOS CORPORATIVOS & SUBCONTRATAÇÃO (NÃO É PMOC)
// =============================================================================

import { createAdminSupabase } from '@/lib/supabase/server';
import { buildIntelligentClausesForContract, CLAUSE_LIBRARY_VERSION } from './contracts-clause-library';
import type {
  AccessType,
  AssetCategory,
  ContractClause,
  ContractFrequency,
  ContractRelationship,
  ContractTemplateId,
  ContractVisit,
  FilterCheckRecord,
  FilterCheckStatus,
  FilterPoint,
  MonthlyCycleData,
  ServiceContract,
  SstDocument,
} from './service-contracts-types';
import { currentMonthKey } from './service-contracts-types';

export type {
  AccessType,
  AssetCategory,
  ContractClause,
  ContractFrequency,
  ContractRelationship,
  ContractTemplateId,
  ContractVisit,
  FilterCheckRecord,
  FilterCheckStatus,
  FilterPoint,
  MonthlyCycleData,
  ServiceContract,
  SstDocument,
};
export { currentMonthKey };

export const CORPORATE_MARKER_PREFIX = 'CONT-';

/** Gera pontos em lote para qualquer categoria de equipamento corporativo. */
export function buildBatchPoints(params: {
  prefix: string;
  count: number;
  category: AssetCategory;
  label: string;
  location?: string;
  access_type?: AccessType;
  startIndex?: number;
}): FilterPoint[] {
  const items: FilterPoint[] = [];
  const start = params.startIndex || 1;
  for (let i = 0; i < params.count; i++) {
    const num = start + i;
    items.push({
      tag: `${params.prefix}-${String(num).padStart(2, '0')}`,
      category: params.category,
      label: params.label,
      location: params.location || 'A mapear na visita técnica',
      access_type: params.access_type || 'piso',
    });
  }
  return items;
}

/** Gera os 51 pontos padrão do modelo CAG (39 Filtros Y + 5 Bombas Flangeadas + 7 Chillers). */
export function buildDefaultCagPucScope(
  qtdFiltroY = 39,
  qtdBombas = 5,
  qtdChillers = 7
): FilterPoint[] {
  return [
    ...buildBatchPoints({
      prefix: 'FY',
      count: qtdFiltroY,
      category: 'filtro_y',
      label: 'Filtro Y de Linha / Ramal Água Gelada',
      location: 'A mapear na visita técnica',
    }),
    ...buildBatchPoints({
      prefix: 'FB',
      count: qtdBombas,
      category: 'bomba_flangeada',
      label: 'Filtro Flangeado / Cesto — Bomba de Água Gelada',
      location: 'Casa de Máquinas (CAG)',
    }),
    ...buildBatchPoints({
      prefix: 'FC',
      count: qtdChillers,
      category: 'chiller',
      label: 'Filtro Y de Linha — Chiller',
      location: 'Central de Água Gelada (Chillers)',
    }),
  ];
}

/** Gera o escopo inicial conforme o modelo de contrato corporativo escolhido. */
export function buildTemplateScope(
  templateId: ContractTemplateId,
  counts?: { qtdFiltroY?: number; qtdBombas?: number; qtdChillers?: number; qtdGeral?: number }
): FilterPoint[] {
  if (templateId === 'cag_filtros') {
    return buildDefaultCagPucScope(
      counts?.qtdFiltroY ?? 39,
      counts?.qtdBombas ?? 5,
      counts?.qtdChillers ?? 7
    );
  }
  if (templateId === 'preventiva_corporativa') {
    return buildBatchPoints({
      prefix: 'EQ',
      count: counts?.qtdGeral ?? 10,
      category: 'split_cassete',
      label: 'Equipamento de Climatização Corporativa',
      location: 'A mapear na visita técnica',
    });
  }
  if (templateId === 'plantao_sla') {
    return buildBatchPoints({
      prefix: 'SL',
      count: counts?.qtdGeral ?? 4,
      category: 'outro',
      label: 'Área / Sistema Coberto por SLA',
      location: 'Unidade Principal',
    });
  }
  return [];
}

/** Cláusulas padrão conforme o modelo de contrato escolhido. */
export function buildTemplateClauses(templateId: ContractTemplateId): ContractClause[] {
  if (templateId === 'cag_filtros') {
    return buildDefaultCagClauses();
  }
  if (templateId === 'plantao_sla') {
    return [
      {
        id: 'sla-1',
        title: '1. Objeto e Cobertura de SLA (Não constitui PMOC)',
        body: 'Este contrato assegura atendimento técnico prioritário e cobertura de SLA para os sistemas listados no Anexo de Pontos, sem constituir PMOC (Lei 13.589/2018) ou cessão de mão de obra exclusiva.',
      },
      {
        id: 'sla-2',
        title: '2. Exclusão de Peças e Grandes Corretivas',
        body: 'Peças de reposição, fluidos refrigerantes, compressores, placas eletrônicas e reparos estruturais não estão inclusos na mensalidade fixa, sendo orçados e aprovados separadamente.',
      },
      {
        id: 'sla-3',
        title: '3. Janela de Atendimento, Acesso e Segurança',
        body: 'A CONTRATANTE garante acesso às áreas técnicas, liberação de portaria e desligamento seguro dos equipamentos. Atendimentos fora da janela contratada seguem tabela de adicional acordada.',
      },
      {
        id: 'sla-4',
        title: '4. Prazo, Reajuste Anual e Rescisão',
        body: 'Contrato com vigência definida, reajuste anual pelo IPCA e possibilidade de rescisão por qualquer parte mediante aviso prévio formal de 30 (trinta) dias.',
      },
    ];
  }
  return [
    {
      id: 'corp-1',
      title: '1. Objeto e Escopo Fechado (Não constitui PMOC)',
      body: 'O presente contrato tem como objeto exclusivamente a execução do ciclo periódico de manutenção preventiva dos pontos/equipamentos listados no Anexo de Escopo. Este contrato NÃO constitui PMOC (Lei 13.589/2018) salvo aditivo específico assinado entre as partes.',
    },
    {
      id: 'corp-2',
      title: '2. Exclusão de Peças, Insumos Específicos e Corretivas',
      body: 'O valor recorrente cobre mão de obra técnica, ferramentas padrão e deslocamento. Peças de reposição, componentes elétricos/mecânicos, carga de fluido e manutenções corretivas serão orçados e faturados à parte mediante aprovação prévia.',
    },
    {
      id: 'corp-3',
      title: '3. Proteção Técnica — Equipamento Danificado ou Risco Operacional',
      body: 'Identificada falha pré-existente, corrosão severa, risco elétrico/hidráulico ou impedimento de segurança (incluindo altura NR-35 sem condições seguras), a CONTRATADA registrará a anomalia no Relatório de Execução sem realizar intervenção arriscada e sem prejuízo ou desconto no faturamento.',
    },
    {
      id: 'corp-4',
      title: '4. Janela de Execução, Acesso e Parada de Sistemas',
      body: 'A prestação ocorre por entregável periódico (sem cessão de mão de obra), na janela de execução pactuada. A CONTRATANTE garante acesso aos ambientes e autorização de parada dos equipamentos.',
    },
    {
      id: 'corp-5',
      title: '5. Prazo, Revisão Pós-60 Dias, Reajuste e Rescisão',
      body: 'Previsão de revisão operacional conjunta após 60 (sessenta) dias caso o esforço real difira substancialmente da premissa inicial. Reajuste anual pelo IPCA e rescisão mediante aviso prévio de 30 (trinta) dias.',
    },
  ];
}

/** Cláusulas de blindagem contratual específicas para Subcontratação CAG (NÃO É PMOC). */
export function buildDefaultCagClauses(): ContractClause[] {
  return [
    {
      id: 'c1',
      title: '1. Objeto e Escopo Fechado (Não constitui PMOC)',
      body: 'O presente contrato tem como objeto exclusivamente a execução de 1 (um) ciclo mensal de limpeza preventiva dos filtros de água gelada listados no Anexo de Pontos (filtros Y de ramais, filtros flangeados de bombas e filtros de linha de chillers). Este contrato NÃO constitui PMOC (Lei 13.589/2018), não contempla responsabilidade técnica sobre qualidade do ar interior, manutenção geral de fancoils, troca de filtros de ar, correias ou chamados corretivos emergenciais, os quais dependerão de orçamento e aprovação em separado.',
    },
    {
      id: 'c2',
      title: '2. Exclusão de Peças, Insumos Específicos e Corretivas',
      body: 'O valor mensal refere-se exclusivamente à mão de obra especializada, ferramentas padrão e deslocamento. Fornecimento de juntas de flange, elementos filtrantes/telas, registros, tampões, parafusos ou quaisquer peças de reposição e serviços corretivos são de responsabilidade integral da CONTRATANTE e, quando executados pela CONTRATADA, serão orçados e faturados à parte.',
    },
    {
      id: 'c3',
      title: '3. Cláusula de Proteção — Registro Travado, Passando Água ou Corrosão',
      body: 'Caso algum registro de bloqueio não apresente estanqueidade (passando água), esteja travado ou o tampão/rosca/flange apresente corrosão severa com risco de ruptura ou alagamento, a CONTRATADA fica expressamente autorizada a NÃO realizar a abertura do ponto, registrando a anomalia com evidência fotográfica no Relatório Mensal de Execução para providência corretiva da CONTRATANTE — sem prejuízo, glosa ou desconto no valor mensal contratado.',
    },
    {
      id: 'c4',
      title: '4. Janela de Execução (Horário Extraordinário) e Modelo por Entregável',
      body: 'A prestação de serviços ocorre por entregável mensal em horário extraordinário (após as 18h de segunda a sexta-feira ou aos sábados), sem caracterizar cessão de mão de obra ou dedicação exclusiva de jornada. O valor pactuado considera o teto operacional mensal previsto neste contrato para condições normais de acesso e parada.',
    },
    {
      id: 'c5',
      title: '5. Liberação de Acesso, Parada de Equipamentos e Ponto de Descarte',
      body: 'A CONTRATANTE e o CLIENTE FINAL comprometem-se a garantir liberação de portaria/chaves, autorização de parada e partida coordenada de bombas e chillers nas datas agendadas, bem como ponto de água e descarte próximo aos locais de lavagem. Horas paradas por falta de acesso ou liberação não serão descontadas do ciclo.',
    },
    {
      id: 'c6',
      title: '6. Prazo, Revisão Pós-60 Dias, Reajuste e Rescisão',
      body: 'Em contratos de longa duração, as partes concordam com revisão operacional conjunta após os primeiros 60 (sessenta) dias caso o tempo real de execução ou condições de acesso em altura (NR-35) difiram substancialmente da premissa inicial. O valor mensal será reajustado anualmente pelo IPCA. Qualquer das partes poderá rescindir o contrato mediante aviso prévio formal de 30 (trinta) dias, sem multa rescisória desproporcional, liquidando-se os ciclos executados.',
    },
  ];
}

/** Checklist padrão de documentos SST (Empresa + 2 Técnicos Liberados). */
export function buildDefaultSstDocs(): SstDocument[] {
  return [
    { id: 'sst-e1', owner_group: 'Empresa', doc_name: 'Contrato Social Atualizado', status: 'ok' },
    { id: 'sst-e2', owner_group: 'Empresa', doc_name: 'PGR (NR-01) Vigente', status: 'ok' },
    { id: 'sst-e3', owner_group: 'Empresa', doc_name: 'PCMSO (NR-07) Vigente', status: 'ok' },
    { id: 'sst-e4', owner_group: 'Empresa', doc_name: 'Contrato de Subcontratação Assinado', status: 'pendente' },

    { id: 'sst-t1-1', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'Vínculo (Ficha Registro CLT / Sócio / PJ)', status: 'ok' },
    { id: 'sst-t1-2', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'ASO Válido (c/ Aptidão Altura)', status: 'ok' },
    { id: 'sst-t1-3', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'Ficha de Entrega de EPI (CA Válido)', status: 'ok' },
    { id: 'sst-t1-4', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'Ordem de Serviço (NR-01) Assinada', status: 'ok' },
    { id: 'sst-t1-5', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'Certificado NR-18 Válido', status: 'ok' },
    { id: 'sst-t1-6', owner_group: 'Técnico 1', owner_name: 'Técnico Principal', doc_name: 'Certificado NR-35 (Altura > 2m)', status: 'ok' },

    { id: 'sst-t2-1', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'Vínculo (Ficha Registro CLT / Sócio / PJ)', status: 'pendente' },
    { id: 'sst-t2-2', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'ASO Válido (c/ Aptidão Altura)', status: 'pendente' },
    { id: 'sst-t2-3', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'Ficha de Entrega de EPI (CA Válido)', status: 'pendente' },
    { id: 'sst-t2-4', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'Ordem de Serviço (NR-01) Assinada', status: 'pendente' },
    { id: 'sst-t2-5', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'Certificado NR-18 Válido', status: 'pendente' },
    { id: 'sst-t2-6', owner_group: 'Técnico 2', owner_name: 'Técnico Reserva / Apoio', doc_name: 'Certificado NR-35 (Altura > 2m)', status: 'pendente' },
  ];
}

// =============================================================================
// CAMADA DE PERSISTÊNCIA (service_contracts + fallback transparente em pmoc_contracts)
// =============================================================================

function mapLegacyRowToContract(row: any): ServiceContract | null {
  try {
    const meta = row.technician_notes ? JSON.parse(row.technician_notes) : null;
    if (!meta || meta.__kind !== 'service_contract') return null;

    return {
      id: row.id,
      tenant_id: row.tenant_id,
      contract_number: row.contract_number,
      title: meta.title || 'Contrato Corporativo de Manutenção',
      contract_type: meta.contract_type || 'manutencao_corporativa',
      relationship_mode: meta.relationship_mode || 'subcontratacao_b2b2b',
      template_id: meta.template_id || 'cag_filtros',
      template_version: meta.template_version || CLAUSE_LIBRARY_VERSION,
      frequency: meta.frequency || 'mensal',
      status: meta.status || (row.status === 'ativo' ? 'ativo' : 'rascunho'),

      version: Number(meta.version) || 1,
      is_locked: Boolean(meta.is_locked),
      signed_at: meta.signed_at || null,
      signed_by: meta.signed_by || null,
      versions: Array.isArray(meta.versions) ? meta.versions : [],
      audit_trail: Array.isArray(meta.audit_trail) ? meta.audit_trail : [],
      validation_exceptions: Array.isArray(meta.validation_exceptions) ? meta.validation_exceptions : [],

      partner_name: row.customer_name || meta.partner_name || '',
      partner_cnpj: row.customer_document || meta.partner_cnpj || '',
      partner_contact: meta.partner_contact || '',
      partner_phone: row.customer_phone || meta.partner_phone || '',
      partner_email: meta.partner_email || '',
      partner_address: meta.partner_address || '',

      end_client_name: meta.end_client_name || '',
      end_client_unit: meta.end_client_unit || '',
      end_client_address: row.customer_address || meta.end_client_address || '',
      end_client_city: row.customer_city || meta.end_client_city || 'Campinas',
      end_client_is_intervening: Boolean(meta.end_client_is_intervening),

      monthly_amount: Number(row.monthly_amount) || 0,
      payment_terms: meta.payment_terms || '30 dias após emissão da NF',
      payment_due_day: meta.payment_due_day ? Number(meta.payment_due_day) : undefined,
      late_fee_pct: meta.late_fee_pct !== undefined ? Number(meta.late_fee_pct) : 2,
      monthly_interest_pct: meta.monthly_interest_pct !== undefined ? Number(meta.monthly_interest_pct) : 1,
      suspension_days: meta.suspension_days !== undefined ? Number(meta.suspension_days) : 10,
      acceptance_days: meta.acceptance_days !== undefined ? Number(meta.acceptance_days) : 5,
      forum_city: meta.forum_city || `${row.customer_city || 'Campinas'}/SP`,
      requires_nf: meta.requires_nf !== false,
      duration_months: Number(meta.duration_months) || 12,
      adjustment_index: meta.adjustment_index || 'IPCA',
      notice_days: Number(meta.notice_days) || 30,
      review_60_days: meta.review_60_days !== false,
      execution_window: meta.execution_window || 'Após 18h (seg. a sex.) ou Sábados',
      monthly_hours_cap: Number(meta.monthly_hours_cap) || 32,
      additional_hour_rate: meta.additional_hour_rate ? Number(meta.additional_hour_rate) : undefined,
      parts_responsibility: meta.parts_responsibility || 'Contratante (peças, juntas, telas e corretivas fora do escopo)',
      start_date: row.start_date || new Date().toISOString().split('T')[0],

      clauses: Array.isArray(meta.clauses) ? meta.clauses : buildIntelligentClausesForContract(meta),
      scope_items: Array.isArray(row.equipment_list) ? row.equipment_list : [],
      monthly_cycles: meta.monthly_cycles || {},
      sst_docs: Array.isArray(meta.sst_docs) ? meta.sst_docs : buildDefaultSstDocs(),
      notes: meta.notes || '',
      share_token: row.share_token,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  } catch {
    return null;
  }
}

function mapContractToLegacyRow(c: Partial<ServiceContract>) {
  const statusLegacy =
    c.status === 'encerrado' ? 'cancelado' : c.status === 'pausado' ? 'pausado' : 'ativo';

  const meta = {
    __kind: 'service_contract',
    title: c.title,
    contract_type: c.contract_type || 'manutencao_corporativa',
    relationship_mode: c.relationship_mode || 'direto_b2b',
    template_id: c.template_id || 'personalizado',
    template_version: c.template_version || CLAUSE_LIBRARY_VERSION,
    frequency: c.frequency || 'mensal',
    status: c.status || 'rascunho',
    version: c.version || 1,
    is_locked: Boolean(c.is_locked),
    signed_at: c.signed_at || null,
    signed_by: c.signed_by || null,
    versions: c.versions || [],
    audit_trail: c.audit_trail || [],
    validation_exceptions: c.validation_exceptions || [],
    partner_contact: c.partner_contact || '',
    partner_email: c.partner_email || '',
    partner_address: c.partner_address || '',
    end_client_name: c.end_client_name || '',
    end_client_unit: c.end_client_unit || '',
    end_client_address: c.end_client_address || '',
    end_client_city: c.end_client_city || '',
    end_client_is_intervening: Boolean(c.end_client_is_intervening),
    payment_terms: c.payment_terms || '30 dias após emissão da NF',
    payment_due_day: c.payment_due_day,
    late_fee_pct: c.late_fee_pct ?? 2,
    monthly_interest_pct: c.monthly_interest_pct ?? 1,
    suspension_days: c.suspension_days ?? 10,
    acceptance_days: c.acceptance_days ?? 5,
    forum_city: c.forum_city || `${c.end_client_city || 'Campinas'}/SP`,
    requires_nf: c.requires_nf !== false,
    duration_months: Number(c.duration_months) || 12,
    adjustment_index: c.adjustment_index || 'IPCA',
    notice_days: Number(c.notice_days) || 30,
    review_60_days: c.review_60_days !== false,
    execution_window: c.execution_window || 'Após 18h (seg. a sex.) ou Sábados',
    monthly_hours_cap: Number(c.monthly_hours_cap) || 32,
    additional_hour_rate: c.additional_hour_rate,
    parts_responsibility: c.parts_responsibility || '',
    clauses: c.clauses || buildIntelligentClausesForContract(c),
    monthly_cycles: c.monthly_cycles || {},
    sst_docs: c.sst_docs || buildDefaultSstDocs(),
    notes: c.notes || '',
  };

  return {
    contract_number: c.contract_number,
    customer_name: c.partner_name || 'Empresa Contratante',
    customer_document: c.partner_cnpj || '',
    customer_phone: c.partner_phone || '',
    customer_address: c.end_client_address || '',
    customer_city: c.end_client_city || 'Campinas',
    frequency: 'mensal',
    monthly_amount: Number(c.monthly_amount) || 0,
    status: statusLegacy,
    start_date: c.start_date || new Date().toISOString().split('T')[0],
    equipment_list: c.scope_items || [],
    technician_notes: JSON.stringify(meta),
    updated_at: new Date().toISOString(),
  };
}

export async function listServiceContracts(tenantId?: string | null): Promise<ServiceContract[]> {
  const admin = createAdminSupabase();

  // 1. Tenta tabela dedicada `service_contracts`
  try {
    let q = admin.from('service_contracts').select('*').order('created_at', { ascending: false });
    if (tenantId) q = q.eq('tenant_id', tenantId);
    const { data, error } = await q;
    if (!error && data) {
      return data as ServiceContract[];
    }
  } catch {}

  // 2. Fallback transparente (antes da migration SQL 04) usando linhas marcadas `CONT-`
  const { data: legacyRows, error: lErr } = await admin
    .from('pmoc_contracts')
    .select('*')
    .ilike('contract_number', `${CORPORATE_MARKER_PREFIX}%`)
    .order('created_at', { ascending: false });

  if (lErr || !legacyRows) return [];

  return legacyRows
    .map(mapLegacyRowToContract)
    .filter((c): c is ServiceContract => Boolean(c));
}

export async function getServiceContractByIdOrToken(params: {
  id?: string | null;
  token?: string | null;
}): Promise<ServiceContract | null> {
  const admin = createAdminSupabase();
  const { id, token } = params;
  if (!id && !token) return null;

  // 1. Tenta tabela dedicada `service_contracts`
  try {
    let q = admin.from('service_contracts').select('*');
    if (id) q = q.eq('id', id);
    else if (token) q = q.eq('share_token', token);
    const { data, error } = await q.maybeSingle();
    if (!error && data) {
      return data as ServiceContract;
    }
  } catch {}

  // 2. Fallback transparente
  let lq = admin.from('pmoc_contracts').select('*');
  if (id) lq = lq.eq('id', id);
  else if (token) lq = lq.eq('share_token', token);
  const { data: legacyRow } = await lq.maybeSingle();
  if (!legacyRow) return null;
  return mapLegacyRowToContract(legacyRow);
}

export async function createServiceContract(
  input: Omit<ServiceContract, 'id' | 'share_token' | 'created_at' | 'updated_at'>,
  tenantId?: string | null
): Promise<ServiceContract> {
  const admin = createAdminSupabase();

  // 1. Tenta tabela dedicada
  const { data: created, error } = await admin
    .from('service_contracts')
    .insert({
      ...input,
      ...(tenantId ? { tenant_id: tenantId } : {}),
    })
    .select('*')
    .single();

  if (!error && created) {
    return created as ServiceContract;
  }

  // 2. Fallback transparente
  const legacyPayload = mapContractToLegacyRow(input);
  const { data: legacyCreated, error: lErr } = await admin
    .from('pmoc_contracts')
    .insert(legacyPayload)
    .select('*')
    .single();

  if (lErr || !legacyCreated) {
    throw new Error(lErr?.message || error?.message || 'Erro ao salvar contrato.');
  }

  const mapped = mapLegacyRowToContract(legacyCreated);
  if (!mapped) throw new Error('Falha ao ler contrato salvo.');
  return mapped;
}

export async function updateServiceContract(
  id: string,
  updates: Partial<ServiceContract>
): Promise<ServiceContract> {
  const admin = createAdminSupabase();
  const sanitizedUpdates: Record<string, any> = { ...updates };
  if (sanitizedUpdates.start_date === '') {
    sanitizedUpdates.start_date = null;
  }

  // 1. Tenta tabela dedicada
  const { data: updated, error } = await admin
    .from('service_contracts')
    .update({
      ...sanitizedUpdates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('*')
    .single();

  if (!error && updated) {
    return updated as ServiceContract;
  }

  // 2. Fallback transparente: lê registro atual, faz merge e grava
  const current = await getServiceContractByIdOrToken({ id });
  if (!current) throw new Error('Contrato não encontrado.');

  const merged: ServiceContract = {
    ...current,
    ...updates,
    id: current.id,
    contract_number: current.contract_number,
    share_token: current.share_token,
    created_at: current.created_at,
  };

  const legacyPayload = mapContractToLegacyRow(merged);
  const { data: legacyUpdated, error: lErr } = await admin
    .from('pmoc_contracts')
    .update(legacyPayload)
    .eq('id', id)
    .select('*')
    .single();

  if (lErr || !legacyUpdated) {
    throw new Error(lErr?.message || 'Erro ao atualizar contrato.');
  }

  const mapped = mapLegacyRowToContract(legacyUpdated);
  if (!mapped) throw new Error('Falha ao mapear contrato atualizado.');
  return mapped;
}
