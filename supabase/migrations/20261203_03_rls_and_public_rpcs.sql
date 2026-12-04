-- ============================================================================
-- FASE 2 — MIGRATION 03: RLS ESTRITO MULTI-TENANT (FAIL-CLOSED) & RPCS PÚBLICAS
-- ============================================================================
-- 1. Funções de contexto fail-closed (SEM fallback para UUID da W.A.)
-- 2. Remoção total de políticas legadas USING (true) e anon USING (share_token IS NOT NULL)
-- 3. Políticas RLS isoladas por tenant_id em todas as tabelas SaaS e operacionais
-- 4. RPCs SECURITY DEFINER seguras por correspondência exata de token para portais públicos
-- 5. Hook de JWT (custom_access_token_hook) pronto para ativação no painel Supabase Auth
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. FUNÇÕES DE CONTEXTO DE SEGURANÇA (FAIL-CLOSED)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.platform_admins
    WHERE user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.current_tenant_id()
RETURNS UUID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claim_tenant UUID;
  v_member_tenant UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NULL;
  END IF;

  -- 1. Tenta ler active_tenant_id do JWT (app_metadata — gravável apenas via Auth Hook / service_role)
  BEGIN
    v_claim_tenant := NULLIF(auth.jwt() -> 'app_metadata' ->> 'active_tenant_id', '')::UUID;
  EXCEPTION WHEN OTHERS THEN
    v_claim_tenant := NULL;
  END;

  IF v_claim_tenant IS NOT NULL THEN
    -- Valida que o usuário realmente possui vínculo ativo neste tenant
    SELECT tm.tenant_id INTO v_member_tenant
    FROM public.tenant_memberships tm
    JOIN public.tenants t ON t.id = tm.tenant_id
    WHERE tm.user_id = auth.uid()
      AND tm.tenant_id = v_claim_tenant
      AND tm.status = 'active'
      AND t.status IN ('trialing', 'active', 'past_due')
    LIMIT 1;

    RETURN v_member_tenant;
  END IF;

  -- 2. Fallback seguro: retorna o primeiro vínculo ativo do próprio usuário (nunca um tenant hardcoded)
  SELECT tm.tenant_id INTO v_member_tenant
  FROM public.tenant_memberships tm
  JOIN public.tenants t ON t.id = tm.tenant_id
  WHERE tm.user_id = auth.uid()
    AND tm.status = 'active'
    AND t.status IN ('trialing', 'active', 'past_due')
  ORDER BY tm.created_at ASC
  LIMIT 1;

  RETURN v_member_tenant;
END;
$$;

CREATE OR REPLACE FUNCTION public.current_tenant_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT tm.role
  FROM public.tenant_memberships tm
  WHERE tm.user_id = auth.uid()
    AND tm.tenant_id = public.current_tenant_id()
    AND tm.status = 'active'
  LIMIT 1;
$$;

-- Compatibilidade com funções legadas que chamavam current_user_role()
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_tenant_role();
$$;

-- ----------------------------------------------------------------------------
-- 2. HABILITAR RLS EM TODAS AS TABELAS SAAS E OPERACIONAIS
-- ----------------------------------------------------------------------------
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_pricing_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_agenda_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pmoc_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_equipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 3. REMOVER TODAS AS POLÍTICAS LEGADAS PERMISSIVAS / QUEBRADAS
-- ----------------------------------------------------------------------------
-- customers
DROP POLICY IF EXISTS "Permitir leitura de clientes para equipe e anon" ON public.customers;
DROP POLICY IF EXISTS "Permitir inserção e edição de clientes" ON public.customers;
DROP POLICY IF EXISTS "Equipe autenticada tem controle total de clientes" ON public.customers;
DROP POLICY IF EXISTS "Tenant gerencia seus clientes" ON public.customers;

-- quotes (remove vazamento anon USING (share_token IS NOT NULL))
DROP POLICY IF EXISTS "Permitir leitura de orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Permitir inserção e edição de orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Equipe autenticada gerencia orçamentos" ON public.quotes;
DROP POLICY IF EXISTS "Público pode ler orçamentos apenas via token" ON public.quotes;
DROP POLICY IF EXISTS "Tenant gerencia seus orçamentos" ON public.quotes;

-- work_orders (remove vazamento anon USING (share_token IS NOT NULL))
DROP POLICY IF EXISTS "Permitir leitura de ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Permitir inserção e edição de ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Equipe autenticada gerencia ordens de serviço" ON public.work_orders;
DROP POLICY IF EXISTS "Cliente acompanha OS via token" ON public.work_orders;
DROP POLICY IF EXISTS "Tenant gerencia suas ordens de serviço" ON public.work_orders;

-- work_order_events (remove vazamento anon)
DROP POLICY IF EXISTS "Permitir leitura de eventos de OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Permitir inserção e edição de eventos de OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Equipe autenticada gerencia eventos e fotos" ON public.work_order_events;
DROP POLICY IF EXISTS "Cliente visualiza fotos e eventos da sua OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Cliente visualiza fotos e eventos via token da OS" ON public.work_order_events;
DROP POLICY IF EXISTS "Tenant gerencia eventos da sua OS" ON public.work_order_events;

-- pmoc_contracts (remove vazamento anon)
DROP POLICY IF EXISTS "Permitir leitura pública de contratos PMOC por token e auth" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Permitir inserção e edição de contratos PMOC" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Equipe autenticada gerencia contratos PMOC" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Cliente corporativo visualiza PMOC via token" ON public.pmoc_contracts;
DROP POLICY IF EXISTS "Tenant gerencia contratos PMOC" ON public.pmoc_contracts;

-- stock & customer_equipments (remove vazamento anon qr_code IS NOT NULL)
DROP POLICY IF EXISTS "Tenant gerencia seu estoque" ON public.stock_items;
DROP POLICY IF EXISTS "Tenant visualiza movimentacoes de estoque" ON public.stock_movements;
DROP POLICY IF EXISTS "Tenant registra movimentacoes de estoque" ON public.stock_movements;
DROP POLICY IF EXISTS "Tenant gerencia equipamentos dos clientes" ON public.customer_equipments;
DROP POLICY IF EXISTS "Cliente consulta seu equipamento via token ou qr_code" ON public.customer_equipments;

-- audit_logs
DROP POLICY IF EXISTS "Tenant visualiza seus logs de auditoria" ON public.audit_logs;
DROP POLICY IF EXISTS "Sistema insere logs de auditoria" ON public.audit_logs;

-- ----------------------------------------------------------------------------
-- 4. NOVAS POLÍTICAS RLS ESTRITAS POR TENANT
-- ----------------------------------------------------------------------------

-- 4.1 plans (catálogo público de leitura; escrita apenas platform_admin)
DROP POLICY IF EXISTS "plans_read_active" ON public.plans;
CREATE POLICY "plans_read_active" ON public.plans
  FOR SELECT TO authenticated, anon
  USING (active = true OR public.is_platform_admin());

DROP POLICY IF EXISTS "plans_admin_write" ON public.plans;
CREATE POLICY "plans_admin_write" ON public.plans
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 4.2 tenants (membro lê seu tenant; owner/admin edita seu tenant; platform_admin gerencia tudo)
DROP POLICY IF EXISTS "tenants_member_read" ON public.tenants;
CREATE POLICY "tenants_member_read" ON public.tenants
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.tenant_memberships tm
      WHERE tm.tenant_id = tenants.id
        AND tm.user_id = auth.uid()
        AND tm.status = 'active'
    )
  );

DROP POLICY IF EXISTS "tenants_admin_update" ON public.tenants;
CREATE POLICY "tenants_admin_update" ON public.tenants
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

DROP POLICY IF EXISTS "tenants_platform_all" ON public.tenants;
CREATE POLICY "tenants_platform_all" ON public.tenants
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 4.3 subscriptions (owner/admin lê a própria assinatura; escrita apenas platform_admin / service_role)
DROP POLICY IF EXISTS "subscriptions_tenant_read" ON public.subscriptions;
CREATE POLICY "subscriptions_tenant_read" ON public.subscriptions
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

DROP POLICY IF EXISTS "subscriptions_platform_all" ON public.subscriptions;
CREATE POLICY "subscriptions_platform_all" ON public.subscriptions
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 4.4 tenant_domains
DROP POLICY IF EXISTS "tenant_domains_tenant_all" ON public.tenant_domains;
CREATE POLICY "tenant_domains_tenant_all" ON public.tenant_domains
  FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

-- 4.5 tenant_memberships (usuário vê colegas do tenant atual; owner/admin gerencia equipe do tenant)
DROP POLICY IF EXISTS "memberships_read" ON public.tenant_memberships;
CREATE POLICY "memberships_read" ON public.tenant_memberships
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR user_id = auth.uid()
    OR tenant_id = public.current_tenant_id()
  );

DROP POLICY IF EXISTS "memberships_admin_manage" ON public.tenant_memberships;
CREATE POLICY "memberships_admin_manage" ON public.tenant_memberships
  FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

-- 4.6 platform_admins (apenas super-admin lê/gerencia)
DROP POLICY IF EXISTS "platform_admins_self_or_admin" ON public.platform_admins;
CREATE POLICY "platform_admins_self_or_admin" ON public.platform_admins
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin());

-- 4.7 tenant_pricing_configs & tenant_agenda_configs
DROP POLICY IF EXISTS "pricing_cfg_read" ON public.tenant_pricing_configs;
CREATE POLICY "pricing_cfg_read" ON public.tenant_pricing_configs
  FOR SELECT TO authenticated
  USING (tenant_id = public.current_tenant_id() OR public.is_platform_admin());

DROP POLICY IF EXISTS "pricing_cfg_write" ON public.tenant_pricing_configs;
CREATE POLICY "pricing_cfg_write" ON public.tenant_pricing_configs
  FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial'))
  );

DROP POLICY IF EXISTS "agenda_cfg_read" ON public.tenant_agenda_configs;
CREATE POLICY "agenda_cfg_read" ON public.tenant_agenda_configs
  FOR SELECT TO authenticated
  USING (tenant_id = public.current_tenant_id() OR public.is_platform_admin());

DROP POLICY IF EXISTS "agenda_cfg_write" ON public.tenant_agenda_configs;
CREATE POLICY "agenda_cfg_write" ON public.tenant_agenda_configs
  FOR ALL TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial'))
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial'))
  );

-- 4.8 Tabelas Operacionais (Isolamento estrito por tenant_id — ZERO acesso anon direto)
DROP POLICY IF EXISTS "customers_tenant_isolation" ON public.customers;
CREATE POLICY "customers_tenant_isolation" ON public.customers
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "quotes_tenant_isolation" ON public.quotes;
CREATE POLICY "quotes_tenant_isolation" ON public.quotes
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "work_orders_tenant_isolation" ON public.work_orders;
CREATE POLICY "work_orders_tenant_isolation" ON public.work_orders
  FOR ALL TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND (
      public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial')
      OR technician_id = auth.uid()
      OR technician_id IS NULL
    )
  )
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "work_order_events_tenant_isolation" ON public.work_order_events;
CREATE POLICY "work_order_events_tenant_isolation" ON public.work_order_events
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "pmoc_contracts_tenant_isolation" ON public.pmoc_contracts;
CREATE POLICY "pmoc_contracts_tenant_isolation" ON public.pmoc_contracts
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "stock_items_tenant_isolation" ON public.stock_items;
CREATE POLICY "stock_items_tenant_isolation" ON public.stock_items
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "stock_movements_tenant_read" ON public.stock_movements;
CREATE POLICY "stock_movements_tenant_read" ON public.stock_movements
  FOR SELECT TO authenticated
  USING (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "stock_movements_tenant_insert" ON public.stock_movements;
CREATE POLICY "stock_movements_tenant_insert" ON public.stock_movements
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "customer_equipments_tenant_isolation" ON public.customer_equipments;
CREATE POLICY "customer_equipments_tenant_isolation" ON public.customer_equipments
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());

DROP POLICY IF EXISTS "favorites_tenant_user_isolation" ON public.favorites;
CREATE POLICY "favorites_tenant_user_isolation" ON public.favorites
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id() AND user_id = auth.uid())
  WITH CHECK (tenant_id = public.current_tenant_id() AND user_id = auth.uid());

DROP POLICY IF EXISTS "ai_usage_tenant_read" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_tenant_read" ON public.ai_usage_logs
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

DROP POLICY IF EXISTS "audit_logs_tenant_read" ON public.audit_logs;
CREATE POLICY "audit_logs_tenant_read" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR (tenant_id = public.current_tenant_id() AND public.current_tenant_role() IN ('owner', 'admin'))
  );

DROP POLICY IF EXISTS "audit_logs_tenant_insert" ON public.audit_logs;
CREATE POLICY "audit_logs_tenant_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (tenant_id = public.current_tenant_id());

-- ----------------------------------------------------------------------------
-- 5. RPCS PÚBLICAS SEGURAS POR TOKEN EXATO (Substituem USING share_token IS NOT NULL)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_quote_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'quote', jsonb_build_object(
      'id', q.id,
      'quote_number', q.quote_number,
      'customer_name', q.customer_name,
      'customer_city', q.customer_city,
      'customer_address', q.customer_address,
      'status', q.status,
      'service_type', q.service_type,
      'equipment_brand', q.equipment_brand,
      'equipment_model', q.equipment_model,
      'equipment_btus', q.equipment_btus,
      'quantity', q.quantity,
      'subtotal', q.subtotal,
      'total', q.total,
      'total_pix', q.total_pix,
      'pix_discount_pct', q.pix_discount_pct,
      'items', q.items,
      'notes', q.notes,
      'share_token', q.share_token,
      'created_at', q.created_at
    ),
    'tenant', jsonb_build_object(
      'slug', t.slug,
      'company_name', t.company_name,
      'trade_name', t.trade_name,
      'cnpj', t.cnpj,
      'phone', t.phone,
      'whatsapp', t.whatsapp,
      'email', t.email,
      'city', t.city,
      'state', t.state,
      'pix_key', t.pix_key,
      'pix_key_type', t.pix_key_type,
      'pix_receiver', t.pix_receiver,
      'pix_bank', t.pix_bank,
      'warranty_days', t.warranty_days,
      'warranty_terms', t.warranty_terms,
      'primary_color', t.primary_color,
      'logo_url', t.logo_url
    )
  ) INTO v_result
  FROM public.quotes q
  JOIN public.tenants t ON t.id = q.tenant_id
  WHERE q.share_token = trim(p_token)
    AND t.status IN ('trialing', 'active', 'past_due')
  LIMIT 1;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_quote_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_quote_by_token(TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_public_work_order_by_token(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'work_order', jsonb_build_object(
      'id', wo.id,
      'order_number', wo.order_number,
      'customer_name', wo.customer_name,
      'customer_city', wo.customer_city,
      'customer_address', wo.customer_address,
      'service_type', wo.service_type,
      'equipment_brand', wo.equipment_brand,
      'equipment_model', wo.equipment_model,
      'status', wo.status,
      'scheduled_for', wo.scheduled_for,
      'started_at', wo.started_at,
      'finished_at', wo.finished_at,
      'technician_name', wo.technician_name,
      'total_service', wo.total_service,
      'total_additionals', wo.total_additionals,
      'checklist', wo.checklist,
      'share_token', wo.share_token
    ),
    'events', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', ev.id,
          'event_type', ev.event_type,
          'title', ev.title,
          'description', ev.description,
          'media_urls', ev.media_urls,
          'additional_amount', ev.additional_amount,
          'status', ev.status,
          'client_feedback', ev.client_feedback,
          'created_at', ev.created_at
        ) ORDER BY ev.created_at ASC
      )
      FROM public.work_order_events ev
      WHERE ev.work_order_id = wo.id
    ), '[]'::jsonb),
    'tenant', jsonb_build_object(
      'slug', t.slug,
      'company_name', t.company_name,
      'phone', t.phone,
      'whatsapp', t.whatsapp,
      'primary_color', t.primary_color,
      'logo_url', t.logo_url
    )
  ) INTO v_result
  FROM public.work_orders wo
  JOIN public.tenants t ON t.id = wo.tenant_id
  WHERE wo.share_token = trim(p_token)
    AND t.status IN ('trialing', 'active', 'past_due')
  LIMIT 1;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_work_order_by_token(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_work_order_by_token(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. SUPABASE CUSTOM ACCESS TOKEN HOOK (Pronto para ativar em Auth -> Hooks)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.custom_access_token_hook(event JSONB)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := (event ->> 'user_id')::UUID;
  v_claims JSONB := event -> 'claims';
  v_app_meta JSONB := COALESCE(v_claims -> 'app_metadata', '{}'::jsonb);
  v_tenant_id UUID;
  v_role TEXT;
BEGIN
  SELECT tm.tenant_id, tm.role
  INTO v_tenant_id, v_role
  FROM public.tenant_memberships tm
  JOIN public.tenants t ON t.id = tm.tenant_id
  WHERE tm.user_id = v_user_id
    AND tm.status = 'active'
    AND t.status IN ('trialing', 'active', 'past_due')
  ORDER BY tm.created_at ASC
  LIMIT 1;

  IF v_tenant_id IS NOT NULL THEN
    v_app_meta := v_app_meta || jsonb_build_object(
      'active_tenant_id', v_tenant_id::TEXT,
      'role', v_role
    );
    v_claims := jsonb_set(v_claims, '{app_metadata}', v_app_meta, true);
    event := jsonb_set(event, '{claims}', v_claims, true);
  END IF;

  RETURN event;
END;
$$;

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.custom_access_token_hook(JSONB) TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.custom_access_token_hook(JSONB) FROM authenticated, anon, PUBLIC;

-- Permissões explícitas de schema/tabelas (necessárias em projetos Supabase Postgres 15/17)
-- Observação: RLS permanece ativo em 100% das tabelas; authenticated sempre passa pelas policies.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.plans TO anon;

NOTIFY pgrst, 'reload schema';
