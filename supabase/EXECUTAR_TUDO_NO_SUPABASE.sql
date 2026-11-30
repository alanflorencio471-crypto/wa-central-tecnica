-- ============================================================================
-- SCRIPT MESTRE CONSOLIDADO - SAAS CLIMATIZAÇÃO & FIELD SERVICE (FASES 1 A 5)
-- Execute este script no SQL Editor do Supabase (bluqoskbzwylkaogijoq).
-- Ele é 100% idempotente (pode rodar várias vezes sem apagar nem duplicar dados).
-- ============================================================================

-- 1. TENANT PADRÃO (ORGANIZATION_SETTINGS)
CREATE TABLE IF NOT EXISTS public.organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT NOT NULL UNIQUE,
    company_name TEXT NOT NULL,
    trade_name TEXT,
    cnpj TEXT,
    phone TEXT,
    whatsapp TEXT,
    email TEXT,
    website TEXT,
    city TEXT DEFAULT 'Indaiatuba',
    state TEXT DEFAULT 'SP',
    service_regions TEXT[] DEFAULT ARRAY['Indaiatuba', 'Salto', 'Itu', 'Elias Fausto', 'Monte Mor'],
    pix_key TEXT,
    pix_key_type TEXT DEFAULT 'CNPJ',
    pix_receiver TEXT,
    pix_bank TEXT,
    warranty_days INTEGER DEFAULT 90,
    primary_color TEXT DEFAULT '#0B2545',
    logo_url TEXT,
    warranty_terms TEXT,
    plan_tier TEXT DEFAULT 'enterprise',
    status TEXT DEFAULT 'active',
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Garantir colunas plan_tier e status se a tabela já existia
ALTER TABLE public.organization_settings
    ADD COLUMN IF NOT EXISTS plan_tier TEXT DEFAULT 'enterprise',
    ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Inserir ou atualizar W.A. Climatização com o ID canônico
INSERT INTO public.organization_settings (
    id, slug, company_name, trade_name, cnpj, phone, whatsapp, email, website, city, state, is_default, plan_tier, status
) VALUES (
    '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    'wa-climatizacao',
    'W.A. Climatização',
    'W.A. Climatização & Engenharia Térmica',
    '54.075.847/0001-64',
    '(19) 97101-1131',
    '5519971011131',
    'contato@waarcondicionado.com.br',
    'https://waarcondicionado.com.br',
    'Indaiatuba',
    'SP',
    true,
    'enterprise',
    'active'
)
ON CONFLICT (id) DO UPDATE SET
    company_name = EXCLUDED.company_name,
    trade_name = EXCLUDED.trade_name,
    cnpj = EXCLUDED.cnpj,
    phone = EXCLUDED.phone,
    whatsapp = EXCLUDED.whatsapp,
    is_default = true;

-- 2. TABELA DE PROFILES (Usuários da Plataforma)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    role TEXT DEFAULT 'technician' CHECK (role IN ('admin', 'commercial', 'technician', 'client')),
    crea_cft TEXT,
    specialty TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'blocked', 'pending')),
    ai_daily_limit INTEGER DEFAULT 60,
    avatar_url TEXT,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'technician' CHECK (role IN ('admin', 'commercial', 'technician', 'client'));

-- 3. TABELA DE CLIENTES (CUSTOMERS)
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    document TEXT,
    address TEXT,
    city TEXT DEFAULT 'Indaiatuba',
    state TEXT DEFAULT 'SP',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.customers
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- 4. TABELA DE ORÇAMENTOS (QUOTES)
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    quote_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    customer_address TEXT,
    service_type TEXT NOT NULL DEFAULT 'instalacao',
    equipment_brand TEXT,
    equipment_model TEXT,
    equipment_model_id UUID,
    equipment_btus TEXT,
    quantity INTEGER DEFAULT 1,
    pipe_length_meters NUMERIC(5,2) DEFAULT 0,
    subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
    discount NUMERIC(10,2) DEFAULT 0,
    total NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_pix NUMERIC(10,2) NOT NULL DEFAULT 0,
    pix_discount_pct NUMERIC(5,2) DEFAULT 5.0,
    payment_method TEXT DEFAULT 'pix',
    items JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Aprovado', 'Recusado', 'Em Negociação', 'Cancelado')),
    validity_days INTEGER DEFAULT 7,
    operator_name TEXT DEFAULT 'Alan',
    notes TEXT,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.quotes
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- 5. TABELA DE ORDENS DE SERVIÇO (WORK_ORDERS)
CREATE TABLE IF NOT EXISTS public.work_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    order_number TEXT NOT NULL UNIQUE,
    quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    customer_address TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    technician_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    technician_name TEXT,
    equipment_model_id UUID,
    equipment_brand TEXT,
    equipment_model TEXT,
    equipment_serial TEXT,
    service_type TEXT NOT NULL DEFAULT 'instalacao',
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_deslocamento', 'em_andamento', 'aguardando_aprovacao', 'concluida', 'cancelada')),
    scheduled_for TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    technician_notes TEXT,
    checklist JSONB DEFAULT '{"items": []}'::jsonb,
    total_service NUMERIC(10,2) DEFAULT 0,
    total_additionals NUMERIC(10,2) DEFAULT 0,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.work_orders
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- 6. TABELA DE EVENTOS DA OS (WORK_ORDER_EVENTS - Fotos antes/depois e linha do tempo)
CREATE TABLE IF NOT EXISTS public.work_order_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('checkin', 'foto_antes', 'imprevisto_adicional', 'foto_depois', 'checkout', 'nota_tecnica')),
    title TEXT NOT NULL,
    description TEXT,
    media_urls TEXT[] DEFAULT '{}',
    additional_amount NUMERIC(10,2) DEFAULT 0.00,
    status TEXT DEFAULT 'aprovado' CHECK (status IN ('pendente', 'aprovado', 'recusado')),
    client_feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.work_order_events
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- 7. TABELA DE CONTRATOS PMOC (PMOC_CONTRACTS)
CREATE TABLE IF NOT EXISTS public.pmoc_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    contract_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_document TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    responsible_name TEXT DEFAULT 'William Andrade Mata',
    technical_registry TEXT DEFAULT 'CFT/CRT SP 54075847',
    frequency TEXT NOT NULL DEFAULT 'mensal' CHECK (frequency IN ('mensal', 'bimestral', 'trimestral', 'semestral')),
    monthly_amount NUMERIC(10,2) DEFAULT 0.00,
    status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'cancelado')),
    equipment_list JSONB DEFAULT '[]'::jsonb,
    technician_notes TEXT,
    start_date DATE DEFAULT CURRENT_DATE,
    next_visit_date DATE,
    last_visit_date DATE,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.pmoc_contracts
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- 8. TABELA DE ITENS DE ESTOQUE (STOCK_ITEMS)
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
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
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT stock_items_tenant_code_key UNIQUE (tenant_id, code)
);

-- 9. TABELA DE MOVIMENTAÇÕES DE ESTOQUE (STOCK_MOVEMENTS - Livro-Razão)
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    item_id UUID NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('in_purchase', 'out_work_order', 'transfer_to_vehicle', 'transfer_to_central', 'loss_adjustment', 'return')),
    quantity NUMERIC(10,2) NOT NULL,
    from_location TEXT NOT NULL DEFAULT 'central',
    to_location TEXT NOT NULL DEFAULT 'central',
    work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL,
    technician_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    performed_by TEXT NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. TABELA DE APARELHOS DO CLIENTE (CUSTOMER_EQUIPMENTS)
CREATE TABLE IF NOT EXISTS public.customer_equipments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    model TEXT,
    serial_number TEXT,
    qr_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(8), 'hex'),
    capacity_btu TEXT,
    refrigerant_gas TEXT,
    installation_date DATE,
    warranty_until DATE,
    environment_location TEXT,
    last_maintenance_at TIMESTAMPTZ,
    photos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 11. BACKFILL DE DADOS EXISTENTES
UPDATE public.profiles SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.customers SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.quotes SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.work_orders SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.work_order_events SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.pmoc_contracts SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;

-- 12. SEED DE INSUMOS DE CLIMATIZAÇÃO (W.A. Climatização)
INSERT INTO public.stock_items (tenant_id, code, name, category, unit, cost_price, sale_price, stock_central, stock_vehicle, min_stock_alert)
VALUES
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-14', 'Tubulação de Cobre 1/4" (Parede 0.79mm)', 'pipe', 'm', 14.50, 28.00, 100.00, 20.00, 25.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-38', 'Tubulação de Cobre 3/8" (Parede 0.79mm)', 'pipe', 'm', 19.80, 36.00, 80.00, 15.00, 20.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-12', 'Tubulação de Cobre 1/2" (Parede 0.79mm)', 'pipe', 'm', 26.50, 48.00, 60.00, 10.00, 15.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'GAS-R410A', 'Gás Refrigerante R-410A Virgem (DAC)', 'gas', 'kg', 58.00, 120.00, 25.00, 5.00, 6.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'GAS-R32', 'Gás Ecológico R-32 Puro (Garrafa)', 'gas', 'kg', 75.00, 150.00, 20.00, 4.00, 5.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'SUP-COND-450', 'Suporte Condensadora 450mm Pintura Eletrostática', 'bracket', 'par', 38.00, 80.00, 30.00, 6.00, 10.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'SUP-COND-550', 'Suporte Condensadora 550mm Reforçado', 'bracket', 'par', 48.00, 95.00, 20.00, 4.00, 8.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'CABO-PP-4X15', 'Cabo de Comando PP 4 x 1.5mm', 'electrical', 'm', 4.80, 10.00, 150.00, 30.00, 30.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'FITA-PVC-BR', 'Fita PVC Branca sem Adesivo para Acabamento', 'chemical', 'un', 6.50, 15.00, 40.00, 10.00, 12.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'ESPU-ISO-14', 'Isolamento Térmico Blindado 1/4" Branco UV', 'pipe', 'm', 3.20, 8.00, 100.00, 20.00, 25.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'ESPU-ISO-38', 'Isolamento Térmico Blindado 3/8" Branco UV', 'pipe', 'm', 3.80, 9.00, 80.00, 15.00, 20.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'CAP-35-5UF', 'Capacitor Duplo 35+5 uF 450V para Split', 'part', 'un', 22.00, 55.00, 15.00, 3.00, 5.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'BACT-ANVISA', 'Detergente Bactericida Concentrado Anvisa (Higienização)', 'chemical', 'litro', 28.00, 60.00, 12.00, 3.00, 4.00)
ON CONFLICT (tenant_id, code) DO NOTHING;

-- 13. ÍNDICES DE PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON public.customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotes_tenant_id ON public.quotes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_id ON public.work_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_tenant_id ON public.stock_items(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_id ON public.stock_movements(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_tenant_id ON public.customer_equipments(tenant_id);

-- 14. FUNÇÕES POSTGRES DEFINER DE SEGURANÇA
CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS UUID AS $$
  SELECT COALESCE(
    (SELECT tenant_id FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    '631cc317-1b0e-4ab7-b222-cd61a51cce8c'::uuid
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1),
    'technician'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 15. POLÍTICAS RLS (ROW LEVEL SECURITY)
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmoc_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_equipments ENABLE ROW LEVEL SECURITY;

-- 16. ATUALIZAR SCHEMA CACHE DO POSTGREST
NOTIFY pgrst, 'reload schema';
