import type { SupabaseClient } from '@supabase/supabase-js';
import { fromScheduledIso, todayIso } from './agenda';

const DEFAULT_TENANT = '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

/** Garante que exista uma OS vinculada ao orçamento aprovado e a retorna. */
export async function ensureWorkOrderForQuote(
  supabase: SupabaseClient,
  quote: any,
  note: string
): Promise<any | null> {
  const { data: existing } = await supabase
    .from('work_orders')
    .select('*')
    .eq('quote_id', quote.id)
    .maybeSingle();

  if (existing) return existing;

  const { count } = await supabase.from('work_orders').select('*', { count: 'exact', head: true });
  const orderNumber = `OS-2026-${String((count || 0) + 1).padStart(3, '0')}`;

  // Busca William Andrade como técnico padrão inicial
  const { data: defaultTech } = await supabase
    .from('profiles')
    .select('id, full_name')
    .eq('email', 'william@waarcondicionado.com.br')
    .maybeSingle();

  const payload: any = {
    order_number: orderNumber,
    quote_id: quote.id,
    customer_id: quote.customer_id,
    customer_name: quote.customer_name,
    customer_phone: quote.customer_phone,
    customer_address: quote.customer_address,
    customer_city: quote.customer_city,
    technician_id: defaultTech?.id || null,
    technician_name: defaultTech?.full_name || 'William Andrade',
    equipment_brand: quote.equipment_brand,
    equipment_model: quote.equipment_model,
    service_type: quote.service_type || 'instalacao',
    status: 'pendente',
    total_service: quote.total || 0,
    technician_notes: note,
  };

  let { data, error } = await supabase
    .from('work_orders')
    .insert({ tenant_id: quote.tenant_id || DEFAULT_TENANT, ...payload })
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

/** Conta atendimentos já marcados por dia/período a partir de hoje. */
export async function getBookedCounts(
  supabase: SupabaseClient,
  excludeWorkOrderId?: string
): Promise<Record<string, number>> {
  const from = new Date(`${todayIso()}T00:00:00-03:00`).toISOString();
  const { data } = await supabase
    .from('work_orders')
    .select('id, scheduled_for, status')
    .gte('scheduled_for', from)
    .neq('status', 'cancelada');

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
