-- ============================================================================
-- MÓDULO: CONTRATOS CORPORATIVOS & SUBCONTRATAÇÃO (NÃO É PMOC)
-- ============================================================================
-- Suporta contratos B2B2B (Contratante Parceira -> Executante -> Cliente Final),
-- inventário de pontos/filtros (ex.: CAG / Água Gelada), ciclos mensais com
-- checklist ponto a ponto, registro de turnos/horas, anomalias (registro travado)
-- e controle de documentação SST (Empresa + Técnicos).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.service_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE RESTRICT,
  contract_number TEXT NOT NULL,
  title TEXT NOT NULL,
  contract_type TEXT NOT NULL DEFAULT 'subcontratacao_cag'
    CHECK (contract_type IN ('subcontratacao_cag', 'manutencao_corporativa', 'outro')),
  status TEXT NOT NULL DEFAULT 'rascunho'
    CHECK (status IN ('rascunho', 'em_revisao', 'aprovado_assinatura', 'assinado', 'enviado', 'ativo', 'pausado', 'encerrado')),

  -- Empresa Contratante (Parceira que subcontrata)
  partner_name TEXT NOT NULL,
  partner_cnpj TEXT,
  partner_contact TEXT,
  partner_phone TEXT,
  partner_email TEXT,
  partner_address TEXT,

  -- Cliente Final / Local de Execução (ex.: PUC)
  end_client_name TEXT NOT NULL,
  end_client_unit TEXT,
  end_client_address TEXT,
  end_client_city TEXT DEFAULT 'Campinas',

  -- Condições Comerciais e Operacionais
  monthly_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_terms TEXT DEFAULT '30 dias após emissão da NF',
  requires_nf BOOLEAN NOT NULL DEFAULT true,
  duration_months INTEGER NOT NULL DEFAULT 12,
  adjustment_index TEXT DEFAULT 'IPCA',
  notice_days INTEGER NOT NULL DEFAULT 30,
  review_60_days BOOLEAN NOT NULL DEFAULT true,
  execution_window TEXT DEFAULT 'Após 18h (seg. a sex.) ou Sábados',
  monthly_hours_cap INTEGER NOT NULL DEFAULT 32,
  parts_responsibility TEXT DEFAULT 'Contratante (peças, juntas, telas e corretivas fora do escopo)',
  start_date DATE DEFAULT CURRENT_DATE,

  -- Estruturas ricas (Cláusulas, Pontos/Filtros, Ciclos Mensais, SST)
  clauses JSONB NOT NULL DEFAULT '[]'::jsonb,
  scope_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  monthly_cycles JSONB NOT NULL DEFAULT '{}'::jsonb,
  sst_docs JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,

  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_contracts_tenant ON public.service_contracts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_service_contracts_token ON public.service_contracts(share_token);
CREATE UNIQUE INDEX IF NOT EXISTS idx_service_contracts_tenant_number ON public.service_contracts(tenant_id, contract_number);

ALTER TABLE public.service_contracts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_contracts_tenant_isolation" ON public.service_contracts;
CREATE POLICY "service_contracts_tenant_isolation" ON public.service_contracts
  FOR ALL TO authenticated
  USING (tenant_id = public.current_tenant_id())
  WITH CHECK (tenant_id = public.current_tenant_id());
