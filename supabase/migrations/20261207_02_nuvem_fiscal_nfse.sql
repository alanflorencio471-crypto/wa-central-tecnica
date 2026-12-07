-- =============================================================================
-- CONECTOR NUVEM FISCAL (EMISSOR NACIONAL MEI / PREFEITURAS) + CERTIFICADO A1
-- =============================================================================

ALTER TABLE public.tenant_payment_configs
  ADD COLUMN IF NOT EXISTS nfse_provider TEXT NOT NULL DEFAULT 'asaas'
    CHECK (nfse_provider IN ('asaas', 'nuvem_fiscal', 'manual_mei')),
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_env TEXT NOT NULL DEFAULT 'sandbox'
    CHECK (nuvem_fiscal_env IN ('sandbox', 'production')),
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_client_id TEXT,
  ADD COLUMN IF NOT EXISTS nuvem_fiscal_client_secret TEXT,
  ADD COLUMN IF NOT EXISTS nfse_ctrib_nac TEXT DEFAULT '140101',
  ADD COLUMN IF NOT EXISTS nfse_inscricao_municipal TEXT,
  ADD COLUMN IF NOT EXISTS nfse_regime_tributario TEXT DEFAULT 'mei',
  ADD COLUMN IF NOT EXISTS nfse_cert_uploaded_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS nfse_cert_valid_until TIMESTAMPTZ;
