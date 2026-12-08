-- =============================================================================
-- DOSSIE / PRONTUARIO DE EVOLUCAO POR CLIENTE (AULAS, SESSOES, LAUDOS, LICOES)
-- + LINK PUBLICO DE TRANSPARENCIA PARA PAIS / CLIENTES
-- =============================================================================

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS share_token TEXT,
  ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

UPDATE public.customers
  SET share_token = encode(gen_random_bytes(16), 'hex')
  WHERE share_token IS NULL;

CREATE TABLE IF NOT EXISTS public.customer_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  record_date DATE NOT NULL DEFAULT CURRENT_DATE,
  record_type TEXT NOT NULL DEFAULT 'aula',
  title TEXT NOT NULL,
  summary TEXT,
  next_steps TEXT,
  status_tag TEXT NOT NULL DEFAULT 'evolucao' CHECK (status_tag IN ('excelente', 'evolucao', 'atencao')),
  visible_to_client BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_records_customer
  ON public.customer_records(customer_id, record_date DESC);

ALTER TABLE public.customer_records ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.customer_records TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_records TO authenticated;

DROP POLICY IF EXISTS "tenant_customer_records_all" ON public.customer_records;
CREATE POLICY "tenant_customer_records_all" ON public.customer_records
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = customer_records.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.status = 'active'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = customer_records.tenant_id
        AND tm.user_id = auth.uid()
        AND tm.status = 'active'
    )
  );
