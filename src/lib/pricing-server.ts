import { createAdminSupabase } from '@/lib/supabase/server';
import { DEFAULT_PRICING, mergePricing, PricingTable } from './pricing';

const PRICING_SLUG = 'wa-pricing-config';

export async function getPricingTable(
  fallbackClient?: any,
  tenantId?: string | null
): Promise<PricingTable> {
  try {
    const db = createAdminSupabase();

    // 1. Arquitetura Multi-Tenant: lê de tenant_pricing_configs quando disponível
    if (tenantId) {
      const { data: tenantCfg, error: tErr } = await db
        .from('tenant_pricing_configs')
        .select('config')
        .eq('tenant_id', tenantId)
        .maybeSingle();

      if (!tErr && tenantCfg?.config && Object.keys(tenantCfg.config).length > 0) {
        return mergePricing(tenantCfg.config);
      }
    }

    // 2. Fallback legado (organization_settings) enquanto Fase 2/3 não é aplicada ao banco
    let { data, error } = await db
      .from('organization_settings')
      .select('warranty_terms')
      .eq('slug', PRICING_SLUG)
      .maybeSingle();

    if (error && fallbackClient) {
      const retry = await fallbackClient
        .from('organization_settings')
        .select('warranty_terms')
        .eq('slug', PRICING_SLUG)
        .maybeSingle();
      data = retry.data;
    }

    if (!data?.warranty_terms) return { ...DEFAULT_PRICING };
    const parsed = JSON.parse(data.warranty_terms);
    return mergePricing(parsed);
  } catch {
    return { ...DEFAULT_PRICING };
  }
}

export async function savePricingTable(
  table: PricingTable,
  fallbackClient?: any,
  tenantId?: string | null
): Promise<PricingTable> {
  const clean = mergePricing(table);
  const admin = createAdminSupabase();

  // 1. Tenta salvar na tabela isolada tenant_pricing_configs (Multi-Tenant)
  if (tenantId) {
    const { error: upsertErr } = await admin
      .from('tenant_pricing_configs')
      .upsert(
        {
          tenant_id: tenantId,
          config: clean,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'tenant_id' }
      );

    if (!upsertErr) {
      return clean;
    }
  }

  // 2. Fallback legado para organization_settings caso tenant_pricing_configs ainda não exista
  const serialized = JSON.stringify(clean);

  const trySave = async (client: any) => {
    const { data: existing } = await client
      .from('organization_settings')
      .select('id')
      .eq('slug', PRICING_SLUG)
      .maybeSingle();

    if (existing?.id) {
      return client
        .from('organization_settings')
        .update({ warranty_terms: serialized, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
    }

    return client.from('organization_settings').insert({
      slug: PRICING_SLUG,
      company_name: 'Tabela de Preços',
      trade_name: 'Tabela de Preços',
      is_default: false,
      warranty_terms: serialized,
    });
  };

  let res = await trySave(admin);
  if (res.error && fallbackClient) {
    res = await trySave(fallbackClient);
  }
  if (res.error) throw new Error(res.error.message);

  return clean;
}
