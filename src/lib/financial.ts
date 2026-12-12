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
  // Pagamentos (Asaas) & NFS-e
  asaas_payment_id?: string | null;
  asaas_customer_id?: string | null;
  payment_url?: string | null;
  pix_qr_code?: string | null;
  pix_copy_paste?: string | null;
  boleto_url?: string | null;
  nfse_id?: string | null;
  nfse_status?: string | null;
  nfse_number?: string | null;
  nfse_pdf_url?: string | null;
  nfse_xml_url?: string | null;
  nfse_error?: string | null;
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

const PAID_TAG_REGEX = /\|?\s*\[PAGO:([0-9]+(?:\.[0-9]+)?)\]/;

export function toCents(reais: number): number {
  return Math.round((Number(reais) || 0) * 100);
}

export function fromCents(cents: number): number {
  return Math.round(Number(cents) || 0) / 100;
}

export interface FinancialPaymentRow {
  id: string;
  entry_id: string;
  kind: 'payment' | 'refund';
  parent_payment_id?: string | null;
  amount_cents: number;
  payment_method: string;
  paid_at: string;
  payer_name?: string | null;
  payer_cpf_cnpj?: string | null;
  receipt_number: string;
  receipt_snapshot?: Record<string, any>;
  source: 'manual' | 'pix_direto' | 'asaas' | 'legacy_migration';
}

export interface EntryFinancialSummary {
  totalCents: number;
  legacyPaidCents: number;
  receivedCents: number;
  refundedCents: number;
  netPaidCents: number;
  remainingCents: number;
  effectiveStatus: FinancialEntryStatus;
}

/**
 * Calcula o resumo financeiro em centavos inteiros combinando pagamentos legados
 * ([PAGO:X] ou status='pago' sem tag) e registros em financial_payments (com devoluções),
 * sem duplicar receita quando a migração idempotente (source='legacy_migration') já rodou.
 */
export function computeEntryFinancialSummary(
  entry: Pick<FinancialEntry, 'amount' | 'status' | 'notes' | 'due_date'>,
  payments: FinancialPaymentRow[] = []
): EntryFinancialSummary {
  const totalCents = Math.max(0, toCents(entry.amount));
  const hasLegacyMigrationRow = payments.some((p) => p.source === 'legacy_migration');

  let legacyPaidCents = 0;
  if (!hasLegacyMigrationRow && entry.status !== 'cancelado') {
    const m = (entry.notes || '').match(PAID_TAG_REGEX);
    if (m) {
      legacyPaidCents = Math.min(totalCents, Math.max(0, toCents(Number(m[1]))));
    } else if (entry.status === 'pago') {
      legacyPaidCents = totalCents;
    }
  }

  let receivedCents = legacyPaidCents;
  let refundedCents = 0;

  for (const p of payments) {
    const cents = Math.max(0, Math.round(Number(p.amount_cents) || 0));
    if (p.kind === 'refund') {
      refundedCents += cents;
    } else {
      receivedCents += cents;
    }
  }

  const netPaidCents = Math.max(0, receivedCents - refundedCents);
  const remainingCents = Math.max(0, totalCents - netPaidCents);

  let effectiveStatus: FinancialEntryStatus = 'pendente';
  if (entry.status === 'cancelado') {
    effectiveStatus = 'cancelado';
  } else if (totalCents > 0 && remainingCents === 0) {
    effectiveStatus = 'pago';
  } else {
    const today = new Date().toISOString().slice(0, 10);
    if (entry.due_date && entry.due_date < today) {
      effectiveStatus = 'atrasado';
    }
  }

  return {
    totalCents,
    legacyPaidCents,
    receivedCents,
    refundedCents,
    netPaidCents,
    remainingCents,
    effectiveStatus,
  };
}

/**
 * Retorna quanto já foi pago/recebido neste lançamento (suporta pagamento parcial na mesma linha).
 */
export function getEntryPaidAmount(entry: Pick<FinancialEntry, 'amount' | 'status' | 'notes'>): number {
  const total = Number(entry.amount) || 0;
  if (entry.status === 'pago') return total;
  if (entry.status === 'cancelado') return 0;
  const m = (entry.notes || '').match(PAID_TAG_REGEX);
  if (!m) return 0;
  const parsed = Number(m[1]);
  if (isNaN(parsed) || parsed <= 0) return 0;
  return Math.min(total, parsed);
}

export function setPaidAmountInNotes(notes: string | null | undefined, paidAmount: number): string {
  const cleaned = (notes || '').replace(/\|?\s*\[PAGO:[0-9]+(?:\.[0-9]+)?\]/g, '').replace(/\s*\|\s*$/, '').trim();
  if (paidAmount <= 0) return cleaned;
  const tag = `[PAGO:${paidAmount.toFixed(2)}]`;
  return cleaned ? `${cleaned} | ${tag}` : tag;
}

export function stripPaidAmountTag(notes?: string | null): string {
  if (!notes) return '';
  return notes.replace(/\|?\s*\[PAGO:[0-9]+(?:\.[0-9]+)?\]/g, '').replace(/\s*\|\s*$/, '').trim();
}
