-- Expande o CHECK constraint de tenants.segment para aceitar todos os novos segmentos
ALTER TABLE public.tenants DROP CONSTRAINT IF EXISTS tenants_segment_check;
ALTER TABLE public.tenants
  ADD CONSTRAINT tenants_segment_check
  CHECK (segment IN (
    'climatizacao',
    'educacao',
    'saude_estetica',
    'consultoria',
    'beleza_bem_estar',
    'eletrica',
    'energia_solar',
    'facilities',
    'servicos_gerais'
  ));
