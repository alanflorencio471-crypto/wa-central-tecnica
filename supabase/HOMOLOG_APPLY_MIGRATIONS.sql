-- === 20261204_01_financial_entries.sql ===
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


-- === 20261204_02_tenant_segment_and_billing.sql ===
-- ============================================================================
-- FASE 8 / MULTI-VERTICAL: SEGMENTO POR EMPRESA + BILLING RECORRENTE (ASAAS)
-- ============================================================================
-- 100% aditiva e idempotente.
-- ============================================================================

-- 1. Segmento de atuação por empresa (habilita/desabilita módulos específicos como PMOC/HVAC)
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS segment TEXT NOT NULL DEFAULT 'climatizacao'
  CHECK (segment IN ('climatizacao', 'eletrica', 'energia_solar', 'facilities', 'servicos_gerais'));

-- 2. Campos auxiliares de cobrança recorrente em subscriptions (Asaas / Stripe)
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS payment_url TEXT,
  ADD COLUMN IF NOT EXISTS last_payment_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS external_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS external_subscription_id TEXT;

CREATE INDEX IF NOT EXISTS idx_subscriptions_external_sub
  ON public.subscriptions(external_subscription_id)
  WHERE external_subscription_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';


-- === 20261205_01_marketing_campaigns.sql ===
-- ============================================================================
-- MÓDULO MARKETING & CAMPANHAS (MULTI-TENANT · API-FIRST GOOGLE & META ADS)
-- ============================================================================
-- Preparado desde o dia 1 para sincronização direta via Google Ads API / Meta API
-- (external_campaign_id, sync_source, last_synced_at) e cruzamento com o ERP.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'google_ads'
    CHECK (channel IN ('google_ads', 'meta_ads', 'organico', 'indicacao', 'outro')),
  name TEXT NOT NULL,
  external_campaign_id TEXT,
  sync_source TEXT NOT NULL DEFAULT 'manual'
    CHECK (sync_source IN ('manual', 'google_ads_api', 'meta_ads_api')),
  status TEXT NOT NULL DEFAULT 'ativa'
    CHECK (status IN ('ativa', 'pausada', 'concluida')),
  period_start DATE NOT NULL DEFAULT CURRENT_DATE,
  period_end DATE,
  spend NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (spend >= 0),
  impressions INTEGER NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  leads_reported INTEGER NOT NULL DEFAULT 0 CHECK (leads_reported >= 0),
  notes TEXT,
  last_synced_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_tenant
  ON public.marketing_campaigns(tenant_id, period_start DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketing_campaigns_external
  ON public.marketing_campaigns(tenant_id, channel, external_campaign_id)
  WHERE external_campaign_id IS NOT NULL;

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "marketing_campaigns_tenant_manager" ON public.marketing_campaigns;
CREATE POLICY "marketing_campaigns_tenant_manager" ON public.marketing_campaigns
  FOR ALL TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial')
  )
  WITH CHECK (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial')
  );

GRANT ALL ON public.marketing_campaigns TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_campaigns TO authenticated;

NOTIFY pgrst, 'reload schema';


-- === 20261207_01_payments_and_nfse.sql ===
-- =============================================================================
-- PAGAMENTOS (PIX / BOLETO / CARTAO) E EMISSAO DE NFS-e POR TENANT (ASAAS v3)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.tenant_payment_configs (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'asaas',
  environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  asaas_api_key TEXT,
  asaas_webhook_token TEXT,
  nfse_municipal_service_id TEXT,
  nfse_municipal_service_code TEXT,
  nfse_municipal_service_name TEXT,
  nfse_iss_rate NUMERIC(5,2) NOT NULL DEFAULT 2.00,
  nfse_auto_issue BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tenant_payment_configs ENABLE ROW LEVEL SECURITY;

-- Segredos de API ficam restritos ao service_role no servidor (nunca expostos ao browser)
GRANT ALL ON public.tenant_payment_configs TO service_role;

ALTER TABLE public.financial_entries
  ADD COLUMN IF NOT EXISTS asaas_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS asaas_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS payment_url TEXT,
  ADD COLUMN IF NOT EXISTS pix_qr_code TEXT,
  ADD COLUMN IF NOT EXISTS pix_copy_paste TEXT,
  ADD COLUMN IF NOT EXISTS boleto_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_id TEXT,
  ADD COLUMN IF NOT EXISTS nfse_status TEXT,
  ADD COLUMN IF NOT EXISTS nfse_number TEXT,
  ADD COLUMN IF NOT EXISTS nfse_pdf_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_xml_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_error TEXT;

CREATE INDEX IF NOT EXISTS idx_financial_entries_asaas_payment_id
  ON public.financial_entries(asaas_payment_id)
  WHERE asaas_payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_financial_entries_nfse_id
  ON public.financial_entries(nfse_id)
  WHERE nfse_id IS NOT NULL;


-- === 20261207_02_nuvem_fiscal_nfse.sql ===
-- =============================================================================
-- CONECTOR NUVEM FISCAL (EMISSOR NACIONAL MEI / PREFEITURAS) + CERTIFICADO A1
-- =============================================================================

ALTER TABLE public.tenant_payment_configs
  ADD COLUMN IF NOT EXISTS nfse_provider TEXT NOT NULL DEFAULT 'asaas'
    CHECK (nfse_provider IN ('asaas', 'nuvem_fiscal', 'manual_mei')),
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_env TEXT NOT NULL DEFAULT 'sandbox'
    CHECK (nuvem_fiscal_env IN ('sandbox', 'production')),
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_client_id TEXT,
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_client_secret TEXT,
  ADD COLUMN IF NOT EXISTS nfse_ctrib_nac TEXT DEFAULT '140101',
  ADD COLUMN IF NOT EXISTS nfse_inscricao_municipal TEXT,
  ADD COLUMN IF NOT EXISTS nfse_regime_tributario TEXT DEFAULT 'mei',
  ADD COLUMN IF NOT EXISTS nfse_cert_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nfse_cert_valid_until TIMESTAMPTZ;


-- === 20261208_01_tenant_modules.sql ===
-- =============================================================================
-- MODULOS CONFIGURAVEIS POR EMPRESA (TENANT FEATURE FLAGS) + PORTFÓLIO CLIENTES
-- =============================================================================

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS enabled_modules JSONB;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS cpf_cnpj TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;


-- === 20261208_02_expand_segments_check.sql ===
-- Expande o CHECK constraint de tenants.segment para aceitar todos os novos segmentos
ALTER TABLE public.tenants DROP CONSTRAINT IF EXISTS tenants_segment_check;
ALTER TABLE public.tenants
  ADD CONSTRAINT tenants_segment_check
  CHECK (segment IN (
    'climatizacao',
    'educacao',
    'saude_estetica',
    'consultoria',
    'beleza_bem_estar',
    'eletrica',
    'energia_solar',
    'facilities',
    'servicos_gerais'
  ));


-- === 20261208_03_customer_dossier_records.sql ===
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


-- === 20261211_01_clinical_isolation.sql ===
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


-- === 20261211_02_align_plans_catalog.sql ===
-- Alinhamento do catálogo para NOVAS contratações, preservando 100% as condições vigentes dos tenants atuais.
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS custom_max_users integer,
  ADD COLUMN IF NOT EXISTS custom_price_monthly_cents integer,
  ADD COLUMN IF NOT EXISTS billing_confirmed boolean NOT NULL DEFAULT false;

-- 1. Snapshot das condições vigentes em tenants existentes antes de atualizar a tabela plans
UPDATE public.tenants t
SET
  custom_max_users = COALESCE(t.custom_max_users, p.max_users),
  custom_price_monthly_cents = COALESCE(t.custom_price_monthly_cents, p.price_monthly_cents)
FROM public.plans p
WHERE t.plan_id = p.id
  AND (t.custom_max_users IS NULL OR t.custom_price_monthly_cents IS NULL);

-- 2. Atualiza os planos padrão para novas contratações (Starter R$ 149 / 2 usuários; Profissional R$ 299 / 8 usuários)
UPDATE public.plans
SET
  name = 'Starter',
  price_monthly_cents = 14900,
  price_yearly_cents = 149000,
  max_users = 2,
  updated_at = NOW()
WHERE slug = 'starter';

UPDATE public.plans
SET
  name = 'Profissional',
  price_monthly_cents = 29900,
  price_yearly_cents = 299000,
  max_users = 8,
  updated_at = NOW()
WHERE slug = 'pro';

UPDATE public.plans
SET
  name = 'Enterprise',
  updated_at = NOW()
WHERE slug = 'enterprise';


-- === 20261211_03_financial_payments_and_receipts.sql ===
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
