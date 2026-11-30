-- ============================================================================
-- FASE 3: ESTOQUE AUDITÁVEL & INVENTÁRIO DE MÁQUINAS (FIELD SERVICE)
-- Suporte completo a insumos de climatização, rastreio por QR Code e baixa de OS
-- ============================================================================

-- 1. TABELA DE ITENS DE ESTOQUE (Peças, Insumos e Ferramentas)
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('pipe', 'gas', 'bracket', 'electrical', 'tool', 'chemical', 'part')),
    unit TEXT NOT NULL DEFAULT 'un',
    cost_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    sale_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    stock_central NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    stock_vehicle NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    min_stock_alert NUMERIC(10,2) NOT NULL DEFAULT 5.00,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT stock_items_tenant_code_key UNIQUE (tenant_id, code)
);

-- 2. TABELA DE MOVIMENTAÇÕES DE ESTOQUE (Livro-Razão Imutável / Audit Trail)
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    item_id UUID NOT NULL REFERENCES public.stock_items(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL CHECK (movement_type IN ('in_purchase', 'out_work_order', 'transfer_to_vehicle', 'transfer_to_central', 'loss_adjustment', 'return')),
    quantity NUMERIC(10,2) NOT NULL,
    from_location TEXT NOT NULL DEFAULT 'central',
    to_location TEXT NOT NULL DEFAULT 'central',
    work_order_id UUID REFERENCES public.work_orders(id) ON DELETE SET NULL,
    technician_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    performed_by TEXT NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. TABELA DE EQUIPAMENTOS DO CLIENTE (Inventário com QR Code e Número de Série)
CREATE TABLE IF NOT EXISTS public.customer_equipments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES public.organization_settings(id) ON DELETE CASCADE DEFAULT '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
    customer_id UUID REFERENCES public.customers(id) ON DELETE CASCADE,
    brand TEXT NOT NULL,
    model TEXT,
    serial_number TEXT,
    qr_code TEXT UNIQUE DEFAULT encode(gen_random_bytes(8), 'hex'),
    capacity_btu TEXT,
    refrigerant_gas TEXT,
    installation_date DATE,
    warranty_until DATE,
    environment_location TEXT,
    last_maintenance_at TIMESTAMPTZ,
    photos JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. ÍNDICES DE PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_stock_items_tenant_id ON public.stock_items(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_items_category ON public.stock_items(category);
CREATE INDEX IF NOT EXISTS idx_stock_movements_tenant_id ON public.stock_movements(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_item_id ON public.stock_movements(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_wo_id ON public.stock_movements(work_order_id);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_tenant_id ON public.customer_equipments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_customer_id ON public.customer_equipments(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_qr_code ON public.customer_equipments(qr_code);
CREATE INDEX IF NOT EXISTS idx_customer_equipments_serial ON public.customer_equipments(serial_number);

-- 5. CATÁLOGO PADRÃO DE INSUMOS DE CLIMATIZAÇÃO (W.A. Climatização)
INSERT INTO public.stock_items (tenant_id, code, name, category, unit, cost_price, sale_price, stock_central, stock_vehicle, min_stock_alert)
VALUES
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-14', 'Tubulação de Cobre 1/4" (Parede 0.79mm)', 'pipe', 'm', 14.50, 28.00, 100.00, 20.00, 25.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-38', 'Tubulação de Cobre 3/8" (Parede 0.79mm)', 'pipe', 'm', 19.80, 36.00, 80.00, 15.00, 20.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'COBRE-12', 'Tubulação de Cobre 1/2" (Parede 0.79mm)', 'pipe', 'm', 26.50, 48.00, 60.00, 10.00, 15.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'GAS-R410A', 'Gás Refrigerante R-410A Virgem (DAC)', 'gas', 'kg', 58.00, 120.00, 25.00, 5.00, 6.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'GAS-R32', 'Gás Ecológico R-32 Puro (Garrafa)', 'gas', 'kg', 75.00, 150.00, 20.00, 4.00, 5.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'SUP-COND-450', 'Suporte Condensadora 450mm Pintura Eletrostática', 'bracket', 'par', 38.00, 80.00, 30.00, 6.00, 10.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'SUP-COND-550', 'Suporte Condensadora 550mm Reforçado', 'bracket', 'par', 48.00, 95.00, 20.00, 4.00, 8.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'CABO-PP-4X15', 'Cabo de Comando PP 4 x 1.5mm', 'electrical', 'm', 4.80, 10.00, 150.00, 30.00, 30.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'FITA-PVC-BR', 'Fita PVC Branca sem Adesivo para Acabamento', 'chemical', 'un', 6.50, 15.00, 40.00, 10.00, 12.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'ESPU-ISO-14', 'Isolamento Térmico Blindado 1/4" Branco UV', 'pipe', 'm', 3.20, 8.00, 100.00, 20.00, 25.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'ESPU-ISO-38', 'Isolamento Térmico Blindado 3/8" Branco UV', 'pipe', 'm', 3.80, 9.00, 80.00, 15.00, 20.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'CAP-35-5UF', 'Capacitor Duplo 35+5 uF 450V para Split', 'part', 'un', 22.00, 55.00, 15.00, 3.00, 5.00),
    ('631cc317-1b0e-4ab7-b222-cd61a51cce8c', 'BACT-ANVISA', 'Detergente Bactericida Concentrado Anvisa (Higienização)', 'chemical', 'litro', 28.00, 60.00, 12.00, 3.00, 4.00)
ON CONFLICT (tenant_id, code) DO NOTHING;

-- 6. POLÍTICAS ROW LEVEL SECURITY (RLS) MULTI-TENANT

ALTER TABLE public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_equipments ENABLE ROW LEVEL SECURITY;

-- 6.1 STOCK_ITEMS
DROP POLICY IF EXISTS "Tenant gerencia seu estoque" ON public.stock_items;
CREATE POLICY "Tenant gerencia seu estoque" ON public.stock_items
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

-- 6.2 STOCK_MOVEMENTS
DROP POLICY IF EXISTS "Tenant visualiza movimentacoes de estoque" ON public.stock_movements;
DROP POLICY IF EXISTS "Tenant registra movimentacoes de estoque" ON public.stock_movements;

CREATE POLICY "Tenant visualiza movimentacoes de estoque" ON public.stock_movements
    FOR SELECT
    TO authenticated
    USING (tenant_id = public.current_tenant_id());

CREATE POLICY "Tenant registra movimentacoes de estoque" ON public.stock_movements
    FOR INSERT
    TO authenticated
    WITH CHECK (tenant_id = public.current_tenant_id());

-- 6.3 CUSTOMER_EQUIPMENTS
DROP POLICY IF EXISTS "Tenant gerencia equipamentos dos clientes" ON public.customer_equipments;
DROP POLICY IF EXISTS "Cliente consulta seu equipamento via token ou qr_code" ON public.customer_equipments;

CREATE POLICY "Tenant gerencia equipamentos dos clientes" ON public.customer_equipments
    FOR ALL
    TO authenticated
    USING (tenant_id = public.current_tenant_id())
    WITH CHECK (tenant_id = public.current_tenant_id());

CREATE POLICY "Cliente consulta seu equipamento via token ou qr_code" ON public.customer_equipments
    FOR SELECT
    TO anon
    USING (qr_code IS NOT NULL);
