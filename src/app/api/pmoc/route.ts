import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getPmocContracts } from '@/lib/pmoc';
import { isAdminOrCommercial } from '@/lib/security';

export async function GET() {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const contracts = await getPmocContracts(authCtx.tenantId);
    return NextResponse.json({ success: true, contracts });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (!isAdminOrCommercial(authCtx.role)) {
      return NextResponse.json({ error: 'Sem permissão para gerenciar contratos PMOC.' }, { status: 403 });
    }

    const body = await request.json();
    const action = body.action || 'create';

    const supabase = createAdminSupabase();
    const tenantId = authCtx.tenantId;

    // 1. Criar novo Contrato PMOC
    if (action === 'create') {
      const year = new Date().getFullYear();
      const count = Math.floor(Math.random() * 900) + 100;
      const contractNumber = body.contract_number || `PMOC-${year}-${count}`;

      const payload = {
        tenant_id: tenantId,
        contract_number: contractNumber,
        customer_name: body.customer_name,
        customer_document: body.customer_document || '',
        customer_phone: body.customer_phone || '',
        customer_address: body.customer_address || '',
        customer_city: body.customer_city || 'Indaiatuba',
        responsible_name: body.responsible_name || 'William Andrade Mata',
        technical_registry: body.technical_registry || 'CFT/CRT SP 54075847',
        frequency: body.frequency || 'mensal',
        monthly_amount: Number(body.monthly_amount) || 0,
        status: body.status || 'ativo',
        equipment_list: body.equipment_list || [],
        technician_notes: body.technician_notes || '',
        next_visit_date: body.next_visit_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      };

      const { data, error } = await supabase
        .from('pmoc_contracts')
        .insert(payload)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, contract: data });
    }

    // 2. Gerar Ordem de Serviço Preventiva a partir do PMOC
    if (action === 'gerar_os') {
      const { contractId, contractNumber, customerName, customerPhone, customerAddress, customerCity, monthlyAmount, equipmentCount } = body;

      const year = new Date().getFullYear();
      const randomSeq = Math.floor(Math.random() * 900) + 100;
      const orderNumber = `OS-PMOC-${year}-${randomSeq}`;

      const osPayload = {
        tenant_id: tenantId,
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: customerPhone || '',
        customer_address: customerAddress || '',
        customer_city: customerCity || 'Indaiatuba',
        service_type: 'manutencao',
        equipment_brand: 'Contrato PMOC',
        equipment_model: `${equipmentCount || 1} máquinas inspecionadas`,
        technician_notes: `Visita Preventiva PMOC vinculada ao Contrato ${contractNumber}. Limpeza química de bandejas, filtros e verificação elétrica.`,
        status: 'pendente',
        total_service: Number(monthlyAmount) || 0,
        checklist: {
          items: [
            { id: '1', label: 'Higienização de bandejas com bactericida Anvisa', checked: true },
            { id: '2', label: 'Limpeza e desinfecção de serpentinas', checked: true },
            { id: '3', label: 'Inspeção e troca/limpeza dos filtros de ar', checked: true },
            { id: '4', label: 'Desobstrução e teste de escoamento do dreno', checked: true },
            { id: '5', label: 'Medição de corrente e tensão elétrica', checked: true },
          ],
        },
      };

      const { data: woData, error: woError } = await supabase
        .from('work_orders')
        .insert(osPayload)
        .select()
        .single();

      if (woError) {
        return NextResponse.json({ error: woError.message }, { status: 500 });
      }

      // Atualiza data da última e próxima visita no contrato
      if (contractId) {
        const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
        await supabase
          .from('pmoc_contracts')
          .update({
            last_visit_date: new Date().toISOString().split('T')[0],
            next_visit_date: nextDate,
          })
          .eq('id', contractId);
      }

      return NextResponse.json({ success: true, workOrder: woData });
    }

    return NextResponse.json({ error: 'Ação inválida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
