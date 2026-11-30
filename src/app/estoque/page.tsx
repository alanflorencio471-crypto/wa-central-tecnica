import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { getAuthenticatedUserContext, createAdminSupabase } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { Package } from 'lucide-react';
import { InventoryService } from '@/modules/inventory/inventory-service';
import EstoqueManager from './EstoqueManager';

export const metadata: Metadata = {
  title: 'Estoque & Materiais | WA Central Técnica',
  description: 'Controle de peças, insumos de climatização, estoque central e da van do técnico.',
};

export const dynamic = 'force-dynamic';

export default async function EstoquePage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, tenantId } = ctx;
  const adminSupabase = createAdminSupabase();

  let items: any[] = [];
  try {
    items = await InventoryService.listItems(adminSupabase, tenantId, { onlyActive: false });
  } catch (err) {
    console.error('Erro ao listar itens de estoque:', err);
  }

  // Se a tabela ainda não foi criada no Supabase pelo SQL Editor, exibe dados padrão de demonstração da climatização
  if (!items || items.length === 0) {
    items = [
      { id: '1', tenantId, code: 'COBRE-14', name: 'Tubulação de Cobre 1/4" (Parede 0.79mm)', category: 'pipe', unit: 'm', costPrice: 14.50, salePrice: 28.00, stockCentral: 100, stockVehicle: 20, minStockAlert: 25, active: true, createdAt: '', updatedAt: '' },
      { id: '2', tenantId, code: 'COBRE-38', name: 'Tubulação de Cobre 3/8" (Parede 0.79mm)', category: 'pipe', unit: 'm', costPrice: 19.80, salePrice: 36.00, stockCentral: 80, stockVehicle: 15, minStockAlert: 20, active: true, createdAt: '', updatedAt: '' },
      { id: '3', tenantId, code: 'COBRE-12', name: 'Tubulação de Cobre 1/2" (Parede 0.79mm)', category: 'pipe', unit: 'm', costPrice: 26.50, salePrice: 48.00, stockCentral: 60, stockVehicle: 10, minStockAlert: 15, active: true, createdAt: '', updatedAt: '' },
      { id: '4', tenantId, code: 'GAS-R410A', name: 'Gás Refrigerante R-410A Virgem (DAC)', category: 'gas', unit: 'kg', costPrice: 58.00, salePrice: 120.00, stockCentral: 25, stockVehicle: 5, minStockAlert: 6, active: true, createdAt: '', updatedAt: '' },
      { id: '5', tenantId, code: 'GAS-R32', name: 'Gás Ecológico R-32 Puro (Garrafa)', category: 'gas', unit: 'kg', costPrice: 75.00, salePrice: 150.00, stockCentral: 20, stockVehicle: 4, minStockAlert: 5, active: true, createdAt: '', updatedAt: '' },
      { id: '6', tenantId, code: 'SUP-COND-450', name: 'Suporte Condensadora 450mm Eletrostática', category: 'bracket', unit: 'par', costPrice: 38.00, salePrice: 80.00, stockCentral: 30, stockVehicle: 6, minStockAlert: 10, active: true, createdAt: '', updatedAt: '' },
      { id: '7', tenantId, code: 'CABO-PP-4X15', name: 'Cabo de Comando PP 4 x 1.5mm', category: 'electrical', unit: 'm', costPrice: 4.80, salePrice: 10.00, stockCentral: 150, stockVehicle: 30, minStockAlert: 30, active: true, createdAt: '', updatedAt: '' },
      { id: '8', tenantId, code: 'CAP-35-5UF', name: 'Capacitor Duplo 35+5 uF 450V para Split', category: 'part', unit: 'un', costPrice: 22.00, salePrice: 55.00, stockCentral: 15, stockVehicle: 3, minStockAlert: 5, active: true, createdAt: '', updatedAt: '' },
      { id: '9', tenantId, code: 'BACT-ANVISA', name: 'Detergente Bactericida Concentrado Anvisa', category: 'chemical', unit: 'litro', costPrice: 28.00, salePrice: 60.00, stockCentral: 12, stockVehicle: 3, minStockAlert: 4, active: true, createdAt: '', updatedAt: '' },
    ];
  }

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <Package className="w-7 h-7 text-sky-600" />
              Gestão de Estoque & Materiais
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Controle de tubulações de cobre, gases refrigerantes, suportes e baixa automática por Ordem de Serviço.
            </p>
          </div>
        </div>

        {/* Gerenciador Interativo */}
        <EstoqueManager initialItems={items} />
      </div>
    </AppShell>
  );
}
