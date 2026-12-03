-- ============================================================================
-- FASE 2 — MIGRATION 01: FUNDAÇÃO SAAS MULTI-TENANT & MODELO COMERCIAL
-- ============================================================================
-- 100% aditiva e idempotente (Expand phase — não altera nem remove dados ativos).
-- Cria:
--   1. plans                   (catálogo de planos e limites/entitlements)
--   2. tenants                 (empresas contratantes / identidade white-label)
--   3. subscriptions           (assinaturas preparadas para billing futuro)
--   4. tenant_domains          (subdomínios e domínios personalizados)
--   5. tenant_memberships      (IAM N:N: usuário <-> empresa <-> papel)
--   6. platform_admins         (super-admins da plataforma SaaS)
--   7. tenant_pricing_configs  (tabela de preços isolada por tenant)
--   8. tenant_agenda_configs   (regras de agenda isoladas por tenant)
--   9. tenant_sequences        (numeração sequencial atômica por tenant)
--  10. ai_usage_logs           (controle de cota e custo de IA por tenant)
--  11. audit_logs              (garante schema consistente com src/lib/audit.ts)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Garante função genérica de updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. PLANOS COMERCIAIS (plans)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  price_monthly_cents INTEGER NOT NULL DEFAULT 0,
  price_yearly_cents INTEGER NOT NULL DEFAULT 0,
  max_users INTEGER NOT NULL DEFAULT 3,
  max_monthly_orders INTEGER, -- NULL = ilimitado
  max_monthly_ai_calls INTEGER NOT NULL DEFAULT 50,
  max_storage_mb INTEGER NOT NULL DEFAULT 2048,
  features JSONB NOT NULL DEFAULT '{
    "white_label": true,
    "pmoc": false,
    "inventory": false,
    "custom_domain": false,
    "ai_assistant": true,
    "scanner": true
  }'::jsonb,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.plans (slug, name, description, price_monthly_cents, price_yearly_cents, max_users, max_monthly_orders, max_monthly_ai_calls, max_storage_mb, features)
VALUES
  (
    'starter',
    'Starter',
    'Ideal para técnicos autônomos e pequenas equipes em estruturação.',
    14900, 149000, 3, 60, 50, 2048,
    '{"white_label": true, "pmoc": false, "inventory": false, "custom_domain": false, "ai_assistant": true, "scanner": true}'::jsonb
  ),
  (
    'pro',
    'Pro',
    'Para empresas estruturadas com comercial, equipe de campo, PMOC e estoque.',
    34900, 349000, 10, NULL, 300, 20480,
    '{"white_label": true, "pmoc": true, "inventory": true, "custom_domain": true, "ai_assistant": true, "scanner": true}'::jsonb
  ),
  (
    'enterprise',
    'Enterprise',
    'Operações de alto volume, frotas, franquias e integrações dedicadas.',
    79900, 799000, 999, NULL, 2000, 102400,
    '{"white_label": true, "pmoc": true, "inventory": true, "custom_domain": true, "ai_assistant": true, "scanner": true, "api_access": true}'::jsonb
  )
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. EMPRESAS / TENANTS (tenants)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  trade_name TEXT,
  cnpj TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  website TEXT,
  city TEXT,
  state TEXT,
  service_regions TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  pix_key TEXT,
  pix_key_type TEXT DEFAULT 'CNPJ',
  pix_receiver TEXT,
  pix_bank TEXT,
  warranty_days INTEGER NOT NULL DEFAULT 90,
  warranty_terms TEXT,
  responsible_name TEXT,
  technical_registry TEXT,
  primary_color TEXT NOT NULL DEFAULT '#0B2545',
  accent_color TEXT NOT NULL DEFAULT '#0EA5E9',
  logo_url TEXT,
  favicon_url TEXT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('trialing', 'active', 'past_due', 'suspended', 'canceled')),
  plan_id UUID REFERENCES public.plans(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenants_status ON public.tenants(status);
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON public.tenants(slug);

DROP TRIGGER IF EXISTS trg_tenants_updated_at ON public.tenants;
CREATE TRIGGER trg_tenants_updated_at
  BEFORE UPDATE ON public.tenants
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 3. ASSINATURAS (subscriptions — pronto para Asaas/Stripe na Fase 8)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL UNIQUE REFERENCES public.tenants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('trialing', 'active', 'past_due', 'suspended', 'canceled')),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly'
    CHECK (billing_cycle IN ('monthly', 'yearly', 'custom')),
  trial_ends_at TIMESTAMPTZ,
  current_period_start TIMESTAMPTZ DEFAULT now(),
  current_period_end TIMESTAMPTZ,
  grace_period_ends_at TIMESTAMPTZ,
  external_provider TEXT CHECK (external_provider IN ('manual', 'asaas', 'stripe', 'pagarme')),
  external_customer_id TEXT,
  external_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. DOMÍNIOS PERSONALIZADOS POR TENANT (tenant_domains)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  hostname TEXT NOT NULL UNIQUE,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tenant_domains_tenant_id ON public.tenant_domains(tenant_id);

-- ----------------------------------------------------------------------------
-- 5. VÍNCULOS USUÁRIO <-> TENANT (tenant_memberships — IAM N:N)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'technician'
    CHECK (role IN ('owner', 'admin', 'manager', 'commercial', 'technician')),
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('invited', 'active', 'suspended')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT tenant_memberships_tenant_user_key UNIQUE (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_tenant_memberships_user_id ON public.tenant_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_tenant_memberships_tenant_id ON public.tenant_memberships(tenant_id);

DROP TRIGGER IF EXISTS trg_tenant_memberships_updated_at ON public.tenant_memberships;
CREATE TRIGGER trg_tenant_memberships_updated_at
  BEFORE UPDATE ON public.tenant_memberships
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 6. SUPER-ADMINS DA PLATAFORMA (platform_admins)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. CONFIGURAÇÕES DE PREÇO ISOLADAS POR TENANT (tenant_pricing_configs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_pricing_configs (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_tenant_pricing_configs_updated_at ON public.tenant_pricing_configs;
CREATE TRIGGER trg_tenant_pricing_configs_updated_at
  BEFORE UPDATE ON public.tenant_pricing_configs
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 8. CONFIGURAÇÕES DE AGENDA ISOLADAS POR TENANT (tenant_agenda_configs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_agenda_configs (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_tenant_agenda_configs_updated_at ON public.tenant_agenda_configs;
CREATE TRIGGER trg_tenant_agenda_configs_updated_at
  BEFORE UPDATE ON public.tenant_agenda_configs
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 9. SEQUÊNCIAS ATÔMICAS POR TENANT (tenant_sequences)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tenant_sequences (
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('quote', 'work_order', 'pmoc')),
  year INTEGER NOT NULL,
  last_value INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (tenant_id, entity_type, year)
);

CREATE OR REPLACE FUNCTION public.next_tenant_sequence(
  p_tenant_id UUID,
  p_entity_type TEXT,
  p_year INTEGER DEFAULT EXTRACT(YEAR FROM now())::INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next INTEGER;
BEGIN
  INSERT INTO public.tenant_sequences (tenant_id, entity_type, year, last_value)
  VALUES (p_tenant_id, p_entity_type, p_year, 1)
  ON CONFLICT (tenant_id, entity_type, year)
  DO UPDATE SET last_value = public.tenant_sequences.last_value + 1
  RETURNING last_value INTO v_next;

  RETURN v_next;
END;
$$;

-- ----------------------------------------------------------------------------
-- 10. CONTROLE DE USO E COTA DE IA POR TENANT (ai_usage_logs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  feature TEXT NOT NULL, -- 'chat', 'scanner', 'document_process', 'lead_interpreter'
  model TEXT,
  tokens_in INTEGER NOT NULL DEFAULT 0,
  tokens_out INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd NUMERIC(10,6) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_tenant_month
  ON public.ai_usage_logs(tenant_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 11. AUDITORIA (audit_logs — alinhada com src/lib/audit.ts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs
  ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS entity_type TEXT,
  ADD COLUMN IF NOT EXISTS entity_id TEXT,
  ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created
  ON public.audit_logs(tenant_id, created_at DESC);
