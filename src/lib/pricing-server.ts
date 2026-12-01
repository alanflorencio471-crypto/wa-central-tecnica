import { createAdminSupabase } from '@/lib/supabase/server';
import { DEFAULT_PRICING, mergePricing, PricingTable } from './pricing';

const PRICING_SLUG = 'wa-pricing-config';

export async function getPricingTable(fallbackClient?: any): Promise<PricingTable> {
  try {
    const db = createAdminSupabase();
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

export async function savePricingTable(table: PricingTable, fallbackClient?: any): Promise<PricingTable> {
  const clean = mergePricing(table);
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
      company_name: 'Tabela de Preços W.A.',
      trade_name: 'Tabela de Preços W.A.',
      cnpj: '54.075.847/0001-64',
      phone: '(19) 97101-1131',
      whatsapp: '5519971011131',
      is_default: false,
      warranty_terms: serialized,
    });
  };

  const admin = createAdminSupabase();
  let res = await trySave(admin);
  if (res.error && fallbackClient) {
    res = await trySave(fallbackClient);
  }
  if (res.error) throw new Error(res.error.message);

  return clean;
}
