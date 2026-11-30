// =============================================================================
// DOMÍNIO: SERVIÇO DE ESTOQUE AUDITÁVEL & MOVIMENTAÇÕES (FIELD SERVICE)
// =============================================================================

import { SupabaseClient } from '@supabase/supabase-js';
import { InventoryItem, StockMovement, MovementType, StockLocation } from './types';

export interface DeductMaterialItem {
  itemId: string;
  quantity: number;
  location?: StockLocation; // 'vehicle' (van do técnico) ou 'central'
  reason?: string;
}

export class InventoryService {
  /**
   * Lista todos os itens de estoque do tenant
   */
  static async listItems(
    supabase: SupabaseClient,
    tenantId: string,
    options?: { category?: string; onlyActive?: boolean }
  ): Promise<InventoryItem[]> {
    let query = supabase
      .from('stock_items')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('name');

    if (options?.category) {
      query = query.eq('category', options.category);
    }

    if (options?.onlyActive !== false) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((row) => ({
      id: row.id,
      tenantId: row.tenant_id,
      code: row.code,
      name: row.name,
      category: row.category,
      unit: row.unit,
      costPrice: Number(row.cost_price),
      salePrice: Number(row.sale_price),
      stockCentral: Number(row.stock_central),
      stockVehicle: Number(row.stock_vehicle),
      minStockAlert: Number(row.min_stock_alert),
      active: row.active,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
  }

  /**
   * Retorna os itens que estão com estoque total abaixo do nível de alerta mínimo
   */
  static async getLowStockAlerts(
    supabase: SupabaseClient,
    tenantId: string
  ): Promise<InventoryItem[]> {
    const items = await this.listItems(supabase, tenantId, { onlyActive: true });
    return items.filter((item) => item.stockCentral + item.stockVehicle <= item.minStockAlert);
  }

  /**
   * Registra uma movimentação no estoque e atualiza os saldos de forma auditável
   */
  static async registerMovement(
    supabase: SupabaseClient,
    tenantId: string,
    payload: {
      itemId: string;
      movementType: MovementType;
      quantity: number;
      fromLocation?: StockLocation;
      toLocation?: StockLocation;
      workOrderId?: string;
      technicianId?: string;
      performedBy: string;
      reason?: string;
    }
  ): Promise<StockMovement> {
    const { itemId, movementType, quantity, fromLocation = 'central', toLocation = 'central', workOrderId, technicianId, performedBy, reason } = payload;

    if (quantity <= 0) {
      throw new Error('A quantidade da movimentação deve ser maior que zero.');
    }

    // 1. Busca o item atual para calcular novo saldo
    const { data: item, error: fetchErr } = await supabase
      .from('stock_items')
      .select('*')
      .eq('id', itemId)
      .eq('tenant_id', tenantId)
      .single();

    if (fetchErr || !item) {
      throw new Error('Item de estoque não encontrado.');
    }

    let newStockCentral = Number(item.stock_central);
    let newStockVehicle = Number(item.stock_vehicle);

    switch (movementType) {
      case 'in_purchase':
        // Entrada de compra no estoque central
        newStockCentral += quantity;
        break;

      case 'transfer_to_vehicle':
        // Transferência do galpão para a van do técnico
        if (newStockCentral < quantity) {
          throw new Error(`Saldo insuficiente no estoque central. Disponível: ${newStockCentral} ${item.unit}`);
        }
        newStockCentral -= quantity;
        newStockVehicle += quantity;
        break;

      case 'transfer_to_central':
        // Retorno da van do técnico para o galpão central
        if (newStockVehicle < quantity) {
          throw new Error(`Saldo insuficiente no veículo. Disponível: ${newStockVehicle} ${item.unit}`);
        }
        newStockVehicle -= quantity;
        newStockCentral += quantity;
        break;

      case 'out_work_order':
        // Baixa por consumo em atendimento técnico
        if (fromLocation === 'vehicle') {
          newStockVehicle = Math.max(0, newStockVehicle - quantity);
        } else {
          newStockCentral = Math.max(0, newStockCentral - quantity);
        }
        break;

      case 'loss_adjustment':
        // Ajuste por perda/dano
        if (fromLocation === 'vehicle') {
          newStockVehicle = Math.max(0, newStockVehicle - quantity);
        } else {
          newStockCentral = Math.max(0, newStockCentral - quantity);
        }
        break;

      case 'return':
        // Devolução de sobra de obra
        if (toLocation === 'vehicle') {
          newStockVehicle += quantity;
        } else {
          newStockCentral += quantity;
        }
        break;
    }

    // 2. Atualiza os saldos no item
    const { error: updateErr } = await supabase
      .from('stock_items')
      .update({
        stock_central: newStockCentral,
        stock_vehicle: newStockVehicle,
        updated_at: new Date().toISOString(),
      })
      .eq('id', itemId)
      .eq('tenant_id', tenantId);

    if (updateErr) throw updateErr;

    // 3. Registra a linha no histórico imutável (Livro-Razão)
    const { data: movement, error: moveErr } = await supabase
      .from('stock_movements')
      .insert({
        tenant_id: tenantId,
        item_id: itemId,
        movement_type: movementType,
        quantity,
        from_location: fromLocation,
        to_location: toLocation,
        work_order_id: workOrderId || null,
        technician_id: technicianId || null,
        performed_by: performedBy,
        reason: reason || `Movimentação ${movementType}`,
      })
      .select()
      .single();

    if (moveErr) throw moveErr;

    return {
      id: movement.id,
      tenantId: movement.tenant_id,
      itemId: movement.item_id,
      movementType: movement.movement_type,
      quantity: Number(movement.quantity),
      fromLocation: movement.from_location,
      toLocation: movement.to_location,
      workOrderId: movement.work_order_id,
      technicianId: movement.technician_id,
      performedBy: movement.performed_by,
      reason: movement.reason,
      createdAt: movement.created_at,
    };
  }

  /**
   * Dá baixa automática nos materiais utilizados ao concluir uma Ordem de Serviço
   */
  static async deductMaterialsForWorkOrder(
    supabase: SupabaseClient,
    tenantId: string,
    workOrderId: string,
    materials: DeductMaterialItem[],
    performedBy: string,
    technicianId?: string
  ): Promise<StockMovement[]> {
    const movements: StockMovement[] = [];

    for (const mat of materials) {
      if (mat.quantity <= 0) continue;
      const movement = await this.registerMovement(supabase, tenantId, {
        itemId: mat.itemId,
        movementType: 'out_work_order',
        quantity: mat.quantity,
        fromLocation: mat.location || 'vehicle',
        toLocation: 'client_site',
        workOrderId,
        technicianId,
        performedBy,
        reason: mat.reason || `Consumo de material na Ordem de Serviço ${workOrderId}`,
      });
      movements.push(movement);
    }

    return movements;
  }
}
