import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getPmocContracts } from '@/lib/pmoc';
import { isAdminOrCommercial } from '@/lib/security';
import { ensureWorkOrderForPmocContract, listWorkOrdersByContract } from '@/lib/contract-work-order';

export async function GET() {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const [contracts, workOrdersByContract] = await Promise.all([
      getPmocContracts(authCtx.tenantId),
      listWorkOrdersByContract(authCtx.tenantId),
    ]);
    return NextResponse.json({ success: true, contracts, workOrdersByContract });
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

    // 1. Criar novo Contrato PMOC (se fechado/ativo, já converte automaticamente na 1ª Ordem de Serviço)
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

      let workOrder: any = null;
      if (data.status === 'ativo') {
        const resWo = await ensureWorkOrderForPmocContract({
          tenantId,
          contract: data,
        });
        workOrder = resWo.workOrder;
      }

      return NextResponse.json({ success: true, contract: data, workOrder });
    }

    // 1B. Editar Contrato PMOC existente (e se fechado/ativado, gera automaticamente a Ordem de Serviço)
    if (action === 'update') {
      const id = String(body.id || '').trim();
      if (!id) return NextResponse.json({ error: 'id obrigatório.' }, { status: 400 });

      const { data: current } = await supabase
        .from('pmoc_contracts')
        .select('*')
        .eq('id', id)
        .eq('tenant_id', tenantId)
        .maybeSingle();
      if (!current) return NextResponse.json({ error: 'Contrato PMOC não encontrado.' }, { status: 404 });

      const updates = {
        customer_name: body.customer_name ?? current.customer_name,
        customer_document: body.customer_document ?? current.customer_document,
        customer_phone: body.customer_phone ?? current.customer_phone,
        customer_address: body.customer_address ?? current.customer_address,
        customer_city: body.customer_city ?? current.customer_city,
        responsible_name: body.responsible_name ?? current.responsible_name,
        technical_registry: body.technical_registry ?? current.technical_registry,
        frequency: body.frequency ?? current.frequency,
        monthly_amount: body.monthly_amount !== undefined ? Number(body.monthly_amount) || 0 : current.monthly_amount,
        status: body.status ?? current.status,
        next_visit_date: body.next_visit_date ?? current.next_visit_date,
        equipment_list: Array.isArray(body.equipment_list) ? body.equipment_list : current.equipment_list,
      };

      const { data: updated, error: upErr } = await supabase
        .from('pmoc_contracts')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', tenantId)
        .select('*')
        .single();

      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }

      let workOrder: any = null;
      if (updated.status === 'ativo') {
        const resWo = await ensureWorkOrderForPmocContract({
          tenantId,
          contract: updated,
        });
        if (!resWo.alreadyExisted) {
          workOrder = resWo.workOrder;
        }
      }

      return NextResponse.json({ success: true, contract: updated, workOrder });
    }

    // 2. Gerar Ordem de Serviço Preventiva a partir do PMOC
    if (action === 'gerar_os') {
      const { contractId } = body;
      const { data: current } = contractId
        ? await supabase
            .from('pmoc_contracts')
            .select('*')
            .eq('id', contractId)
            .eq('tenant_id', tenantId)
            .maybeSingle()
        : { data: null };

      const contractObj: any = current || {
        id: contractId || 'avulso',
        contract_number: body.contractNumber || 'PMOC',
        customer_name: body.customerName,
        customer_phone: body.customerPhone || '',
        customer_address: body.customerAddress || '',
        customer_city: body.customerCity || 'Indaiatuba',
        frequency: 'mensal',
        monthly_amount: Number(body.monthlyAmount) || 0,
        equipment_list: [],
      };

      const { workOrder: woData } = await ensureWorkOrderForPmocContract({
        tenantId,
        contract: contractObj,
        forceNewCycle: true,
      });

      if (contractId) {
        const nextDate = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];
        await supabase
          .from('pmoc_contracts')
          .update({
            last_visit_date: new Date().toISOString().split('T')[0],
            next_visit_date: nextDate,
          })
          .eq('id', contractId)
          .eq('tenant_id', tenantId);
      }

      return NextResponse.json({ success: true, workOrder: woData });
    }

    return NextResponse.json({ error: 'Ação inválida' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
