-- ============================================================================
-- FASE 2: BANCO DE DADOS MULTI-TENANT, ISOLAMENTO TOTAL (RLS) E PERFIS (RBAC)
-- Arquitetura SaaS B2B Multi-Empresa para Climatização & Field Service
-- ============================================================================

-- 1. GARANTIR TENANT PADRÃO NA TABELA ORGANIZATION_SETTINGS
-- ID canônico da W.A. Climatização: 631cc317-1b0e-4ab7-b222-cd61a51cce8c
ALTER TABLE IF EXISTS public.organization_settings
    ADD COLUMN IF NOT EXISTS plan_tier TEXT DEFAULT 'pro',
    ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.organization_settings WHERE id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c') THEN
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
        ON CONFLICT (id) DO NOTHING;
    END IF;
END $$;

-- 2. ADICIONAR COLUNAS MULTI-TENANT (TENANT_ID) NAS TABELAS ESSENCIAIS
-- Tabela PROFILES
ALTER TABLE IF EXISTS public.profiles
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'admin' CHECK (role IN ('admin', 'commercial', 'technician', 'client'));

-- Tabela USER_ROLES
ALTER TABLE IF EXISTS public.user_roles
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela CUSTOMERS
ALTER TABLE IF EXISTS public.customers
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela QUOTES
ALTER TABLE IF EXISTS public.quotes
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela WORK_ORDERS
ALTER TABLE IF EXISTS public.work_orders
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela WORK_ORDER_EVENTS
ALTER TABLE IF EXISTS public.work_order_events
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela PMOC_CONTRACTS
ALTER TABLE IF EXISTS public.pmoc_contracts
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c';

-- Tabela AUDIT_LOGS
ALTER TABLE IF EXISTS public.audit_logs
    ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    ADD COLUMN IF NOT EXISTS user_id UUID,
    ADD COLUMN IF NOT EXISTS action TEXT,
    ADD COLUMN IF NOT EXISTS entity_name TEXT,
    ADD COLUMN IF NOT EXISTS entity_id TEXT,
    ADD COLUMN IF NOT EXISTS details JSONB;

-- 3. BACKFILL DE DADOS EXISTENTES (Garantir que nenhum dado órfão fique sem tenant)
UPDATE public.profiles SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.user_roles SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.customers SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.quotes SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.work_orders SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.work_order_events SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;
UPDATE public.pmoc_contracts SET tenant_id = '631cc317-1b0e-4ab7-b222-cd61a51cce8c' WHERE tenant_id IS NULL;

-- Sincronizar role de user_roles para profiles
UPDATE public.profiles p
SET role = ur.role
FROM public.user_roles ur
WHERE p.id = ur.user_id AND ur.role IS NOT NULL;

-- 4. ÍNDICES DE ALTA PERFORMANCE PARA ISOLAMENTO MULTI-TENANT
CREATE INDEX IF NOT EXISTS idx_profiles_tenant_id ON public.profiles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customers_tenant_id ON public.customers(tenant_id);
CREATE INDEX IF NOT EXISTS idx_quotes_tenant_id ON public.quotes(tenant_id);
CREATE INDEX IF NOT EXISTS idx_work_orders_tenant_id ON public.work_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_work_order_events_tenant_id ON public.work_order_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_pmoc_contracts_tenant_id ON public.pmoc_contracts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_id ON public.audit_logs(tenant_id);

-- 5. FUNÇÕES AUXILIARES DE SEGURANÇA POSTGRES (DEFINER)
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
    (SELECT role FROM public.user_roles WHERE user_id = auth.uid() LIMIT 1),
    'technician'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 6. POLÍTICAS DE ROW LEVEL SECURITY (RLS) MULTI-TENANT & RBAC

-- Habilitar RLS em todas as tabelas
ALTER TABLE public.organization_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmoc_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 6.1 ORGANIZATION_SETTINGS
DROP POLICY IF EXISTS "Leitura pública das configurações visuais da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Apenas equipe autenticada edita configurações da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Empresas acessam apenas suas proprias configuracoes" ON public.organization_settings;

CREATE POLICY "Leitura pública de marca e dados visuais" ON public.organization_settings
    FOR SELECT
    USING (true);

CREATE POLICY "Admin gerencia as configuracoes do seu tenant" ON public.organization_settings
    FOR ALL
    TO authenticated
    USING (id = public.current_tenant_id() AND public.current_user_role() = 'admin')
    WITH CHECK (id = public.current_tenant_id() AND public.current_user_role() = 'admin');

-- 6.2 PROFILES
DROP POLICY IF EXISTS "Usuarios visualizam perfis do mesmo tenant" ON public.profiles;
DROP POLICY IF EXISTS "Admin gerencia perfis do mesmo tenant" ON public.profiles;

CREATE POLICY "Usuarios visualizam perfis do mesmo tenant" ON public.profiles
    FOR SELECT
    TO authenticated
    USING (tenant_id = public.current_tenant_id());

CREATE POLICY "Usuarios atualizam seu proprio perfil" ON public.profiles
    FOR UPDATE
    TO authenticated
    USING (id = auth.uid())
    WITH CHECK (id = auth.uid() AND tenant_id = public.current_tenant_id());

-- 6.3 CUSTOMERS (Clientes isolados por Tenant)
DROP POLICY IF EXISTS "Equipe autenticada tem controle total de clientes" ON public.customers;
DROP POLICY IF EXISTS "Tenant acessa apenas seus proprios clientes" ON public.customers;

CREATE POLICY "Tenant gerencia apenas seus clientes" ON public.customers
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- 6.4 QUOTES (Orçamentos isolados por Tenant)
DROP POLICY IF EXISTS "Equipe autenticada gerencia orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Público pode ler orçamentos apenas via token" ON public.quotes;
DROP POLICY IF EXISTS "Tenant gerencia seus proprios orcamentos" ON public.quotes;

CREATE POLICY "Tenant gerencia seus proprios orcamentos" ON public.quotes
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE POLICY "Cliente visualiza orcamento publico por token" ON public.quotes
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 6.5 WORK_ORDERS (Ordens de Serviço por Tenant e Role)
DROP POLICY IF EXISTS "Equipe autenticada gerencia ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Cliente acompanha OS via token" ON public.work_orders;
DROP POLICY IF EXISTS "Tenant gerencia suas proprias ordens de servico" ON public.work_orders;

-- Admins e Comerciais têm acesso a todas as OS do tenant; Técnicos acessam suas próprias ou não atribuídas
CREATE POLICY "Acesso a ordens de servico por tenant e role" ON public.work_orders
    FOR ALL
    TO authenticated
    USING (
        tenant_id = public.current_tenant_id()
        AND (
            public.current_user_role() IN ('admin', 'commercial')
            OR technician_id = auth.uid()
            OR technician_id IS NULL
        )
    )
    WITH CHECK (
        tenant_id = public.current_tenant_id()
    );

CREATE POLICY "Cliente acompanha OS via token publico" ON public.work_orders
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 6.6 WORK_ORDER_EVENTS (Linha do tempo e fotos)
DROP POLICY IF EXISTS "Equipe autenticada gerencia eventos e fotos" ON public.work_order_events;
DROP POLICY IF EXISTS "Cliente visualiza fotos e eventos da sua OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Tenant gerencia eventos da sua OS" ON public.work_order_events;

CREATE POLICY "Tenant gerencia eventos da sua OS" ON public.work_order_events
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE POLICY "Cliente visualiza fotos e eventos via token da OS" ON public.work_order_events
    FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.work_orders wo 
            WHERE wo.id = work_order_events.work_order_id 
            AND wo.share_token IS NOT NULL
        )
    );

-- 6.7 PMOC_CONTRACTS (Contratos por Tenant)
DROP POLICY IF EXISTS "Equipe autenticada gerencia contratos PMOC" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Tenant gerencia contratos PMOC" ON public.pmoc_contracts;

CREATE POLICY "Tenant gerencia contratos PMOC" ON public.pmoc_contracts
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE POLICY "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 6.8 AUDIT_LOGS (Auditoria Imutável por Tenant)
DROP POLICY IF EXISTS "Tenant visualiza seus logs de auditoria" ON public.audit_logs;
DROP POLICY IF EXISTS "Sistema insere logs de auditoria" ON public.audit_logs;

CREATE POLICY "Tenant visualiza seus logs de auditoria" ON public.audit_logs
    FOR SELECT
    TO authenticated
    USING (tenant_id = public.current_tenant_id() AND public.current_user_role() = 'admin');

CREATE POLICY "Sistema insere logs de auditoria" ON public.audit_logs
    FOR INSERT
    TO authenticated
    WITH CHECK (tenant_id = public.current_tenant_id());
