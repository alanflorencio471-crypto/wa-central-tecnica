-- =============================================================================
-- MODULOS CONFIGURAVEIS POR EMPRESA (TENANT FEATURE FLAGS) + PORTFÓLIO CLIENTES
-- =============================================================================

ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS enabled_modules JSONB;

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS cpf_cnpj TEXT,
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;
