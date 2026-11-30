import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { workOrderId, status } = await request.json();

    if (!workOrderId || !status) {
      return NextResponse.json({ error: 'workOrderId e status são obrigatórios.' }, { status: 400 });
    }

    const supabase = createAdminSupabase();

    const updatePayload: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === 'em_andamento') {
      updatePayload.started_at = new Date().toISOString();
    } else if (status === 'concluida') {
      updatePayload.finished_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('work_orders')
      .update(updatePayload)
      .eq('id', workOrderId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, workOrder: data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar status da OS.' }, { status: 500 });
  }
}
