-- Alinhamento do catálogo para NOVAS contratações, preservando 100% as condições vigentes dos tenants atuais.
ALTER TABLE public.tenants
  ADD COLUMN IF NOT EXISTS custom_max_users integer,
  ADD COLUMN IF NOT EXISTS custom_price_monthly_cents integer,
  ADD COLUMN IF NOT EXISTS billing_confirmed boolean NOT NULL DEFAULT false;

-- 1. Snapshot das condições vigentes em tenants existentes antes de atualizar a tabela plans
UPDATE public.tenants t
SET
  custom_max_users = COALESCE(t.custom_max_users, p.max_users),
  custom_price_monthly_cents = COALESCE(t.custom_price_monthly_cents, p.price_monthly_cents)
FROM public.plans p
WHERE t.plan_id = p.id
  AND (t.custom_max_users IS NULL OR t.custom_price_monthly_cents IS NULL);

-- 2. Atualiza os planos padrão para novas contratações (Starter R$ 149 / 2 usuários; Profissional R$ 299 / 8 usuários)
UPDATE public.plans
SET
  name = 'Starter',
  price_monthly_cents = 14900,
  price_yearly_cents = 149000,
  max_users = 2,
  updated_at = NOW()
WHERE slug = 'starter';

UPDATE public.plans
SET
  name = 'Profissional',
  price_monthly_cents = 29900,
  price_yearly_cents = 299000,
  max_users = 8,
  updated_at = NOW()
WHERE slug = 'pro';

UPDATE public.plans
SET
  name = 'Enterprise',
  updated_at = NOW()
WHERE slug = 'enterprise';
