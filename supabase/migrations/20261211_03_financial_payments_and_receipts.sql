-- Lote Financeiro: Beneficiários/Rateio por título + Pagamentos/Devoluções em centavos + Snapshot imutável de Recibo
CREATE TABLE IF NOT EXISTS public.financial_entry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.financial_entries(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  beneficiary_name text NOT NULL,
  beneficiary_cpf text,
  allocated_amount_cents integer NOT NULL CHECK (allocated_amount_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fei_entry ON public.financial_entry_items (tenant_id, entry_id);

CREATE TABLE IF NOT EXISTS public.financial_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entry_id uuid NOT NULL REFERENCES public.financial_entries(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'payment' CHECK (kind IN ('payment', 'refund')),
  parent_payment_id uuid REFERENCES public.financial_payments(id) ON DELETE SET NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  payment_method text NOT NULL DEFAULT 'PIX',
  paid_at date NOT NULL DEFAULT CURRENT_DATE,
  payer_name text,
  payer_cpf_cnpj text,
  receipt_number text NOT NULL,
  receipt_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'pix_direto', 'asaas', 'legacy_migration')),
  provider_payment_id text,
  notes text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_fp_tenant_receipt ON public.financial_payments (tenant_id, receipt_number);
CREATE INDEX IF NOT EXISTS idx_fp_entry ON public.financial_payments (tenant_id, entry_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_fp_legacy_once
  ON public.financial_payments (tenant_id, entry_id)
  WHERE source = 'legacy_migration';

ALTER TABLE public.financial_entry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_payments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.financial_entry_items FROM anon, authenticated;
REVOKE ALL ON public.financial_payments FROM anon, authenticated;

GRANT ALL ON public.financial_entry_items TO service_role;
GRANT ALL ON public.financial_payments TO service_role;
