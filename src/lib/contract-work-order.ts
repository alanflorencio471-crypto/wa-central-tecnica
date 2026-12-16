import crypto from 'crypto';
import { createAdminSupabase } from '@/lib/supabase/server';
import type { ServiceContract } from '@/lib/service-contracts-types';
import type { PmocContract } from '@/lib/pmoc';

export interface LinkedContractWorkOrder {
  id: string;
  order_number: string;
  status: string;
  scheduled_for?: string | null;
  share_token?: string | null;
  total_service?: number;
  created_at: string;
  contract_id: string;
}

function periodToTime(period?: string): string {
  if (period === 'manha') return '08:30';
  if (period === 'noite') return '18:30';
  return '13:30';
}

export function extractContractIdFromNotes(notes?: string | null): string | null {
  const m = String(notes || '').match(/\[CONTRATO_ID:([a-f0-9-]+)\]/i);
  return m ? m[1] : null;
}

export async function listWorkOrdersByContract(
  tenantId: string
): Promise<Record<string, LinkedContractWorkOrder[]>> {
  const admin = createAdminSupabase();
  const { data } = await admin
    .from('work_orders')
    .select('id, order_number, status, scheduled_for, share_token, total_service, technician_notes, created_at')
    .eq('tenant_id', tenantId)
    .neq('status', 'cancelada')
    .ilike('technician_notes', '%[CONTRATO_ID:%')
    .order('created_at', { ascending: false });

  const byContract: Record<string, LinkedContractWorkOrder[]> = {};
  for (const row of data || []) {
    const cid = extractContractIdFromNotes(row.technician_notes);
    if (!cid) continue;
    if (!byContract[cid]) byContract[cid] = [];
    byContract[cid].push({
      id: row.id,
      order_number: row.order_number,
      status: row.status,
      scheduled_for: row.scheduled_for,
      share_token: row.share_token,
      total_service: row.total_service,
      created_at: row.created_at,
      contract_id: cid,
    });
  }
  return byContract;
}

/**
 * Garante a geração de Ordem de Serviço (work_orders) a partir de um Contrato Corporativo fechado/ativo.
 * Idempotente no fechamento (não duplica se já houver OS aberta para o contrato, salvo forceNewCycle=true).
 */
export async function ensureWorkOrderForServiceContract(params: {
  tenantId: string;
  contract: ServiceContract;
  visitDate?: string | null;
  period?: 'manha' | 'tarde' | 'noite';
  forceNewCycle?: boolean;
}): Promise<{ workOrder: any; alreadyExisted: boolean }> {
  const { tenantId, contract, visitDate, period = 'manha', forceNewCycle = false } = params;
  const admin = createAdminSupabase();

  if (!forceNewCycle) {
    const { data: existingList } = await admin
      .from('work_orders')
      .select('*')
      .eq('tenant_id', tenantId)
      .neq('status', 'cancelada')
      .ilike('technician_notes', `%[CONTRATO_ID:${contract.id}]%`)
      .order('created_at', { ascending: false })
      .limit(1);

    if (existingList && existingList.length > 0) {
      return { workOrder: existingList[0], alreadyExisted: true };
    }
  }

  const year = new Date().getFullYear();
  const seq = Math.floor(Math.random() * 900) + 100;
  const cleanNum = String(contract.contract_number || 'CONT').replace(/^CONT-\d{4}-/i, '');
  const orderNumber = forceNewCycle
    ? `OS-CONT-${year}-${cleanNum}-${seq}`
    : `OS-${contract.contract_number || `CONT-${year}-${seq}`}`;

  const isSub =
    contract.relationship_mode === 'subcontratacao_b2b2b' &&
    contract.end_client_name &&
    contract.end_client_name !== contract.partner_name;

  const customerName = isSub
    ? `${contract.end_client_name} (${contract.partner_name})`
    : contract.partner_name || contract.end_client_name || 'Cliente Corporativo';

  const scopeItems = Array.isArray(contract.scope_items) ? contract.scope_items : [];
  const checklistItems =
    scopeItems.length > 0
      ? scopeItems.slice(0, 60).map((pt, idx) => ({
          id: String(idx + 1),
          label: `${pt.tag} — ${pt.label}${pt.location ? ` (${pt.location})` : ''}`,
          checked: false,
        }))
      : [
          { id: '1', label: 'Execução do escopo preventivo conforme contrato', checked: false },
          { id: '2', label: 'Verificação de funcionamento, limpeza e registro fotográfico', checked: false },
        ];

  const effDate = visitDate && /^\d{4}-\d{2}-\d{2}$/.test(visitDate) ? visitDate : null;
  const scheduledFor = effDate ? `${effDate}T${periodToTime(period)}:00-03:00` : null;

  const payload = {
    tenant_id: tenantId,
    order_number: orderNumber,
    customer_name: customerName,
    customer_phone: String(contract.partner_phone || '').replace(/\D/g, ''),
    customer_address: contract.end_client_address || contract.partner_address || null,
    customer_city: contract.end_client_city || 'Indaiatuba',
    service_type: 'manutencao',
    equipment_brand: `Contrato ${contract.contract_number}`,
    equipment_model:
      scopeItems.length > 0
        ? `${scopeItems.length} pontos/equipamentos (${contract.frequency})`
        : `${contract.title} (${contract.frequency})`,
    technician_notes: `[CONTRATO_ID:${contract.id}] ${contract.title} · Janela: ${
      contract.execution_window || 'Comercial'
    } · Pagamento: ${contract.payment_terms || ''}${contract.notes ? ` · Obs: ${contract.notes}` : ''}`,
    status: scheduledFor ? 'agendada' : 'pendente',
    scheduled_for: scheduledFor,
    total_service: Number(contract.monthly_amount) || 0,
    share_token: crypto.randomBytes(16).toString('hex'),
    checklist: { items: checklistItems },
  };

  const { data: created, error } = await admin
    .from('work_orders')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return { workOrder: created, alreadyExisted: false };
}

/**
 * Garante a geração de Ordem de Serviço (work_orders) a partir de um Contrato PMOC fechado/ativo.
 */
export async function ensureWorkOrderForPmocContract(params: {
  tenantId: string;
  contract: PmocContract & { id: string };
  forceNewCycle?: boolean;
}): Promise<{ workOrder: any; alreadyExisted: boolean }> {
  const { tenantId, contract, forceNewCycle = false } = params;
  const admin = createAdminSupabase();

  if (!forceNewCycle) {
    const { data: existingList } = await admin
      .from('work_orders')
      .select('*')
      .eq('tenant_id', tenantId)
      .neq('status', 'cancelada')
      .ilike('technician_notes', `%[CONTRATO_ID:${contract.id}]%`)
      .order('created_at', { ascending: false })
      .limit(1);

    if (existingList && existingList.length > 0) {
      return { workOrder: existingList[0], alreadyExisted: true };
    }
  }

  const year = new Date().getFullYear();
  const seq = Math.floor(Math.random() * 900) + 100;
  const orderNumber = `OS-PMOC-${year}-${seq}`;
  const eqList = Array.isArray(contract.equipment_list) ? contract.equipment_list : [];

  const checklistItems =
    eqList.length > 0
      ? eqList.slice(0, 60).map((eq, idx) => ({
          id: String(idx + 1),
          label: `${eq.tag} — ${eq.environment} (${eq.brand} ${eq.capacity_btu})`,
          checked: false,
        }))
      : [
          { id: '1', label: 'Higienização de bandejas com bactericida Anvisa', checked: false },
          { id: '2', label: 'Limpeza e desinfecção de serpentinas e filtros', checked: false },
          { id: '3', label: 'Desobstrução do dreno e medição elétrica', checked: false },
        ];

  const visitDate =
    contract.next_visit_date && /^\d{4}-\d{2}-\d{2}$/.test(contract.next_visit_date)
      ? contract.next_visit_date
      : null;
  const scheduledFor = visitDate ? `${visitDate}T08:30:00-03:00` : null;

  const osPayload = {
    tenant_id: tenantId,
    order_number: orderNumber,
    customer_name: contract.customer_name,
    customer_phone: String(contract.customer_phone || '').replace(/\D/g, ''),
    customer_address: contract.customer_address || null,
    customer_city: contract.customer_city || 'Indaiatuba',
    service_type: 'manutencao',
    equipment_brand: `Contrato ${contract.contract_number}`,
    equipment_model: `${eqList.length || 1} máquinas PMOC (${contract.frequency})`,
    technician_notes: `[CONTRATO_ID:${contract.id}] Visita Preventiva PMOC vinculada ao Contrato ${contract.contract_number}. Limpeza química de bandejas, filtros e verificação elétrica.`,
    status: scheduledFor ? 'agendada' : 'pendente',
    scheduled_for: scheduledFor,
    total_service: Number(contract.monthly_amount) || 0,
    share_token: crypto.randomBytes(16).toString('hex'),
    checklist: { items: checklistItems },
  };

  const { data: woData, error: woError } = await admin
    .from('work_orders')
    .insert(osPayload)
    .select('*')
    .single();

  if (woError) {
    throw new Error(woError.message);
  }

  return { workOrder: woData, alreadyExisted: false };
}
