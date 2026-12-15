-- Módulo Trilhas de Aprendizagem (Base Missão Eva) — Templates Reforço Escolar e Psicóloga
-- 100% aditivo, sem impacto em tenants de serviços técnicos (W.A. Climatização).

CREATE TABLE IF NOT EXISTS public.learning_trails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  share_token text NOT NULL UNIQUE,
  child_name text NOT NULL,
  age_group text NOT NULL DEFAULT '8-10',
  missions jsonb NOT NULL DEFAULT '[]'::jsonb,
  reviews jsonb NOT NULL DEFAULT '[]'::jsonb,
  telemetry jsonb NOT NULL DEFAULT '[]'::jsonb,
  check_ins jsonb NOT NULL DEFAULT '[]'::jsonb,
  badges jsonb NOT NULL DEFAULT '[]'::jsonb,
  speech_rate numeric NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  updated_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_trails_tenant_customer
  ON public.learning_trails (tenant_id, customer_id);

CREATE INDEX IF NOT EXISTS idx_learning_trails_token
  ON public.learning_trails (share_token);

ALTER TABLE public.learning_trails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_trails FROM anon, authenticated;
GRANT ALL ON public.learning_trails TO service_role;
