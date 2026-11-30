import { createAdminSupabase } from '@/lib/supabase/server';

export interface OrganizationSettings {
  id?: string;
  slug: string;
  company_name: string;
  trade_name: string;
  cnpj: string;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  city: string;
  state: string;
  service_regions: string[];
  pix_key: string;
  pix_key_type: string;
  pix_receiver: string;
  pix_bank: string;
  warranty_days: number;
  primary_color: string;
  logo_url?: string;
  warranty_terms: string;
}

export const DEFAULT_ORGANIZATION: OrganizationSettings = {
  slug: 'wa-climatizacao',
  company_name: 'W.A. Climatização',
  trade_name: 'W.A. Climatização & Engenharia Térmica',
  cnpj: '54.075.847/0001-64',
  phone: '(19) 97101-1131',
  whatsapp: '5519971011131',
  email: 'contato@waarcondicionado.com.br',
  website: 'https://waarcondicionado.com.br',
  city: 'Indaiatuba',
  state: 'SP',
  service_regions: ['Indaiatuba', 'Salto', 'Itu', 'Elias Fausto', 'Monte Mor'],
  pix_key: '54.075.847/0001-64',
  pix_key_type: 'CNPJ',
  pix_receiver: 'William Andrade Mata',
  pix_bank: 'Nubank / Itaú',
  warranty_days: 90,
  primary_color: '#0B2545',
  warranty_terms:
    'Garantia legal de 90 dias sobre a mão de obra técnica e conformidade com normas técnicas do fabricante e Art. 26 do Código de Defesa do Consumidor.',
};

/**
 * Busca as configurações da empresa prestadora no Supabase.
 * Caso a tabela ainda não tenha sido populada ou ocorra erro, retorna as configurações padrão da W.A.
 */
export async function getOrganizationSettings(slug = 'wa-climatizacao'): Promise<OrganizationSettings> {
  try {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from('organization_settings')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && data) {
      return {
        ...DEFAULT_ORGANIZATION,
        ...data,
      };
    }
  } catch (err) {
    // Silently fall back to default
  }

  return DEFAULT_ORGANIZATION;
}
