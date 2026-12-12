-- Isolamento clínico por profissional responsável + vínculo de pagamentos por paciente
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS assigned_professional_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_customers_assigned_prof
  ON public.customers (tenant_id, assigned_professional_id);

ALTER TABLE public.customer_records
  ADD COLUMN IF NOT EXISTS professional_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_customer_records_prof
  ON public.customer_records (tenant_id, customer_id, professional_id);

ALTER TABLE public.tenant_memberships
  ADD COLUMN IF NOT EXISTS is_clinical_professional boolean NOT NULL DEFAULT false;

ALTER TABLE public.financial_entries
  ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_financial_entries_customer
  ON public.financial_entries (tenant_id, customer_id);
