import { cache } from 'react';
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
  accent_color?: string;
  logo_url?: string;
  warranty_terms: string;
  responsible_name?: string;
  technical_registry?: string;
  segment?: string;
  enabled_modules?: string[] | null;
}

export const BLANK_ORGANIZATION: OrganizationSettings = {
  slug: 'empresa',
  company_name: 'Minha Empresa',
  trade_name: '',
  cnpj: '',
  phone: '',
  whatsapp: '',
  email: '',
  website: '',
  city: '',
  state: 'SP',
  service_regions: [],
  pix_key: '',
  pix_key_type: 'CNPJ',
  pix_receiver: '',
  pix_bank: '',
  warranty_days: 0,
  primary_color: '#0B2545',
  warranty_terms: '',
  enabled_modules: null,
};

export const DEFAULT_ORGANIZATION: OrganizationSettings = {
  id: '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
  slug: 'wa-climatizacao',
  company_name: 'W.A. Climatização',
  trade_name: 'W.A. Climatização & Engenharia Térmica',
  cnpj: '54.075.847/0001-64',
  phone: '(19) 97101-1131',
  whatsapp: '5519971011131',
  email: 'william.a.climatizacao@gmail.com',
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
  logo_url:
    'https://bluqoskbzwylkaogijoq.supabase.co/storage/v1/object/public/work-order-media/tenant-logos/631cc317-1b0e-4ab7-b222-cd61a51cce8c/logo-wa-512.png',
  warranty_terms:
    'Garantia legal de 90 dias sobre a mão de obra técnica e conformidade com normas técnicas do fabricante e Art. 26 do Código de Defesa do Consumidor.',
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Busca as configurações da empresa prestadora no Supabase pelo UUID (id) ou pelo slug.
 * Caso ocorra erro ou o registro não exista, retorna as configurações padrão da W.A.
 */
export const getOrganizationSettings = cache(async (identifier = 'wa-climatizacao'): Promise<OrganizationSettings> => {
  try {
    const supabase = createAdminSupabase();

    // 1. Arquitetura Multi-Tenant: tenta ler da tabela `tenants` primeiro
    let tenantQuery = supabase.from('tenants').select('*');
    if (UUID_REGEX.test(identifier)) {
      tenantQuery = tenantQuery.eq('id', identifier);
    } else {
      tenantQuery = tenantQuery.eq('slug', identifier);
    }
    const { data: tenantData, error: tenantErr } = await tenantQuery.maybeSingle();

    if (!tenantErr && tenantData) {
      // Nunca herda telefone, WhatsApp, CNPJ ou PIX da W.A. Climatização em outras empresas!
      const base =
        tenantData.id === DEFAULT_ORGANIZATION.id || tenantData.slug === DEFAULT_ORGANIZATION.slug
          ? DEFAULT_ORGANIZATION
          : BLANK_ORGANIZATION;
      const merged: any = { ...base };
      for (const [k, v] of Object.entries(tenantData)) {
        if (v !== null && v !== undefined) {
          merged[k] = v;
        }
      }
      return merged as OrganizationSettings;
    }

    // 2. Fallback legado (organization_settings) enquanto Fase 2/3 não é aplicada
    let query = supabase.from('organization_settings').select('*');

    if (UUID_REGEX.test(identifier)) {
      query = query.eq('id', identifier);
    } else {
      query = query.eq('slug', identifier);
    }

    const { data, error } = await query.maybeSingle();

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
});
