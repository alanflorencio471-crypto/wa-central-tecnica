import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { EquipmentService } from '@/modules/crm/equipment-service';

export async function GET(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');
    const identifier = searchParams.get('identifier'); // QR Code ou Serial Number

    const supabase = createAdminSupabase();
    const tenantId = authCtx.tenantId;

    if (identifier) {
      const equipment = await EquipmentService.getByQrCodeOrSerial(supabase, identifier, tenantId);
      if (!equipment) {
        return NextResponse.json({ error: 'Aparelho não encontrado.' }, { status: 404 });
      }
      return NextResponse.json({ success: true, equipment });
    }

    if (customerId) {
      const list = await EquipmentService.listByCustomer(supabase, tenantId, customerId);
      return NextResponse.json({ success: true, equipments: list });
    }

    return NextResponse.json({ error: 'Informe customerId ou identifier.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao consultar equipamentos.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    const tenantId = authCtx.tenantId;
    const body = await request.json();
    const action = body.action || 'register';
    const supabase = createAdminSupabase();

    if (action === 'register') {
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
        photos,
      } = body;

      if (!customerId || !brand) {
        return NextResponse.json({ error: 'customerId e brand são obrigatórios.' }, { status: 400 });
      }

      const equipment = await EquipmentService.registerEquipment(supabase, tenantId, {
        customerId,
        brand,
        model,
        serialNumber,
        capacityBtu,
        refrigerantGas,
        installationDate,
        warrantyUntil,
        environmentLocation,
        photos,
      });

      return NextResponse.json({ success: true, equipment });
    }

    if (action === 'maintenance') {
      const { equipmentId, maintenanceDate } = body;
      if (!equipmentId) {
        return NextResponse.json({ error: 'equipmentId é obrigatório.' }, { status: 400 });
      }

      const updated = await EquipmentService.updateLastMaintenance(
        supabase,
        tenantId,
        equipmentId,
        maintenanceDate
      );

      return NextResponse.json({ success: true, equipment: updated });
    }

    return NextResponse.json({ error: 'Ação não reconhecida.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao registrar equipamento.' }, { status: 500 });
  }
}
