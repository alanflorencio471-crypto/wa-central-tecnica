import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial, isStaffRole } from '@/lib/security';
import {
  buildDefaultSstDocs,
  buildTemplateScope,
  CORPORATE_MARKER_PREFIX,
  createServiceContract,
  currentMonthKey,
  getServiceContractByIdOrToken,
  listServiceContracts,
  updateServiceContract,
} from '@/lib/service-contracts';
import {
  buildIntelligentClausesForContract,
  CLAUSE_LIBRARY_VERSION,
} from '@/lib/contracts-clause-library';
import { auditServiceContract } from '@/lib/contracts-validator';
import {
  ensureWorkOrderForServiceContract,
  listWorkOrdersByContract,
} from '@/lib/contract-work-order';
import type {
  ContractAuditEntry,
  ContractFrequency,
  ContractRelationship,
  ContractTemplateId,
  ContractVersionSnapshot,
  ServiceContract,
} from '@/lib/service-contracts-types';

export const dynamic = 'force-dynamic';

function makeSnapshot(c: ServiceContract, savedBy: string, summary: string): ContractVersionSnapshot {
  return {
    version: c.version || 1,
    template_version: c.template_version || CLAUSE_LIBRARY_VERSION,
    saved_at: new Date().toISOString(),
    saved_by: savedBy,
    summary,
    monthly_amount: Number(c.monthly_amount) || 0,
    scope_count: (c.scope_items || []).length,
    clauses_count: (c.clauses || []).filter((cl) => cl.enabled !== false).length,
    status: c.status,
    clauses: c.clauses || [],
  };
}

function makeAudit(userName: string, action: string, description: string): ContractAuditEntry {
  return {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    user_name: userName,
    action,
    description,
  };
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const id = searchParams.get('id');

    if (token) {
      const contract = await getServiceContractByIdOrToken({ token });
      if (!contract) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, contract });
    }

    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    if (id) {
      const contract = await getServiceContractByIdOrToken({ id });
      if (!contract) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, contract });
    }

    const [contracts, workOrdersByContract] = await Promise.all([
      listServiceContracts(authCtx.tenantId),
      listWorkOrdersByContract(authCtx.tenantId),
    ]);
    return NextResponse.json({ success: true, contracts, workOrdersByContract });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar contratos.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const userName = authCtx.profile?.full_name || authCtx.user?.email || 'Usuário';
    const body = await request.json();
    const action = body.action || 'create';

    // 1. Criar novo contrato corporativo (com Biblioteca Inteligente de Cláusulas)
    if (action === 'create') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão para criar contratos.' }, { status: 403 });
      }

      const year = new Date().getFullYear();
      const seq = Math.floor(Math.random() * 900) + 100;
      const contractNumber =
        body.contract_number && String(body.contract_number).startsWith(CORPORATE_MARKER_PREFIX)
          ? String(body.contract_number)
          : `${CORPORATE_MARKER_PREFIX}${year}-${seq}`;

      const templateId: ContractTemplateId =
        body.template_id || (body.preset === 'cag_puc' ? 'cag_filtros' : 'personalizado');
      const relationshipMode: ContractRelationship =
        body.relationship_mode ||
        (templateId === 'cag_filtros' ? 'subcontratacao_b2b2b' : 'direto_b2b');
      const frequency: ContractFrequency = body.frequency || 'mensal';

      const scopeItems =
        Array.isArray(body.scope_items) && body.scope_items.length > 0
          ? body.scope_items
          : buildTemplateScope(templateId, {
              qtdFiltroY: Number(body.qtd_filtro_y) || 39,
              qtdBombas: Number(body.qtd_bombas) || 5,
              qtdChillers: Number(body.qtd_chillers) || 7,
              qtdGeral: Number(body.qtd_geral) || 10,
            });

      const month = currentMonthKey();
      const baseDraft: Partial<ServiceContract> = {
        contract_number: contractNumber,
        title: body.title || 'Contrato de Manutenção Preventiva Corporativa',
        contract_type:
          templateId === 'cag_filtros'
            ? 'subcontratacao_cag'
            : templateId === 'personalizado'
            ? 'outro'
            : 'manutencao_corporativa',
        relationship_mode: relationshipMode,
        template_id: templateId,
        template_version: CLAUSE_LIBRARY_VERSION,
        frequency,
        status: body.status || 'rascunho',
        version: 1,
        is_locked: false,

        partner_name: body.partner_name || 'Empresa Contratante',
        partner_cnpj: body.partner_cnpj || '',
        partner_contact: body.partner_contact || '',
        partner_phone: body.partner_phone || '',
        partner_email: body.partner_email || '',
        partner_address: body.partner_address || '',

        end_client_name:
          relationshipMode === 'direto_b2b'
            ? body.end_client_name || body.partner_name || 'Cliente Corporativo'
            : body.end_client_name || 'Cliente Final',
        end_client_unit: body.end_client_unit || 'Unidade Principal',
        end_client_address: body.end_client_address || '',
        end_client_city: body.end_client_city || 'Campinas',
        end_client_is_intervening: Boolean(body.end_client_is_intervening),

        monthly_amount: Number(body.monthly_amount) || 0,
        payment_terms: body.payment_terms || '30 dias após emissão da NF',
        late_fee_pct: body.late_fee_pct !== undefined ? Number(body.late_fee_pct) : 2,
        monthly_interest_pct: body.monthly_interest_pct !== undefined ? Number(body.monthly_interest_pct) : 1,
        suspension_days: body.suspension_days !== undefined ? Number(body.suspension_days) : 10,
        acceptance_days: body.acceptance_days !== undefined ? Number(body.acceptance_days) : 5,
        forum_city: body.forum_city || `${body.end_client_city || 'Campinas'}/SP`,
        requires_nf: body.requires_nf !== false,
        duration_months: Number(body.duration_months) || 12,
        adjustment_index: body.adjustment_index || 'IPCA',
        notice_days: Number(body.notice_days) || 30,
        review_60_days: body.review_60_days !== false,
        execution_window: body.execution_window || 'Horário comercial (seg. a sex.)',
        monthly_hours_cap: Number(body.monthly_hours_cap) || 32,
        parts_responsibility:
          body.parts_responsibility ||
          'Contratante (peças, insumos específicos e corretivas fora do escopo)',
        start_date: body.start_date || new Date().toISOString().split('T')[0],
        scope_items: scopeItems,
      };

      const clauses =
        Array.isArray(body.clauses) && body.clauses.length > 0
          ? body.clauses
          : buildIntelligentClausesForContract(baseDraft);

      const contract = await createServiceContract(
        {
          ...(baseDraft as any),
          clauses,
          monthly_cycles: {
            [month]: {
              month,
              checks: {},
              visits: [],
              summary_notes: '',
            },
          },
          sst_docs:
            Array.isArray(body.sst_docs) && body.sst_docs.length > 0
              ? body.sst_docs
              : buildDefaultSstDocs(),
          versions: [],
          audit_trail: [
            makeAudit(
              userName,
              'create',
              `Contrato criado (v1) com template ${templateId} e ${clauses.length} cláusulas da Biblioteca Central.`
            ),
          ],
          validation_exceptions: [],
          notes: body.notes || '',
        },
        authCtx.tenantId
      );

      let workOrder: any = null;
      if (contract.status === 'ativo' || contract.status === 'assinado') {
        const resWo = await ensureWorkOrderForServiceContract({
          tenantId: authCtx.tenantId,
          contract,
          visitDate: contract.start_date || null,
        });
        workOrder = resWo.workOrder;
      }

      return NextResponse.json({ success: true, contract, workOrder }, { status: 201 });
    }

    // 2. Atualizar dados gerais / cláusulas / escopo / SST (100% editável na plataforma com snapshot automático de versão)
    if (action === 'update') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão para editar dados contratuais.' }, { status: 403 });
      }
      const { id, updates, bumpVersion = false, changeSummary } = body;
      if (!id || !updates) {
        return NextResponse.json({ error: 'id e updates são obrigatórios.' }, { status: 400 });
      }

      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const touchesContractualTerms = Boolean(
        updates.clauses ||
          updates.monthly_amount !== undefined ||
          updates.partner_name ||
          updates.partner_cnpj ||
          updates.payment_terms ||
          updates.title ||
          updates.frequency
      );

      // Se o contrato já estava assinado/ativo/travado e houve edição contratual, salva snapshot automático da versão anterior (aditivo/revisão) sem bloquear o usuário
      const shouldAutoVersion =
        bumpVersion || ((current.is_locked || current.status === 'assinado' || current.status === 'ativo') && touchesContractualTerms);

      const nextVersions = [...(current.versions || [])];
      let nextVersionNum = current.version || 1;
      if (shouldAutoVersion) {
        nextVersions.unshift(
          makeSnapshot(
            current,
            userName,
            changeSummary || `Snapshot preservado antes da edição na plataforma (v${nextVersionNum} -> v${nextVersionNum + 1})`
          )
        );
        nextVersionNum += 1;
      }

      const nextAudit = [
        makeAudit(
          userName,
          shouldAutoVersion ? 'new_version' : 'update',
          changeSummary ||
            (shouldAutoVersion
              ? `Contrato editado na plataforma -> v${nextVersionNum} gravada com histórico preservado.`
              : 'Dados contratuais atualizados.')
        ),
        ...(current.audit_trail || []),
      ].slice(0, 100);

      const contract = await updateServiceContract(id, {
        ...updates,
        is_locked: false,
        version: nextVersionNum,
        versions: nextVersions,
        audit_trail: nextAudit,
      });

      // Se o contrato foi fechado/ativado nesta atualização, garante automaticamente a geração da Ordem de Serviço
      let workOrder: any = null;
      let workOrderAlreadyExisted = false;
      const becameClosed =
        (contract.status === 'ativo' || contract.status === 'assinado') &&
        current.status !== 'ativo' &&
        current.status !== 'assinado';

      if (becameClosed) {
        const resWo = await ensureWorkOrderForServiceContract({
          tenantId: authCtx.tenantId,
          contract,
          visitDate: contract.start_date || null,
        });
        workOrder = resWo.workOrder;
        workOrderAlreadyExisted = resWo.alreadyExisted;
      }

      return NextResponse.json({ success: true, contract, workOrder, workOrderAlreadyExisted });
    }

    // 3. Aplicar Biblioteca Central de Cláusulas (cria nova versão preservando snapshot anterior)
    if (action === 'apply_library_clauses') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
      }
      const { id } = body;
      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const newClauses = buildIntelligentClausesForContract(current);
      const nextVersionNum = (current.version || 1) + 1;
      const nextVersions = [
        makeSnapshot(current, userName, `Versão v${current.version || 1} preservada antes de aplicar Biblioteca Central v${CLAUSE_LIBRARY_VERSION}`),
        ...(current.versions || []),
      ];
      const nextAudit = [
        makeAudit(
          userName,
          'apply_clause_library',
          `Biblioteca Central v${CLAUSE_LIBRARY_VERSION} aplicada (${newClauses.length} cláusulas) -> v${nextVersionNum}.`
        ),
        ...(current.audit_trail || []),
      ].slice(0, 100);

      const contract = await updateServiceContract(id, {
        clauses: newClauses,
        template_version: CLAUSE_LIBRARY_VERSION,
        version: nextVersionNum,
        versions: nextVersions,
        audit_trail: nextAudit,
      });

      return NextResponse.json({ success: true, contract });
    }

    // 4. Registrar exceção justificada para apontamento da auditoria
    if (action === 'approve_exception') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão para aprovar exceções.' }, { status: 403 });
      }
      const { id, issueId, justification } = body;
      if (!id || !issueId || !justification || String(justification).trim().length < 5) {
        return NextResponse.json(
          { error: 'Informe justificativa formal (mínimo 5 caracteres) para registrar exceção.' },
          { status: 400 }
        );
      }
      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const filtered = (current.validation_exceptions || []).filter((e) => e.issue_id !== issueId);
      const nextExceptions = [
        ...filtered,
        {
          issue_id: issueId,
          justification: String(justification).trim(),
          approved_by: userName,
          approved_at: new Date().toISOString(),
        },
      ];
      const nextAudit = [
        makeAudit(userName, 'approve_exception', `Exceção formal registrada para [${issueId}]: ${justification}`),
        ...(current.audit_trail || []),
      ].slice(0, 100);

      const contract = await updateServiceContract(id, {
        validation_exceptions: nextExceptions,
        audit_trail: nextAudit,
      });
      return NextResponse.json({ success: true, contract });
    }

    // 5. Liberar para assinatura ou Travar como Assinado (exige aprovação na Auditoria!)
    if (action === 'lock_signed') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
      }
      const { id, targetStatus = 'assinado' } = body;
      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const audit = auditServiceContract(current);
      if (!audit.canReleaseForSignature) {
        return NextResponse.json(
          {
            error: `Existem ${audit.unresolvedCriticals} apontamento(s) CRÍTICO(S) sem resolução ou exceção justificada. Resolva-os antes de liberar.`,
            audit,
          },
          { status: 422 }
        );
      }

      const isFinalLock = targetStatus === 'assinado';
      const nextVersions = [
        makeSnapshot(
          current,
          userName,
          isFinalLock ? `Documento travado como ASSINADO (v${current.version || 1})` : `Liberado para assinatura (v${current.version || 1})`
        ),
        ...(current.versions || []),
      ];
      const nextAudit = [
        makeAudit(
          userName,
          isFinalLock ? 'lock_signed' : 'approve_for_signature',
          isFinalLock
            ? `Contrato v${current.version || 1} marcado como ASSINADO e travado (imutável).`
            : `Contrato v${current.version || 1} aprovado na auditoria e liberado para assinatura (Score ${audit.score}/100).`
        ),
        ...(current.audit_trail || []),
      ].slice(0, 100);

      const contract = await updateServiceContract(id, {
        status: targetStatus,
        is_locked: false,
        signed_at: isFinalLock ? new Date().toISOString() : current.signed_at,
        signed_by: isFinalLock ? userName : current.signed_by,
        versions: nextVersions,
        audit_trail: nextAudit,
      });

      let workOrder: any = null;
      let workOrderAlreadyExisted = false;
      if (isFinalLock || targetStatus === 'ativo') {
        const resWo = await ensureWorkOrderForServiceContract({
          tenantId: authCtx.tenantId,
          contract,
          visitDate: contract.start_date || null,
        });
        workOrder = resWo.workOrder;
        workOrderAlreadyExisted = resWo.alreadyExisted;
      }

      return NextResponse.json({ success: true, contract, workOrder, workOrderAlreadyExisted });
    }

    // 5B. Fechar contrato e transformar em Ordem de Serviço (ou gerar nova OS de ciclo recorrente)
    if (action === 'close_and_generate_os') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
      }
      const { id, visitDate, period, forceNewCycle = false } = body;
      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      let updatedContract = current;
      if (current.status !== 'ativo' && current.status !== 'assinado') {
        const nextAudit = [
          makeAudit(
            userName,
            'close_contract',
            `Contrato fechado/ativado e convertido automaticamente em Ordem de Serviço.`
          ),
          ...(current.audit_trail || []),
        ].slice(0, 100);

        updatedContract = await updateServiceContract(id, {
          status: 'ativo',
          is_locked: false,
          signed_at: current.signed_at || new Date().toISOString(),
          signed_by: current.signed_by || userName,
          ...(visitDate !== undefined ? { start_date: visitDate || null } : {}),
          audit_trail: nextAudit,
        });
      }

      const { workOrder, alreadyExisted } = await ensureWorkOrderForServiceContract({
        tenantId: authCtx.tenantId,
        contract: updatedContract,
        visitDate: visitDate ? visitDate : null,
        period: ['manha', 'tarde', 'noite'].includes(period) ? period : 'manha',
        forceNewCycle: Boolean(forceNewCycle),
      });

      return NextResponse.json({
        success: true,
        contract: updatedContract,
        workOrder,
        workOrderAlreadyExisted: alreadyExisted,
      });
    }

    // 6. Dar baixa / registrar anomalia em 1 filtro do ciclo mensal
    if (action === 'check_filter') {
      if (!isStaffRole(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
      }
      const { id, month, tag, status, notes, photo_url } = body;
      if (!id || !month || !tag || !status) {
        return NextResponse.json({ error: 'id, month, tag e status são obrigatórios.' }, { status: 400 });
      }

      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const cycles = { ...(current.monthly_cycles || {}) };
      const cycle = cycles[month] || { month, checks: {}, visits: [], summary_notes: '' };
      cycle.checks = {
        ...cycle.checks,
        [tag]: {
          status,
          checked_at: new Date().toISOString(),
          technician_name: userName,
          notes: notes ?? cycle.checks?.[tag]?.notes ?? '',
          photo_url: photo_url ?? cycle.checks?.[tag]?.photo_url ?? '',
        },
      };
      cycles[month] = cycle;

      const contract = await updateServiceContract(id, { monthly_cycles: cycles });
      return NextResponse.json({ success: true, contract });
    }

    // 7. Registrar visita / turno
    if (action === 'add_visit') {
      if (!isStaffRole(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
      }
      const { id, month, visit } = body;
      if (!id || !month || !visit?.date) {
        return NextResponse.json({ error: 'id, month e visit.date são obrigatórios.' }, { status: 400 });
      }

      const current = await getServiceContractByIdOrToken({ id });
      if (!current) {
        return NextResponse.json({ error: 'Contrato não encontrado.' }, { status: 404 });
      }

      const cycles = { ...(current.monthly_cycles || {}) };
      const cycle = cycles[month] || { month, checks: {}, visits: [], summary_notes: '' };
      const newVisit = {
        id: `vis-${Date.now()}`,
        date: String(visit.date),
        start_time: String(visit.start_time || '18:00'),
        end_time: String(visit.end_time || '22:00'),
        hours: Number(visit.hours) || 4,
        technicians: String(visit.technicians || userName),
        notes: String(visit.notes || ''),
      };
      cycle.visits = [...(cycle.visits || []), newVisit];
      cycles[month] = cycle;

      const contract = await updateServiceContract(id, { monthly_cycles: cycles });
      return NextResponse.json({ success: true, contract });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao processar contrato.' }, { status: 500 });
  }
}
