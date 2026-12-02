import { AgendaAvailabilityConfig, DEFAULT_AGENDA_CONFIG, mergeAgendaConfig } from './agenda';

const AGENDA_CONFIG_SLUG = 'wa-agenda-config';

export async function getAgendaConfig(supabase: any): Promise<AgendaAvailabilityConfig> {
  try {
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
  input: Partial<AgendaAvailabilityConfig>
): Promise<AgendaAvailabilityConfig> {
  const merged = mergeAgendaConfig(input);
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
      company_name: 'WA Agenda Config',
      is_default: false,
      warranty_terms: serialized,
    });
    if (error) throw new Error(error.message);
  }

  return merged;
}
