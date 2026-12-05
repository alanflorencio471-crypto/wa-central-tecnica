-- ============================================================================
-- MÓDULO MARKETING & CAMPANHAS (MULTI-TENANT · API-FIRST GOOGLE & META ADS)
-- ============================================================================
-- Preparado desde o dia 1 para sincronização direta via Google Ads API / Meta API
-- (external_campaign_id, sync_source, last_synced_at) e cruzamento com o ERP.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'google_ads'
    CHECK (channel IN ('google_ads', 'meta_ads', 'organico', 'indicacao', 'outro')),
  name TEXT NOT NULL,
  external_campaign_id TEXT,
  sync_source TEXT NOT NULL DEFAULT 'manual'
    CHECK (sync_source IN ('manual', 'google_ads_api', 'meta_ads_api')),
  status TEXT NOT NULL DEFAULT 'ativa'
    CHECK (status IN ('ativa', 'pausada', 'concluida')),
  period_start DATE NOT NULL DEFAULT CURRENT_DATE,
  period_end DATE,
  spend NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (spend >= 0),
  impressions INTEGER NOT NULL DEFAULT 0 CHECK (impressions >= 0),
  clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  leads_reported INTEGER NOT NULL DEFAULT 0 CHECK (leads_reported >= 0),
  notes TEXT,
  last_synced_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_tenant
  ON public.marketing_campaigns(tenant_id, period_start DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marketing_campaigns_external
  ON public.marketing_campaigns(tenant_id, channel, external_campaign_id)
  WHERE external_campaign_id IS NOT NULL;

ALTER TABLE public.marketing_campaigns ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "marketing_campaigns_tenant_manager" ON public.marketing_campaigns;
CREATE POLICY "marketing_campaigns_tenant_manager" ON public.marketing_campaigns
  FOR ALL TO authenticated
  USING (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial')
  )
  WITH CHECK (
    tenant_id = public.current_tenant_id()
    AND public.current_tenant_role() IN ('owner', 'admin', 'manager', 'commercial')
  );

GRANT ALL ON public.marketing_campaigns TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.marketing_campaigns TO authenticated;

NOTIFY pgrst, 'reload schema';
