-- =============================================================================
-- PAGAMENTOS (PIX / BOLETO / CARTAO) E EMISSAO DE NFS-e POR TENANT (ASAAS v3)
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.tenant_payment_configs (
  tenant_id UUID PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'asaas',
  environment TEXT NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  asaas_api_key TEXT,
  asaas_webhook_token TEXT,
  nfse_municipal_service_id TEXT,
  nfse_municipal_service_code TEXT,
  nfse_municipal_service_name TEXT,
  nfse_iss_rate NUMERIC(5,2) NOT NULL DEFAULT 2.00,
  nfse_auto_issue BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.tenant_payment_configs ENABLE ROW LEVEL SECURITY;

-- Segredos de API ficam restritos ao service_role no servidor (nunca expostos ao browser)
GRANT ALL ON public.tenant_payment_configs TO service_role;

ALTER TABLE public.financial_entries
  ADD COLUMN IF NOT EXISTS asaas_payment_id TEXT,
  ADD COLUMN IF NOT EXISTS asaas_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS payment_url TEXT,
  ADD COLUMN IF NOT EXISTS pix_qr_code TEXT,
  ADD COLUMN IF NOT EXISTS pix_copy_paste TEXT,
  ADD COLUMN IF NOT EXISTS boleto_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_id TEXT,
  ADD COLUMN IF NOT EXISTS nfse_status TEXT,
  ADD COLUMN IF NOT EXISTS nfse_number TEXT,
  ADD COLUMN IF NOT EXISTS nfse_pdf_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_xml_url TEXT,
  ADD COLUMN IF NOT EXISTS nfse_error TEXT;

CREATE INDEX IF NOT EXISTS idx_financial_entries_asaas_payment_id
  ON public.financial_entries(asaas_payment_id)
  WHERE asaas_payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_financial_entries_nfse_id
  ON public.financial_entries(nfse_id)
  WHERE nfse_id IS NOT NULL;
