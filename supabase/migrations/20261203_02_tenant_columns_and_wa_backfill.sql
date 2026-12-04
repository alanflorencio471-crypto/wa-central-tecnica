-- ============================================================================
-- FASE 2 — MIGRATION 02: TENANT_ID NAS TABELAS OPERACIONAIS + BACKFILL W.A.
-- ============================================================================
-- Estratégia Expand & Contract (Zero perda de dados):
--   1. Cria a W.A. Climatização como Tenant #1 (UUID canônico preservado)
--      copiando os dados reais de organization_settings.
--   2. Migra wa-pricing-config e wa-agenda-config para tabelas dedicadas.
--   3. Garante stock_items, stock_movements e customer_equipments vinculadas
--      a public.tenants(id) (sem DEFAULT hardcoded).
--   4. Adiciona tenant_id (NULL -> backfill W.A. -> NOT NULL sem DEFAULT)
--      em todas as tabelas operacionais.
--   5. Migra usuários atuais (profiles + user_roles + auth.users) para
--      tenant_memberships e platform_admins.
--   6. Troca UNIQUE globais por UNIQUE(tenant_id, numero) e cria índices.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. SEED DO TENANT #1 (W.A. CLIMATIZAÇÃO) A PARTIR DE ORGANIZATION_SETTINGS
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_wa_id UUID := '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  v_enterprise_plan_id UUID;
  v_org RECORD;
BEGIN
  SELECT id INTO v_enterprise_plan_id FROM public.plans WHERE slug = 'enterprise' LIMIT 1;

  IF to_regclass('public.organization_settings') IS NOT NULL THEN
    SELECT * INTO v_org
    FROM public.organization_settings
    WHERE slug = 'wa-climatizacao'
    LIMIT 1;
  END IF;

  INSERT INTO public.tenants (
    id, slug, company_name, trade_name, cnpj, phone, whatsapp, email, website,
    city, state, service_regions, pix_key, pix_key_type, pix_receiver, pix_bank,
    warranty_days, warranty_terms, responsible_name, technical_registry,
    primary_color, logo_url, status, plan_id
  ) VALUES (
    v_wa_id,
    'wa-climatizacao',
    COALESCE(v_org.company_name, 'W.A. Climatização'),
    COALESCE(v_org.trade_name, 'W.A. Climatização & Engenharia Térmica'),
    COALESCE(v_org.cnpj, '54.075.847/0001-64'),
    COALESCE(v_org.phone, '(19) 97101-1131'),
    COALESCE(v_org.whatsapp, '5519971011131'),
    COALESCE(v_org.email, 'william.a.climatizacao@gmail.com'),
    COALESCE(v_org.website, 'https://waarcondicionado.com.br'),
    COALESCE(v_org.city, 'Indaiatuba'),
    COALESCE(v_org.state, 'SP'),
    COALESCE(v_org.service_regions, ARRAY['Indaiatuba', 'Salto', 'Itu', 'Elias Fausto', 'Monte Mor']),
    COALESCE(v_org.pix_key, '54.075.847/0001-64'),
    COALESCE(v_org.pix_key_type, 'CNPJ'),
    COALESCE(v_org.pix_receiver, 'William Andrade Mata'),
    COALESCE(v_org.pix_bank, 'Nubank / Itaú'),
    COALESCE(v_org.warranty_days, 90),
    COALESCE(v_org.warranty_terms, 'Garantia legal de 90 dias sobre a mão de obra técnica conforme Art. 26 do CDC.'),
    'William Andrade Mata',
    'CFT/CRT SP 54075847',
    COALESCE(v_org.primary_color, '#0B2545'),
    v_org.logo_url,
    'active',
    v_enterprise_plan_id
  )
  ON CONFLICT (id) DO NOTHING;

  -- Assinatura Enterprise ativa para o Tenant #1
  IF v_enterprise_plan_id IS NOT NULL THEN
    INSERT INTO public.subscriptions (
      tenant_id, plan_id, status, billing_cycle, external_provider
    ) VALUES (
      v_wa_id, v_enterprise_plan_id, 'active', 'custom', 'manual'
    )
    ON CONFLICT (tenant_id) DO NOTHING;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 2. MIGRAR CONFIGS DE PREÇO E AGENDA (organization_settings -> tabelas próprias)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_wa_id UUID := '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  v_pricing_raw TEXT;
  v_agenda_raw TEXT;
BEGIN
  IF to_regclass('public.organization_settings') IS NOT NULL THEN
    SELECT warranty_terms INTO v_pricing_raw
    FROM public.organization_settings
    WHERE slug = 'wa-pricing-config'
    LIMIT 1;

    IF v_pricing_raw IS NOT NULL AND left(trim(v_pricing_raw), 1) = '{' THEN
      INSERT INTO public.tenant_pricing_configs (tenant_id, config)
      VALUES (v_wa_id, v_pricing_raw::jsonb)
      ON CONFLICT (tenant_id) DO NOTHING;
    END IF;

    SELECT warranty_terms INTO v_agenda_raw
    FROM public.organization_settings
    WHERE slug = 'wa-agenda-config'
    LIMIT 1;

    IF v_agenda_raw IS NOT NULL AND left(trim(v_agenda_raw), 1) = '{' THEN
      INSERT INTO public.tenant_agenda_configs (tenant_id, config)
      VALUES (v_wa_id, v_agenda_raw::jsonb)
      ON CONFLICT (tenant_id) DO NOTHING;
    END IF;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 3. GARANTIR TABELAS DE ESTOQUE E EQUIPAMENTOS (stock_* / customer_equipments)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('pipe', 'gas', 'bracket', 'electrical', 'tool', 'chemical', 'part')),
  unit TEXT NOT NULL DEFAULT 'un',
  cost_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  sale_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  stock_central NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  stock_vehicle NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  min_stock_alert NUMERIC(10,2) NOT NULL DEFAULT 5.00,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT stock_items_tenant_code_key UNIQUE (tenant_id, code)
);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  item_id UUID NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('in_purchase', 'out_work_order', 'transfer_to_vehicle', 'transfer_to_central', 'adjustment')),
  quantity NUMERIC(10,2) NOT NULL,
  from_location TEXT,
  to_location TEXT,
  work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL,
  technician_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  performed_by TEXT,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_equipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  brand TEXT NOT NULL,
  model TEXT,
  serial_number TEXT,
  capacity_btu TEXT,
  refrigerant_gas TEXT,
  installation_date DATE,
  warranty_until DATE,
  last_maintenance_at TIMESTAMPTZ,
  environment_location TEXT,
  qr_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(12), 'hex'),
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. ADICIONAR TENANT_ID E FAZER BACKFILL NAS TABELAS OPERACIONAIS EXISTENTES
--    (Sem DEFAULT hardcoded para evitar vazamento silencioso para a W.A.)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_wa_id UUID := '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  v_tbl TEXT;
  v_tables TEXT[] := ARRAY[
    'customers',
    'quotes',
    'work_orders',
    'work_order_events',
    'pmoc_contracts',
    'favorites',
    'audit_logs'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_tables LOOP
    IF to_regclass('public.' || v_tbl) IS NOT NULL THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.tenants(id) ON DELETE RESTRICT',
        v_tbl
      );
      -- Remove eventual default hardcoded legado
      EXECUTE format(
        'ALTER TABLE public.%I ALTER COLUMN tenant_id DROP DEFAULT',
        v_tbl
      );
      -- Backfill seguro para registros existentes da W.A.
      EXECUTE format(
        'UPDATE public.%I SET tenant_id = %L WHERE tenant_id IS NULL',
        v_tbl, v_wa_id
      );
      -- Torna obrigatório em todas as tabelas operacionais (exceto audit_logs que pode ter eventos globais de plataforma)
      IF v_tbl <> 'audit_logs' THEN
        EXECUTE format(
          'ALTER TABLE public.%I ALTER COLUMN tenant_id SET NOT NULL',
          v_tbl
        );
      END IF;
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 5. MIGRAR USUÁRIOS EXISTENTES PARA TENANT_MEMBERSHIPS E PLATFORM_ADMINS
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_wa_id UUID := '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  v_rec RECORD;
  v_role TEXT;
BEGIN
  FOR v_rec IN
    SELECT
      u.id AS user_id,
      u.email,
      u.raw_app_meta_data,
      u.raw_user_meta_data,
      ur.role::text AS db_role,
      p.status AS profile_status
    FROM auth.users u
    LEFT JOIN public.user_roles ur ON ur.user_id = u.id
    LEFT JOIN public.profiles p ON p.id = u.id
  LOOP
    -- Determina o papel real preservando comercial e admin
    IF v_rec.db_role = 'admin' THEN
      v_role := CASE
        WHEN lower(coalesce(v_rec.email, '')) IN ('admin@waarcondicionado.com.br', 'william@waarcondicionado.com.br') THEN 'owner'
        ELSE 'admin'
      END;
    ELSIF coalesce(v_rec.raw_app_meta_data->>'role', v_rec.raw_user_meta_data->>'role') = 'commercial' THEN
      v_role := 'commercial';
    ELSE
      v_role := 'technician';
    END IF;

    INSERT INTO public.tenant_memberships (tenant_id, user_id, role, status)
    VALUES (
      v_wa_id,
      v_rec.user_id,
      v_role,
      CASE WHEN coalesce(v_rec.profile_status, 'active') = 'active' THEN 'active' ELSE 'suspended' END
    )
    ON CONFLICT (tenant_id, user_id) DO NOTHING;

    -- Registra EXCLUSIVAMENTE o proprietário da plataforma SaaS (Alan Florêncio Souza) como ADM Master
    IF lower(coalesce(v_rec.email, '')) = 'alanflorencio471@gmail.com' THEN
      INSERT INTO public.platform_admins (user_id, notes)
      VALUES (v_rec.user_id, 'Proprietário / ADM Master da Plataforma SaaS (Alan Florêncio Souza)')
      ON CONFLICT (user_id) DO NOTHING;
    END IF;
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 6. TROCAR UNIQUE GLOBAIS POR UNIQUE(tenant_id, numero) + ÍNDICES COMPOSTOS
-- ----------------------------------------------------------------------------
-- quotes: quote_number único por tenant
ALTER TABLE public.quotes DROP CONSTRAINT IF EXISTS quotes_quote_number_key;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'quotes_tenant_quote_number_key'
  ) THEN
    ALTER TABLE public.quotes
      ADD CONSTRAINT quotes_tenant_quote_number_key UNIQUE (tenant_id, quote_number);
  END IF;
END $$;

-- work_orders: order_number único por tenant
ALTER TABLE public.work_orders DROP CONSTRAINT IF EXISTS work_orders_order_number_key;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'work_orders_tenant_order_number_key'
  ) THEN
    ALTER TABLE public.work_orders
      ADD CONSTRAINT work_orders_tenant_order_number_key UNIQUE (tenant_id, order_number);
  END IF;
END $$;

-- pmoc_contracts: contract_number único por tenant
ALTER TABLE public.pmoc_contracts DROP CONSTRAINT IF EXISTS pmoc_contracts_contract_number_key;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'pmoc_contracts_tenant_contract_number_key'
  ) THEN
    ALTER TABLE public.pmoc_contracts
      ADD CONSTRAINT pmoc_contracts_tenant_contract_number_key UNIQUE (tenant_id, contract_number);
  END IF;
END $$;

-- Índices compostos de performance para queries multi-tenant
CREATE INDEX IF NOT EXISTS idx_customers_tenant_phone ON public.customers(tenant_id, phone);
CREATE INDEX IF NOT EXISTS idx_quotes_tenant_created ON public.quotes(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_tenant_status ON public.quotes(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_created ON public.work_orders(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_scheduled ON public.work_orders(tenant_id, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_status ON public.work_orders(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_work_order_events_tenant_wo ON public.work_order_events(tenant_id, work_order_id);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_tenant_status ON public.pmoc_contracts(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_stock_items_tenant ON public.stock_items(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_item ON public.stock_movements(tenant_id, item_id);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_tenant_cust ON public.customer_equipments(tenant_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_favorites_tenant_user ON public.favorites(tenant_id, user_id);
