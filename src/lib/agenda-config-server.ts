import { AgendaAvailabilityConfig, DEFAULT_AGENDA_CONFIG, mergeAgendaConfig } from './agenda';

const AGENDA_CONFIG_SLUG = 'wa-agenda-config';

export async function getAgendaConfig(
  supabase: any,
  tenantId?: string | null
): Promise<AgendaAvailabilityConfig> {
  try {
    // 1. Arquitetura Multi-Tenant: lê de tenant_agenda_configs quando disponível
    if (tenantId) {
      const { data: tenantCfg, error: tErr } = await supabase
        .from('tenant_agenda_configs')
        .select('config')
        .eq('tenant_id', tenantId)
        .maybeSingle();

      if (!tErr && tenantCfg?.config && Object.keys(tenantCfg.config).length > 0) {
        return mergeAgendaConfig(tenantCfg.config);
      }
    }

    // 2. Fallback legado (organization_settings) enquanto Fase 2/3 não é aplicada
    const { data } = await supabase
      .from('organization_settings')
      .select('warranty_terms')
      .eq('slug', AGENDA_CONFIG_SLUG)
      .maybeSingle();

    if (data?.warranty_terms) {
      const parsed = JSON.parse(data.warranty_terms);
      return mergeAgendaConfig(parsed);
    }
  } catch {
    // Fallback para configuração padrão
  }
  return { ...DEFAULT_AGENDA_CONFIG };
}

export async function saveAgendaConfig(
  supabase: any,
  input: Partial<AgendaAvailabilityConfig>,
  tenantId?: string | null
): Promise<AgendaAvailabilityConfig> {
  const merged = mergeAgendaConfig(input);

  // 1. Tenta salvar na tabela isolada tenant_agenda_configs (Multi-Tenant)
  if (tenantId) {
    const { error: upsertErr } = await supabase
      .from('tenant_agenda_configs')
      .upsert(
        {
          tenant_id: tenantId,
          config: merged,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'tenant_id' }
      );

    if (!upsertErr) {
      return merged;
    }
  }

  // 2. Fallback legado para organization_settings
  const serialized = JSON.stringify(merged);

  const { data: existing } = await supabase
    .from('organization_settings')
    .select('id')
    .eq('slug', AGENDA_CONFIG_SLUG)
    .maybeSingle();

  if (existing?.id) {
    const { error } = await supabase
      .from('organization_settings')
      .update({
        warranty_terms: serialized,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from('organization_settings').insert({
      slug: AGENDA_CONFIG_SLUG,
      company_name: 'Agenda Config',
      is_default: false,
      warranty_terms: serialized,
    });
    if (error) throw new Error(error.message);
  }

  return merged;
}
