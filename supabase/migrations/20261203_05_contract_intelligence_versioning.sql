-- ============================================================================
-- MIGRATION 05: INTELIGÊNCIA CONTRATUAL, BIBLIOTECA DE CLÁUSULAS E VERSIONAMENTO
-- ============================================================================
-- Evolui `public.service_contracts` com versionamento imutável, histórico de
-- alterações, exceções justificadas e cria `public.contract_clause_library`
-- para customização multi-tenant da biblioteca central de cláusulas.
-- ============================================================================

ALTER TABLE IF EXISTS public.service_contracts
  ADD COLUMN IF NOT EXISTS relationship_mode TEXT DEFAULT 'direto_b2b',
  ADD COLUMN IF NOT EXISTS template_id TEXT DEFAULT 'personalizado',
  ADD COLUMN IF NOT EXISTS template_version TEXT DEFAULT '2.0.0',
  ADD COLUMN IF NOT EXISTS frequency TEXT DEFAULT 'mensal',
  ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS signed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS signed_by TEXT,
  ADD COLUMN IF NOT EXISTS end_client_is_intervening BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payment_due_day INTEGER,
  ADD COLUMN IF NOT EXISTS late_fee_pct NUMERIC(5,2) DEFAULT 2.00,
  ADD COLUMN IF NOT EXISTS monthly_interest_pct NUMERIC(5,2) DEFAULT 1.00,
  ADD COLUMN IF NOT EXISTS suspension_days INTEGER DEFAULT 10,
  ADD COLUMN IF NOT EXISTS acceptance_days INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS forum_city TEXT,
  ADD COLUMN IF NOT EXISTS additional_hour_rate NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS versions JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS audit_trail JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS validation_exceptions JSONB NOT NULL DEFAULT '[]'::jsonb;

-- Biblioteca de Cláusulas customizável por Tenant (NULL = padrão global da plataforma)
CREATE TABLE IF NOT EXISTS public.contract_clause_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('financeira', 'comercial', 'operacional', 'tecnica', 'trabalhista_sst', 'juridica')),
  title TEXT NOT NULL,
  purpose TEXT,
  body TEXT NOT NULL,
  applicable_templates TEXT[] NOT NULL DEFAULT ARRAY['all'],
  applicable_relationships TEXT[] NOT NULL DEFAULT ARRAY['all'],
  version TEXT NOT NULL DEFAULT '2.0',
  legal_status TEXT NOT NULL DEFAULT 'padrao_sistema'
    CHECK (legal_status IN ('padrao_sistema', 'revisao_juridica_recomendada', 'aprovada_juridico')),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clause_library_tenant_code
  ON public.contract_clause_library(tenant_id, code);

ALTER TABLE public.contract_clause_library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "clause_library_read" ON public.contract_clause_library;
CREATE POLICY "clause_library_read" ON public.contract_clause_library
  FOR SELECT TO authenticated
  USING (tenant_id IS NULL OR tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "clause_library_tenant_write" ON public.contract_clause_library;
CREATE POLICY "clause_library_tenant_write" ON public.contract_clause_library
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  WITH CHECK (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'));

-- Garante todos os status do ciclo contratual v2 (rascunho -> em_revisao -> aprovado_assinatura -> assinado -> ativo)
ALTER TABLE public.service_contracts DROP CONSTRAINT IF EXISTS service_contracts_status_check;
ALTER TABLE public.service_contracts
  ADD CONSTRAINT service_contracts_status_check
  CHECK (status IN ('rascunho', 'em_revisao', 'aprovado_assinatura', 'assinado', 'enviado', 'ativo', 'pausado', 'encerrado'));
