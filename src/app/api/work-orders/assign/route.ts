import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';

/** Define (ou remove) o técnico responsável por uma OS. Uso interno do ERP. */
export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    if (ctx.role === 'technician' || ctx.role === 'client') {
      return NextResponse.json({ error: 'Sem permissão para atribuir técnicos.' }, { status: 403 });
    }

    const { workOrderId, technicianId, technicianName } = await request.json();
    if (!workOrderId) return NextResponse.json({ error: 'workOrderId é obrigatório.' }, { status: 400 });

    const supabase = createAdminSupabase();
    let { data, error } = await supabase
      .from('work_orders')
      .update({
        technician_id: technicianId || null,
        technician_name: technicianName || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', workOrderId)
      .eq('tenant_id', ctx.tenantId)
      .select()
      .single();

    if (error && /technician_name/i.test(error.message || '')) {
      const retry = await supabase
        .from('work_orders')
        .update({
          technician_id: technicianId || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', workOrderId)
        .eq('tenant_id', ctx.tenantId)
        .select()
        .single();
      data = retry.data;
      error = retry.error;
    }
    if (error) throw error;

    return NextResponse.json({ success: true, workOrder: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atribuir técnico.' }, { status: 500 });
  }
}
