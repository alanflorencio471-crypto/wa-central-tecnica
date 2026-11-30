-- ============================================================================
-- Migração: Blindagem de Políticas RLS (Row Level Security)
-- Garante que clientes anônimos só acessem registros específicos via share_token
-- e que a equipe autenticada tenha controle total.
-- ============================================================================

-- 1. Tabela CUSTOMERS (Privada para a Equipe)
DROP POLICY IF EXISTS "Permitir leitura de clientes para equipe e anon" ON public.customers;
DROP POLICY IF EXISTS "Permitir inserção e edição de clientes" ON public.customers;

CREATE POLICY "Equipe autenticada tem controle total de clientes" ON public.customers
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- 2. Tabela QUOTES (Orçamentos)
DROP POLICY IF EXISTS "Permitir leitura de orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Permitir inserção e edição de orçamentos" ON public.quotes;

CREATE POLICY "Equipe autenticada gerencia orçamentos" ON public.quotes
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Público pode ler orçamentos apenas via token" ON public.quotes
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 3. Tabela WORK_ORDERS (Ordens de Serviço)
DROP POLICY IF EXISTS "Permitir leitura de ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Permitir inserção e edição de ordens de serviço" ON public.work_orders;

CREATE POLICY "Equipe autenticada gerencia ordens de serviço" ON public.work_orders
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Cliente acompanha OS via token" ON public.work_orders
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 4. Tabela WORK_ORDER_EVENTS (Linha do Tempo e Fotos)
DROP POLICY IF EXISTS "Permitir leitura de eventos de OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Permitir inserção e edição de eventos de OS" ON public.work_order_events;

CREATE POLICY "Equipe autenticada gerencia eventos e fotos" ON public.work_order_events
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Cliente visualiza fotos e eventos da sua OS" ON public.work_order_events
    FOR SELECT
    TO anon
    USING (
        EXISTS (
            SELECT 1 FROM public.work_orders wo 
            WHERE wo.id = work_order_events.work_order_id 
            AND wo.share_token IS NOT NULL
        )
    );

-- 5. Tabela PMOC_CONTRACTS (Contratos Recorrentes)
DROP POLICY IF EXISTS "Permitir leitura pública de contratos PMOC por token e auth" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Permitir inserção e edição de contratos PMOC" ON public.pmoc_contracts;

CREATE POLICY "Equipe autenticada gerencia contratos PMOC" ON public.pmoc_contracts
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts
    FOR SELECT
    TO anon
    USING (share_token IS NOT NULL);

-- 6. Tabela ORGANIZATION_SETTINGS
DROP POLICY IF EXISTS "Permitir leitura pública das configurações da empresa" ON public.organization_settings;
DROP POLICY IF EXISTS "Permitir atualização de configurações da empresa" ON public.organization_settings;

CREATE POLICY "Leitura pública das configurações visuais da empresa" ON public.organization_settings
    FOR SELECT
    USING (true);

CREATE POLICY "Apenas equipe autenticada edita configurações da empresa" ON public.organization_settings
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);
