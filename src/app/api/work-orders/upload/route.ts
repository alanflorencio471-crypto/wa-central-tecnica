import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const workOrderId = formData.get('workOrderId') as string | null;
    const eventType = (formData.get('eventType') as string) || 'foto_antes';
    const title = (formData.get('title') as string) || 'Registro Técnico';
    const description = (formData.get('description') as string) || '';
    const additionalAmount = Number(formData.get('additionalAmount')) || 0;

    if (!workOrderId) {
      return NextResponse.json({ error: 'workOrderId é obrigatório.' }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    let publicUrl: string | null = null;

    if (file && file.size > 0) {
      const ext = file.name.split('.').pop() || 'jpg';
      const cleanFileName = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const storagePath = `wo-${workOrderId}/${cleanFileName}`;

      const buffer = Buffer.from(await file.arrayBuffer());

      const { data: uploadData, error: uploadErr } = await supabase.storage
        .from('work-order-media')
        .upload(storagePath, buffer, {
          contentType: file.type || 'image/jpeg',
          upsert: true,
        });

      if (uploadErr) {
        return NextResponse.json({ error: `Erro no upload: ${uploadErr.message}` }, { status: 500 });
      }

      const { data: urlData } = supabase.storage
        .from('work-order-media')
        .getPublicUrl(storagePath);

      publicUrl = urlData.publicUrl;
    }

    // Insere o evento na OS
    const mediaUrls = publicUrl ? [publicUrl] : [];
    const eventStatus = eventType === 'imprevisto_adicional' ? 'pendente' : 'aprovado';

    const { data: newEvent, error: eventErr } = await supabase
      .from('work_order_events')
      .insert({
        work_order_id: workOrderId,
        event_type: eventType,
        title,
        description,
        media_urls: mediaUrls,
        additional_amount: additionalAmount,
        status: eventStatus,
      })
      .select()
      .single();

    if (eventErr) {
      return NextResponse.json({ error: `Erro ao salvar evento: ${eventErr.message}` }, { status: 500 });
    }

    // Se for imprevisto, atualiza o status da OS para aguardando aprovação
    if (eventType === 'imprevisto_adicional') {
      await supabase
        .from('work_orders')
        .update({ status: 'aguardando_aprovacao', updated_at: new Date().toISOString() })
        .eq('id', workOrderId);
    }

    return NextResponse.json({
      success: true,
      event: newEvent,
      publicUrl,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro inesperado no upload.' }, { status: 500 });
  }
}
