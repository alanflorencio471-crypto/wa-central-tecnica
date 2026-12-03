// =============================================================================
// DOMÍNIO: SERVIÇO DE INVENTÁRIO DE EQUIPAMENTOS (MÁQUINAS DO CLIENTE)
// =============================================================================

import { SupabaseClient } from '@supabase/supabase-js';
import { sanitizePostgrestValue } from '@/lib/security';

export interface RegisterEquipmentInput {
  customerId: string;
  brand: string;
  model?: string;
  serialNumber?: string;
  capacityBtu?: string;
  refrigerantGas?: string;
  installationDate?: string;
  warrantyUntil?: string;
  environmentLocation?: string;
  photos?: string[];
}

export class EquipmentService {
  /**
   * Lista todos os aparelhos vinculados a um cliente
   */
  static async listByCustomer(
    supabase: SupabaseClient,
    tenantId: string,
    customerId: string
  ) {
    const { data, error } = await supabase
      .from('customer_equipments')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Busca um aparelho pelo QR Code ou número de série (útil para o técnico em campo)
   */
  static async getByQrCodeOrSerial(
    supabase: SupabaseClient,
    identifier: string,
    tenantId?: string
  ) {
    const safeIdentifier = sanitizePostgrestValue(identifier);
    if (!safeIdentifier) return null;

    let query = supabase
      .from('customer_equipments')
      .select('*, customers(name, phone, address, city)')
      .or(`qr_code.eq.${safeIdentifier},serial_number.eq.${safeIdentifier}`);

    if (tenantId) {
      query = query.eq('tenant_id', tenantId);
    }

    const { data, error } = await query.maybeSingle();

    if (error) throw error;
    return data;
  }

  /**
   * Cadastra uma máquina no inventário do cliente
   */
  static async registerEquipment(
    supabase: SupabaseClient,
    tenantId: string,
    input: RegisterEquipmentInput
  ) {
    const {
      customerId,
      brand,
      model,
      serialNumber,
      capacityBtu,
      refrigerantGas,
      installationDate,
      warrantyUntil,
      environmentLocation,
      photos = [],
    } = input;

    const { data, error } = await supabase
      .from('customer_equipments')
      .insert({
        tenant_id: tenantId,
        customer_id: customerId,
        brand,
        model: model || null,
        serial_number: serialNumber || null,
        capacity_btu: capacityBtu || null,
        refrigerant_gas: refrigerantGas || null,
        installation_date: installationDate || null,
        warranty_until: warrantyUntil || null,
        environment_location: environmentLocation || null,
        photos,
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  /**
   * Atualiza a data da última manutenção realizada no aparelho
   */
  static async updateLastMaintenance(
    supabase: SupabaseClient,
    tenantId: string,
    equipmentId: string,
    maintenanceDate = new Date().toISOString()
  ) {
    const { data, error } = await supabase
      .from('customer_equipments')
      .update({
        last_maintenance_at: maintenanceDate,
        updated_at: new Date().toISOString(),
      })
      .eq('id', equipmentId)
      .eq('tenant_id', tenantId)
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}
