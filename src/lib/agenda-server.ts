import type { SupabaseClient } from '@supabase/supabase-js';
import { fromScheduledIso, todayIso } from './agenda';

const DEFAULT_TENANT = '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

/** Garante que exista uma OS vinculada ao orçamento aprovado e a retorna. */
export async function ensureWorkOrderForQuote(
  supabase: SupabaseClient,
  quote: any,
  note: string,
  tenantId?: string | null
): Promise<any | null> {
  const { data: existing } = await supabase
    .from('work_orders')
    .select('*')
    .eq('quote_id', quote.id)
    .maybeSingle();

  if (existing) return existing;

  const resolvedTenantId = tenantId || quote.tenant_id || DEFAULT_TENANT;
  const year = new Date().getFullYear();

  // Tenta numeração sequencial atômica por tenant (Fase 2 RPC); fallback para contagem
  let seqNum: number | null = null;
  try {
    const { data: rpcSeq, error: rpcErr } = await supabase.rpc('next_tenant_sequence', {
      p_tenant_id: resolvedTenantId,
      p_entity_type: 'work_order',
      p_year: year,
    });
    if (!rpcErr && typeof rpcSeq === 'number') {
      seqNum = rpcSeq;
    }
  } catch {
    seqNum = null;
  }

  if (seqNum === null) {
    const { count } = await supabase.from('work_orders').select('*', { count: 'exact', head: true });
    seqNum = (count || 0) + 1;
  }
  const orderNumber = `OS-${year}-${String(seqNum).padStart(3, '0')}`;

  // Técnico padrão apenas se for o tenant legado W.A.; em novos tenants, inicia livre para atribuição
  let defaultTech: { id: string; full_name: string } | null = null;
  if (resolvedTenantId === DEFAULT_TENANT) {
    const { data: tech } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('email', 'william@waarcondicionado.com.br')
      .maybeSingle();
    defaultTech = tech;
  }

  const payload: any = {
    order_number: orderNumber,
    quote_id: quote.id,
    customer_id: quote.customer_id,
    customer_name: quote.customer_name,
    customer_phone: quote.customer_phone,
    customer_address: quote.customer_address,
    customer_city: quote.customer_city,
    technician_id: defaultTech?.id || null,
    technician_name: defaultTech?.full_name || null,
    equipment_brand: quote.equipment_brand,
    equipment_model: quote.equipment_model,
    service_type: quote.service_type || 'instalacao',
    status: 'pendente',
    total_service: quote.total || 0,
    technician_notes: note,
  };

  let { data, error } = await supabase
    .from('work_orders')
    .insert({ tenant_id: resolvedTenantId, ...payload })
    .select()
    .single();

  if (error) {
    const retry = await supabase.from('work_orders').insert(payload).select().single();
    data = retry.data;
    error = retry.error;
  }
  if (error) throw error;
  return data;
}

/** Conta atendimentos já marcados por dia/período a partir de hoje, isolado por tenant. */
export async function getBookedCounts(
  supabase: SupabaseClient,
  excludeWorkOrderId?: string,
  tenantId?: string | null
): Promise<Record<string, number>> {
  const from = new Date(`${todayIso()}T00:00:00-03:00`).toISOString();

  let data: any[] | null = null;
  if (tenantId) {
    const scoped = await supabase
      .from('work_orders')
      .select('id, scheduled_for, status')
      .eq('tenant_id', tenantId)
      .gte('scheduled_for', from)
      .neq('status', 'cancelada');

    if (!scoped.error) {
      data = scoped.data;
    }
  }

  // Fallback enquanto a coluna tenant_id ainda não existe no banco ao vivo
  if (data === null) {
    const fallback = await supabase
      .from('work_orders')
      .select('id, scheduled_for, status')
      .gte('scheduled_for', from)
      .neq('status', 'cancelada');
    data = fallback.data;
  }

  const counts: Record<string, number> = {};
  (data || []).forEach((wo: any) => {
    if (excludeWorkOrderId && wo.id === excludeWorkOrderId) return;
    const s = fromScheduledIso(wo.scheduled_for);
    if (!s) return;
    const key = `${s.date}|${s.period}`;
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}
