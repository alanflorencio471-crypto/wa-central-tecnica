-- ============================================================================
-- FASE 8 / MULTI-VERTICAL: SEGMENTO POR EMPRESA + BILLING RECORRENTE (ASAAS)
-- ============================================================================
-- 100% aditiva e idempotente.
-- ============================================================================

-- 1. Segmento de atuação por empresa (habilita/desabilita módulos específicos como PMOC/HVAC)
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS segment TEXT NOT NULL DEFAULT 'climatizacao'
  CHECK (segment IN ('climatizacao', 'eletrica', 'energia_solar', 'facilities', 'servicos_gerais'));

-- 2. Campos auxiliares de cobrança recorrente em subscriptions (Asaas / Stripe)
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS payment_url TEXT,
  ADD COLUMN IF NOT EXISTS last_payment_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS external_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS external_subscription_id TEXT;

CREATE INDEX IF NOT EXISTS idx_subscriptions_external_sub
  ON public.subscriptions(external_subscription_id)
  WHERE external_subscription_id IS NOT NULL;

NOTIFY pgrst, 'reload schema';
