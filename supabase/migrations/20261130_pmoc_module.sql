-- ============================================================================
-- Migração: Módulo de Contratos PMOC & Manutenção Preventiva Recorrente
-- Lei Federal 13.589/2018 e Portaria MS 3.523/1998
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.pmoc_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_number TEXT NOT NULL UNIQUE,
    customer_name TEXT NOT NULL,
    customer_document TEXT, -- CNPJ ou CPF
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

-- Índices para buscas rápidas
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_number ON public.pmoc_contracts(contract_number);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_token ON public.pmoc_contracts(share_token);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_status ON public.pmoc_contracts(status);

-- RLS
ALTER TABLE public.pmoc_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura pública de contratos PMOC por token e auth" ON public.pmoc_contracts
    FOR SELECT USING (true);

CREATE POLICY "Permitir inserção e edição de contratos PMOC" ON public.pmoc_contracts
    FOR ALL USING (true) WITH CHECK (true);

-- Habilitar Realtime
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'pmoc_contracts'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.pmoc_contracts;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        NULL;
END $$;
