import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';

export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_PREFIXES = ['image/', 'application/pdf'];

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const workOrderId = formData.get('workOrderId') as string | null;
    const workOrderToken = formData.get('workOrderToken') as string | null;
    const eventType = (formData.get('eventType') as string) || 'foto_antes';
    const title = (formData.get('title') as string) || 'Registro Técnico';
    const description = (formData.get('description') as string) || '';
    const additionalAmount = Number(formData.get('additionalAmount')) || 0;

    if (!authCtx && !workOrderToken) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    if (!workOrderId) {
      return NextResponse.json({ error: 'workOrderId é obrigatório.' }, { status: 400 });
    }

    const supabase = createAdminSupabase();

    // Verifica existência e permissão sobre a OS (via sessão OU token direto da OS)
    const { data: existingWo, error: woErr } = await supabase
      .from('work_orders')
      .select('id, technician_id, tenant_id, share_token')
      .eq('id', workOrderId)
      .single();

    if (woErr || !existingWo) {
      return NextResponse.json({ error: 'Ordem de Serviço não encontrada.' }, { status: 404 });
    }

    const validTokenAccess =
      typeof workOrderToken === 'string' &&
      workOrderToken.length >= 16 &&
      existingWo.share_token === workOrderToken;

    if (!validTokenAccess) {
      if (!authCtx) {
        return NextResponse.json({ error: 'Link de acesso técnico inválido.' }, { status: 403 });
      }
      if (
        !isAdminOrCommercial(authCtx.role) &&
        existingWo.technician_id &&
        existingWo.technician_id !== authCtx.user.id
      ) {
        return NextResponse.json({ error: 'Sem permissão para registrar mídia nesta OS.' }, { status: 403 });
      }
    }

    let publicUrl: string | null = null;

    if (file && file.size > 0) {
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json({ error: 'Arquivo excede o limite de 15 MB.' }, { status: 400 });
      }
      const mime = file.type || 'image/jpeg';
      if (!ALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix))) {
        return NextResponse.json({ error: 'Tipo de arquivo não permitido. Envie apenas imagens ou PDF.' }, { status: 400 });
      }

      const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const ext = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'pdf'].includes(rawExt) ? rawExt : 'jpg';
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
        tenant_id: existingWo.tenant_id || authCtx?.tenantId || '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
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
