-- =========================================================================
-- W.A. ECOSYSTEM: SCHEMA DE CLIENTES, ORÇAMENTOS E ORDENS DE SERVIÇO EM TEMPO REAL
-- =========================================================================

-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Sequências para numeração amigável
CREATE SEQUENCE IF NOT EXISTS quote_number_seq START 1;
CREATE SEQUENCE IF NOT EXISTS work_order_number_seq START 1;

-- 2. Tabela de Clientes
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    document TEXT, -- CPF ou CNPJ
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    city TEXT DEFAULT 'Indaiatuba',
    state TEXT DEFAULT 'SP',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Índice para busca rápida de clientes por telefone ou documento
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_name ON public.customers(name);

-- 3. Tabela de Orçamentos Comerciais
CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_number TEXT NOT NULL UNIQUE,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT,
    customer_city TEXT DEFAULT 'Indaiatuba',
    customer_address TEXT,
    status TEXT NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Aprovado', 'Recusado', 'Em Andamento', 'Convertido')),
    service_type TEXT NOT NULL DEFAULT 'instalacao',
    equipment_brand TEXT,
    equipment_model TEXT,
    equipment_model_id UUID REFERENCES public.equipment_models(id) ON DELETE SET NULL,
    equipment_btus TEXT,
    quantity INTEGER DEFAULT 1,
    pipe_length_meters NUMERIC(6,2) DEFAULT 0,
    subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
    discount NUMERIC(10,2) DEFAULT 0,
    total NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_pix NUMERIC(10,2) DEFAULT 0,
    pix_discount_pct NUMERIC(5,2) DEFAULT 0,
    payment_method TEXT DEFAULT 'pix',
    validity_days INTEGER DEFAULT 7,
    operator_name TEXT,
    notes TEXT,
    items JSONB DEFAULT '[]'::jsonb,
    share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quotes_number ON public.quotes(quote_number);
CREATE INDEX IF NOT EXISTS idx_quotes_share_token ON public.quotes(share_token);
CREATE INDEX IF NOT EXISTS idx_quotes_status ON public.quotes(status);

-- 4. Tabela de Ordens de Serviço (Técnico em Campo)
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
    equipment_model_id UUID REFERENCES public.equipment_models(id) ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS idx_work_orders_number ON public.work_orders(order_number);
CREATE INDEX IF NOT EXISTS idx_work_orders_share_token ON public.work_orders(share_token);
CREATE INDEX IF NOT EXISTS idx_work_orders_status ON public.work_orders(status);

-- 5. Tabela de Eventos da OS (Fotos Antes/Depois, Linha do Tempo e Imprevistos para Upsell)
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

CREATE INDEX IF NOT EXISTS idx_wo_events_wo_id ON public.work_order_events(work_order_id);

-- 6. Trigger para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tr_customers_updated_at ON public.customers;
CREATE TRIGGER tr_customers_updated_at
    BEFORE UPDATE ON public.customers
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_quotes_updated_at ON public.quotes;
CREATE TRIGGER tr_quotes_updated_at
    BEFORE UPDATE ON public.quotes
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS tr_work_orders_updated_at ON public.work_orders;
CREATE TRIGGER tr_work_orders_updated_at
    BEFORE UPDATE ON public.work_orders
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 7. Ativar Row Level Security (RLS)
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;

-- 8. Políticas de Acesso (RLS)
-- Permite leitura e escrita via API (chave anônima do frontend de orçamentos e painel)
CREATE POLICY "Permitir leitura de clientes para equipe e anon" ON public.customers
    FOR SELECT USING (true);
CREATE POLICY "Permitir inserção e edição de clientes" ON public.customers
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Permitir leitura de orçamentos" ON public.quotes
    FOR SELECT USING (true);
CREATE POLICY "Permitir inserção e edição de orçamentos" ON public.quotes
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Permitir leitura de ordens de serviço" ON public.work_orders
    FOR SELECT USING (true);
CREATE POLICY "Permitir inserção e edição de ordens de serviço" ON public.work_orders
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Permitir leitura de eventos de OS" ON public.work_order_events
    FOR SELECT USING (true);
CREATE POLICY "Permitir inserção e edição de eventos de OS" ON public.work_order_events
    FOR ALL USING (true) WITH CHECK (true);

-- 9. Habilitar Realtime no Supabase para Atualizações Instantâneas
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
        -- Caso a publicação ainda não exista ou permissão restrita, ignora graciosamente
        NULL;
END $$;
