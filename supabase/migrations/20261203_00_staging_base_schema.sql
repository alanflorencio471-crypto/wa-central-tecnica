-- ============================================================================
-- BOOTSTRAP DE STAGING — TABELAS BASE (100% IDEMPOTENTE: CREATE IF NOT EXISTS)
-- ============================================================================
-- Use este script APENAS em um projeto Supabase NOVO (Staging/Homologação)
-- ANTES de executar as migrations 01 a 05.
-- No banco de produção da W.A. Climatização essas tabelas já existem (e por
-- usar IF NOT EXISTS, este arquivo também é seguro caso rodado acidentalmente).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Perfis de usuários
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  phone TEXT,
  crea_cft TEXT,
  specialty TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  ai_daily_limit INTEGER NOT NULL DEFAULT 60,
  avatar_url TEXT,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Papéis legados (user_roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'technician',
  granted_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Configurações legadas da organização (organization_settings)
CREATE TABLE IF NOT EXISTS public.organization_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL DEFAULT 'W.A. Climatização',
  trade_name TEXT,
  cnpj TEXT,
  phone TEXT,
  whatsapp TEXT,
  email TEXT,
  website TEXT,
  city TEXT,
  state TEXT,
  service_regions TEXT[],
  pix_key TEXT,
  pix_key_type TEXT,
  pix_receiver TEXT,
  pix_bank TEXT,
  warranty_days INTEGER DEFAULT 90,
  warranty_terms TEXT,
  primary_color TEXT DEFAULT '#0B2545',
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Clientes
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  city TEXT,
  address TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Orçamentos (quotes)
CREATE TABLE IF NOT EXISTS public.quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_number TEXT NOT NULL UNIQUE,
  share_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_city TEXT,
  customer_address TEXT,
  service_type TEXT,
  equipment_brand TEXT,
  equipment_model TEXT,
  equipment_btus TEXT,
  quantity INTEGER DEFAULT 1,
  items JSONB DEFAULT '[]'::jsonb,
  subtotal NUMERIC(12,2) DEFAULT 0,
  total NUMERIC(12,2) DEFAULT 0,
  total_pix NUMERIC(12,2) DEFAULT 0,
  pix_discount_pct NUMERIC(5,2) DEFAULT 5,
  status TEXT NOT NULL DEFAULT 'Pendente',
  operator_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Ordens de Serviço (work_orders)
CREATE TABLE IF NOT EXISTS public.work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  share_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  customer_address TEXT,
  customer_city TEXT,
  equipment_brand TEXT,
  equipment_model TEXT,
  service_type TEXT,
  status TEXT NOT NULL DEFAULT 'pendente',
  technician_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  total_service NUMERIC(12,2) DEFAULT 0,
  technician_notes TEXT,
  scheduled_for TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  signature_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Eventos da OS (work_order_events)
CREATE TABLE IF NOT EXISTS public.work_order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  title TEXT,
  description TEXT,
  photo_url TEXT,
  extra_cost NUMERIC(12,2) DEFAULT 0,
  approved_by_client BOOLEAN DEFAULT false,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. Contratos PMOC (pmoc_contracts)
CREATE TABLE IF NOT EXISTS public.pmoc_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_number TEXT NOT NULL UNIQUE,
  share_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  customer_name TEXT NOT NULL,
  customer_cnpj TEXT,
  customer_address TEXT,
  customer_city TEXT,
  equipment_count INTEGER DEFAULT 1,
  monthly_amount NUMERIC(12,2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ativo',
  technician_notes TEXT,
  start_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Favoritos da base técnica
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
