export type FinancialEntryType = 'receita' | 'despesa';
export type FinancialEntryStatus = 'pendente' | 'pago' | 'atrasado' | 'cancelado';

export interface FinancialEntry {
  id: string;
  tenant_id: string;
  entry_type: FinancialEntryType;
  category: string;
  description: string;
  counterparty?: string | null;
  amount: number;
  due_date: string; // YYYY-MM-DD
  paid_at?: string | null;
  status: FinancialEntryStatus;
  payment_method?: string | null;
  source_type: 'manual' | 'work_order' | 'service_contract' | 'pmoc_contract' | 'quote';
  source_id?: string | null;
  reference_month?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface RecurringSourcePreview {
  source_type: 'service_contract' | 'pmoc_contract' | 'work_order';
  source_id: string;
  code: string;
  title: string;
  counterparty: string;
  amount: number;
  status: string;
  alreadyBilled: boolean;
}

export const RECEITA_CATEGORIES = [
  'Serviços Técnicos / OS',
  'Contrato Corporativo',
  'Contrato PMOC',
  'Instalação',
  'Venda de Peças / Equipamentos',
  'Visita Técnica',
  'Outras Receitas',
] as const;

export const DESPESA_CATEGORIES = [
  'Tráfego Pago / Google & Meta Ads (Reembolso)',
  'Repasse de Participação / Comissão',
  'Peças e Insumos (Gás, Cobre, Filtros)',
  'Combustível e Deslocamento',
  'Ferramentas e Equipamentos',
  'Mão de Obra / Terceiros / Comissão',
  'Impostos e NF',
  'Aluguel / Escritório / Fixo',
  'Marketing / Software',
  'Outras Despesas',
] as const;

export const PAYMENT_METHODS = [
  'PIX',
  'Boleto Bancário',
  'Transferência / TED',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Dinheiro',
] as const;

export function currentFinancialMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function effectiveEntryStatus(entry: Pick<FinancialEntry, 'status' | 'due_date'>): FinancialEntryStatus {
  if (entry.status === 'pago' || entry.status === 'cancelado') return entry.status;
  const today = new Date().toISOString().slice(0, 10);
  if (entry.due_date && entry.due_date < today) return 'atrasado';
  return 'pendente';
}
