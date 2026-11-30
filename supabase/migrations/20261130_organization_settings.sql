-- ============================================================================
-- Migração: Configurações de Organização / Multi-Tenant SaaS
-- Permite que a W.A. Climatização e futuros clientes da plataforma (outras empresas)
-- configurem seu nome, CNPJ, logo, chave PIX, garantia e WhatsApp.
-- ============================================================================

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

-- RLS
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura pública das configurações da empresa" ON public.organization_settings
    FOR SELECT USING (true);

CREATE POLICY "Permitir atualização de configurações da empresa" ON public.organization_settings
    FOR ALL USING (true) WITH CHECK (true);
