import { createAdminSupabase } from '@/lib/supabase/server';
import { sanitizePostgrestValue } from '@/lib/security';

export interface PmocEquipment {
  tag: string; // Ex: AC-01
  environment: string; // Ex: Salão de Vendas, CPD / Servidores, Diretoria
  brand: string; // Ex: Daikin, Elgin, Springer Midea
  model?: string;
  capacity_btu: string; // Ex: 36.000 BTUs
  serial_number?: string;
  gas_type?: string; // Ex: R-410A, R-32
}

export interface PmocContract {
  id: string;
  contract_number: string;
  customer_name: string;
  customer_document?: string;
  customer_phone?: string;
  customer_address?: string;
  customer_city?: string;
  responsible_name: string;
  technical_registry?: string;
  frequency: 'mensal' | 'bimestral' | 'trimestral' | 'semestral';
  monthly_amount: number;
  status: 'ativo' | 'pausado' | 'cancelado';
  start_date?: string;
  next_visit_date?: string;
  last_visit_date?: string;
  equipment_list: PmocEquipment[];
  technician_notes?: string;
  share_token: string;
  created_at: string;
}

export const SAMPLE_PMOC_CONTRACTS: PmocContract[] = [
  {
    id: 'pmoc-001',
    contract_number: 'PMOC-2026-001',
    customer_name: 'Supermercado Central de Indaiatuba',
    customer_document: '12.345.678/0001-99',
    customer_phone: '(19) 98888-7777',
    customer_address: 'Av. Presidente Vargas, 1450',
    customer_city: 'Indaiatuba',
    responsible_name: 'William Andrade Mata',
    technical_registry: 'CFT/CRT SP 54075847',
    frequency: 'mensal',
    monthly_amount: 1450.0,
    status: 'ativo',
    start_date: '2026-01-15',
    next_visit_date: '2026-12-15',
    last_visit_date: '2026-11-15',
    share_token: 'pmoc_supermercado_central_2026',
    created_at: '2026-01-15T10:00:00Z',
    technician_notes: 'Plano com 4 máquinas de grande porte. Higienização mensal com laudo para vigilância sanitária.',
    equipment_list: [
      {
        tag: 'AC-01',
        environment: 'Salão de Vendas (Entrada)',
        brand: 'Elgin',
        model: 'Cassete Inverter',
        capacity_btu: '60.000 BTUs',
        gas_type: 'R-410A',
      },
      {
        tag: 'AC-02',
        environment: 'Salão de Vendas (Fundos)',
        brand: 'Elgin',
        model: 'Piso Teto Eco',
        capacity_btu: '60.000 BTUs',
        gas_type: 'R-410A',
      },
      {
        tag: 'AC-03',
        environment: 'Sala do Servidor / CPD',
        brand: 'Daikin',
        model: 'Hi Wall Advance Inverter',
        capacity_btu: '18.000 BTUs',
        gas_type: 'R-32',
      },
      {
        tag: 'AC-04',
        environment: 'Administração / Escritório',
        brand: 'LG',
        model: 'Dual Inverter Voice',
        capacity_btu: '12.000 BTUs',
        gas_type: 'R-410A',
      },
    ],
  },
  {
    id: 'pmoc-002',
    contract_number: 'PMOC-2026-002',
    customer_name: 'Clínica Médica Santa Cecília',
    customer_document: '23.456.789/0001-10',
    customer_phone: '(19) 97777-6666',
    customer_address: 'Rua Candelária, 890 - Centro',
    customer_city: 'Indaiatuba',
    responsible_name: 'William Andrade Mata',
    technical_registry: 'CFT/CRT SP 54075847',
    frequency: 'mensal',
    monthly_amount: 890.0,
    status: 'ativo',
    start_date: '2026-02-01',
    next_visit_date: '2026-12-10',
    last_visit_date: '2026-11-10',
    share_token: 'pmoc_clinica_santa_cecilia_2026',
    created_at: '2026-02-01T14:30:00Z',
    technician_notes: 'Ambiente de saúde. Exige aplicação rigorosa de bactericida não tóxico homologado pela Anvisa.',
    equipment_list: [
      {
        tag: 'AC-01',
        environment: 'Recepção e Espera',
        brand: 'Springer Midea',
        model: 'AirVolution',
        capacity_btu: '24.000 BTUs',
        gas_type: 'R-410A',
      },
      {
        tag: 'AC-02',
        environment: 'Consultório 1',
        brand: 'Daikin',
        model: 'Inverter Eco',
        capacity_btu: '9.000 BTUs',
        gas_type: 'R-32',
      },
      {
        tag: 'AC-03',
        environment: 'Consultório 2',
        brand: 'Daikin',
        model: 'Inverter Eco',
        capacity_btu: '9.000 BTUs',
        gas_type: 'R-32',
      },
    ],
  },
];

/**
 * Busca todos os contratos PMOC no Supabase com fallback seguro para os dados de demonstração
 */
export async function getPmocContracts(): Promise<PmocContract[]> {
  try {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from('pmoc_contracts')
      .select('*')
      .not('contract_number', 'ilike', 'CONT-%')
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return data;
    }
  } catch (err) {
    // Fallback silencioso
  }

  return SAMPLE_PMOC_CONTRACTS;
}

/**
 * Busca um contrato PMOC específico por share_token ou id
 */
export async function getPmocContractByTokenOrId(identifier: string): Promise<PmocContract | null> {
  const safeId = sanitizePostgrestValue(identifier);
  if (!safeId) return null;

  try {
    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from('pmoc_contracts')
      .select('*')
      .or(`share_token.eq.${safeId},id.eq.${safeId}`)
      .maybeSingle();

    if (!error && data) {
      return data;
    }
  } catch (err) {
    // Fallback silencioso
  }

  const sample = SAMPLE_PMOC_CONTRACTS.find(
    (c) => c.share_token === identifier || c.id === identifier || c.contract_number === identifier
  );
  return sample || null;
}
