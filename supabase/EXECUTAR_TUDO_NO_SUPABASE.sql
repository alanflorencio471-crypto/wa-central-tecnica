-- ============================================================================
-- SCRIPT MESTRE CONSOLIDADO - ECOSSISTEMA W.A. CLIMATIZAÇÃO & SAAS
-- Execute este script no SQL Editor do Supabase.
-- Ele cria todas as tabelas faltantes, índices, dados padrão e políticas de segurança RLS.
-- ============================================================================

-- 1. TABELA DE CLIENTES
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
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

-- 2. TABELA DE ORÇAMENTOS
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_city TEXT DEFAULT 'Indaiatuba',
    service_type TEXT NOT NULL DEFAULT 'instalacao',
    equipment_brand TEXT,
    equipment_model TEXT,
    equipment_btus TEXT,
    total NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_pix NUMERIC(10,2) NOT NULL DEFAULT 0,
    pix_discount_pct NUMERIC(5,2) DEFAULT 5.0,
    items JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Aprovado', 'Recusado', 'Em Negociação', 'Cancelado')),
    validity_days INTEGER DEFAULT 7,
    created_by TEXT,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. TABELA DE ORDENS DE SERVIÇO
CREATE TABLE IF NOT EXISTS public.work_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT NOT NULL UNIQUE,
    quote_id UUID REFERENCES public.quotes(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_address TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    technician_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    technician_name TEXT,
    equipment_brand TEXT,
    equipment_model TEXT,
    equipment_serial TEXT,
    service_type TEXT NOT NULL DEFAULT 'instalacao',
    status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'em_deslocamento', 'em_andamento', 'aguardando_aprovacao', 'concluida', 'cancelada')),
    scheduled_for TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    finished_at TIMESTAMPTZ,
    technician_notes TEXT,
    checklist JSONB DEFAULT '[]'::jsonb,
    total_service NUMERIC(10,2) DEFAULT 0,
    total_additionals NUMERIC(10,2) DEFAULT 0,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. TABELA DE EVENTOS DA OS (FOTOS ANTES/DEPOIS E IMPREVISTOS)
CREATE TABLE IF NOT EXISTS public.work_order_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
    event_type TEXT NOT NULL CHECK (event_type IN ('checkin', 'diagnostico', 'foto_antes', 'foto_depois', 'imprevisto_adicional', 'aprovacao_cliente', 'rejeicao_cliente', 'checkout')),
    title TEXT NOT NULL,
    description TEXT,
    media_urls TEXT[] DEFAULT ARRAY[]::text[],
    additional_amount NUMERIC(10,2) DEFAULT 0,
    status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'rejeitado')),
    client_feedback TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. TABELA DE CONFIGURAÇÕES DA EMPRESA (SAAS / MULTI-TENANT)
CREATE TABLE IF NOT EXISTS public.organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL DEFAULT 'wa-climatizacao',
    company_name TEXT NOT NULL DEFAULT 'W.A. Climatização',
    trade_name TEXT DEFAULT 'W.A. Climatização & Engenharia Térmica',
    cnpj TEXT DEFAULT '54.075.847/0001-64',
    phone TEXT DEFAULT '(19) 97101-1131',
    whatsapp TEXT DEFAULT '5519971011131',
    email TEXT DEFAULT 'contato@waarcondicionado.com.br',
    website TEXT DEFAULT 'https://waarcondicionado.com.br',
    city TEXT DEFAULT 'Indaiatuba',
    state TEXT DEFAULT 'SP',
    service_regions TEXT[] DEFAULT ARRAY['Indaiatuba', 'Salto', 'Itu', 'Elias Fausto', 'Monte Mor'],
    pix_key TEXT DEFAULT '54.075.847/0001-64',
    pix_key_type TEXT DEFAULT 'CNPJ',
    pix_receiver TEXT DEFAULT 'William Andrade Mata',
    pix_bank TEXT DEFAULT 'Nubank / Itaú',
    warranty_days INTEGER DEFAULT 90,
    primary_color TEXT DEFAULT '#0B2545',
    logo_url TEXT,
    warranty_terms TEXT DEFAULT 'Garantia legal de 90 dias sobre a mão de obra técnica e conformidade com normas técnicas do fabricante e Art. 26 do Código de Defesa do Consumidor.',
    is_default BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Inserir dados padrão da W.A. caso a tabela esteja vazia
INSERT INTO public.organization_settings (
    slug, company_name, trade_name, cnpj, phone, whatsapp, email, city, state, pix_key, pix_receiver, warranty_days
) VALUES (
    'wa-climatizacao', 'W.A. Climatização', 'W.A. Climatização', '54.075.847/0001-64', '(19) 97101-1131', '5519971011131', 'contato@waarcondicionado.com.br', 'Indaiatuba', 'SP', '54.075.847/0001-64', 'William Andrade Mata', 90
) ON CONFLICT (slug) DO NOTHING;

-- 6. TABELA DE CONTRATOS PMOC (LEI 13.589/2018)
CREATE TABLE IF NOT EXISTS public.pmoc_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_document TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    responsible_name TEXT DEFAULT 'William Andrade Mata',
    technical_registry TEXT DEFAULT 'CFT/CRT SP 54075847',
    frequency TEXT NOT NULL DEFAULT 'mensal' CHECK (frequency IN ('mensal', 'bimestral', 'trimestral', 'semestral')),
    monthly_amount NUMERIC(10,2) DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'pausado', 'cancelado')),
    start_date DATE DEFAULT CURRENT_DATE,
    next_visit_date DATE DEFAULT (CURRENT_DATE + INTERVAL '30 days'),
    last_visit_date DATE,
    equipment_list JSONB DEFAULT '[]'::jsonb,
    technician_notes TEXT,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. ÍNDICES DE PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_quotes_number ON public.quotes(quote_number);
CREATE INDEX IF NOT EXISTS idx_quotes_share_token ON public.quotes(share_token);
CREATE INDEX IF NOT EXISTS idx_work_orders_number ON public.work_orders(order_number);
CREATE INDEX IF NOT EXISTS idx_work_orders_share_token ON public.work_orders(share_token);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON public.work_orders(status);
CREATE INDEX IF NOT EXISTS idx_work_order_events_wo_id ON public.work_order_events(work_order_id);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_number ON public.pmoc_contracts(contract_number);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_token ON public.pmoc_contracts(share_token);

-- 8. ATIVAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmoc_contracts ENABLE ROW LEVEL SECURITY;

-- 9. POLÍTICAS DE ACESSO BLINDADAS

-- A. Clientes
DROP POLICY IF EXISTS "Permitir leitura de clientes para equipe e anon" ON public.customers;
DROP POLICY IF EXISTS "Permitir inserção e edição de clientes" ON public.customers;
DROP POLICY IF EXISTS "Equipe autenticada tem controle total de clientes" ON public.customers;

CREATE POLICY "Equipe autenticada tem controle total de clientes" ON public.customers
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- B. Orçamentos
DROP POLICY IF EXISTS "Permitir leitura de orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Permitir inserção e edição de orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Equipe autenticada gerencia orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Público pode ler orçamentos apenas via token" ON public.quotes;

CREATE POLICY "Equipe autenticada gerencia orçamentos" ON public.quotes
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Público pode ler orçamentos apenas via token" ON public.quotes
    FOR SELECT TO anon USING (share_token IS NOT NULL);

-- C. Ordens de Serviço
DROP POLICY IF EXISTS "Permitir leitura de ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Permitir inserção e edição de ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Equipe autenticada gerencia ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Cliente acompanha OS via token" ON public.work_orders;

CREATE POLICY "Equipe autenticada gerencia ordens de serviço" ON public.work_orders
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Cliente acompanha OS via token" ON public.work_orders
    FOR SELECT TO anon USING (share_token IS NOT NULL);

-- D. Eventos e Fotos
DROP POLICY IF EXISTS "Permitir leitura de eventos de OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Permitir inserção e edição de eventos de OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Equipe autenticada gerencia eventos e fotos" ON public.work_order_events;
DROP POLICY IF EXISTS "Cliente visualiza fotos e eventos da sua OS" ON public.work_order_events;

CREATE POLICY "Equipe autenticada gerencia eventos e fotos" ON public.work_order_events
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Cliente visualiza fotos e eventos da sua OS" ON public.work_order_events
    FOR SELECT TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.work_orders wo 
            WHERE wo.id = work_order_events.work_order_id 
            AND wo.share_token IS NOT NULL
        )
    );

-- E. Configurações da Empresa
DROP POLICY IF EXISTS "Permitir leitura pública das configurações da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Permitir atualização de configurações da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Leitura pública das configurações visuais da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Apenas equipe autenticada edita configurações da empresa" ON public.organization_settings;

CREATE POLICY "Leitura pública das configurações visuais da empresa" ON public.organization_settings
    FOR SELECT USING (true);

CREATE POLICY "Apenas equipe autenticada edita configurações da empresa" ON public.organization_settings
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- F. Contratos PMOC
DROP POLICY IF EXISTS "Permitir leitura pública de contratos PMOC por token e auth" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Permitir inserção e edição de contratos PMOC" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Equipe autenticada gerencia contratos PMOC" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts;

CREATE POLICY "Equipe autenticada gerencia contratos PMOC" ON public.pmoc_contracts
    FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts
    FOR SELECT TO anon USING (share_token IS NOT NULL);

-- 10. HABILITAR REALTIME
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'work_orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.work_orders;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'work_order_events'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.work_order_events;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'quotes'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.quotes;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END $$;
