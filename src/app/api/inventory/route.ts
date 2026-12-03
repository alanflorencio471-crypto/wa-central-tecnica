import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { InventoryService } from '@/modules/inventory/inventory-service';
import { isAdminOrCommercial } from '@/lib/security';

export async function GET(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || undefined;
    const alertsOnly = searchParams.get('alerts') === 'true';

    const tenantId = authCtx.tenantId;
    const supabase = createAdminSupabase();

    if (alertsOnly) {
      const lowStockItems = await InventoryService.getLowStockAlerts(supabase, tenantId);
      return NextResponse.json({ success: true, alerts: lowStockItems });
    }

    const items = await InventoryService.listItems(supabase, tenantId, { category });
    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar estoque.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const tenantId = authCtx.tenantId;
    const performedBy = authCtx.profile?.full_name || 'Usuário do Sistema';

    const body = await request.json();
    const action = body.action || 'movement';
    const supabase = createAdminSupabase();

    if (action === 'movement') {
      const {
        itemId,
        movementType,
        quantity,
        fromLocation,
        toLocation,
        workOrderId,
        technicianId,
        reason,
      } = body;

      if (!itemId || !movementType || !quantity) {
        return NextResponse.json({ error: 'itemId, movementType e quantity são obrigatórios.' }, { status: 400 });
      }

      const movement = await InventoryService.registerMovement(supabase, tenantId, {
        itemId,
        movementType,
        quantity: Number(quantity),
        fromLocation,
        toLocation,
        workOrderId,
        technicianId,
        performedBy,
        reason,
      });

      return NextResponse.json({ success: true, movement });
    }

    if (action === 'create_item') {
      if (!isAdminOrCommercial(authCtx.role)) {
        return NextResponse.json({ error: 'Sem permissão para cadastrar novos itens de estoque.' }, { status: 403 });
      }
      const {
        code,
        name,
        category = 'part',
        unit = 'un',
        costPrice = 0,
        salePrice = 0,
        stockCentral = 0,
        stockVehicle = 0,
        minStockAlert = 5,
      } = body;

      if (!code || !name) {
        return NextResponse.json({ error: 'Código e nome do item são obrigatórios.' }, { status: 400 });
      }

      const { data, error } = await supabase
        .from('stock_items')
        .insert({
          tenant_id: tenantId,
          code,
          name,
          category,
          unit,
          cost_price: Number(costPrice),
          sale_price: Number(salePrice),
          stock_central: Number(stockCentral),
          stock_vehicle: Number(stockVehicle),
          min_stock_alert: Number(minStockAlert),
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, item: data });
    }

    return NextResponse.json({ error: 'Ação não reconhecida.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao processar estoque.' }, { status: 500 });
  }
}
