-- ============================================================================
-- MÓDULO FINANCEIRO MULTI-TENANT (CONTAS A RECEBER, DESPESAS E FLUXO DE CAIXA)
-- ============================================================================
-- 100% isolado por tenant_id com RLS estrito (owner/admin do tenant) e GRANTs.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.financial_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('receita', 'despesa')),
  category TEXT NOT NULL DEFAULT 'Serviços Técnicos',
  description TEXT NOT NULL,
  counterparty TEXT, -- Cliente ou Fornecedor
  amount NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  due_date DATE NOT NULL DEFAULT CURRENT_DATE,
  paid_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pendente'
    CHECK (status IN ('pendente', 'pago', 'atrasado', 'cancelado')),
  payment_method TEXT DEFAULT 'PIX',
  source_type TEXT DEFAULT 'manual'
    CHECK (source_type IN ('manual', 'work_order', 'service_contract', 'pmoc_contract', 'quote')),
  source_id UUID,
  reference_month TEXT, -- YYYY-MM (para evitar duplicidade de cobrança mensal de contratos)
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_financial_entries_tenant_due
  ON public.financial_entries(tenant_id, due_date DESC);

CREATE INDEX IF NOT EXISTS idx_financial_entries_tenant_status
  ON public.financial_entries(tenant_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_financial_entries_contract_month
  ON public.financial_entries(tenant_id, source_type, source_id, reference_month)
  WHERE source_id IS NOT NULL AND reference_month IS NOT NULL;

ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "financial_entries_tenant_admin" ON public.financial_entries;
CREATE POLICY "financial_entries_tenant_admin" ON public.financial_entries
  FOR ALL TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager')
  )
  WITH CHECK (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager')
  );

GRANT ALL ON public.financial_entries TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_entries TO authenticated;

NOTIFY pgrst, 'reload schema';
