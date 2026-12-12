import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { InventoryService } from '@/modules/inventory/inventory-service';
import { isAdminOrCommercial } from '@/lib/security';

const ALLOWED_WO_STATUSES = [
  'pendente',
  'em_deslocamento',
  'em_andamento',
  'aguardando_aprovacao',
  'concluida',
  'cancelada',
];

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();

    const {
      workOrderId,
      workOrderToken,
      status,
      signature,
      signedBy,
      checklist,
      technicianNotes,
      materialsUsed = [],
    } = await request.json();

    if (!authCtx && !workOrderToken) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    if (!workOrderId || !status) {
      return NextResponse.json({ error: 'workOrderId e status são obrigatórios.' }, { status: 400 });
    }
    if (!ALLOWED_WO_STATUSES.includes(status)) {
      return NextResponse.json({ error: 'Status de OS inválido.' }, { status: 400 });
    }

    const supabase = createAdminSupabase();

    // Verifica existência e permissão do técnico sobre a OS (via sessão OU token direto da OS)
    const { data: existingWo, error: woFetchErr } = await supabase
      .from('work_orders')
      .select('id, technician_id, share_token, tenant_id')
      .eq('id', workOrderId)
      .single();

    if (woFetchErr || !existingWo) {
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
        return NextResponse.json({ error: 'Sem permissão para alterar OS atribuída a outro técnico.' }, { status: 403 });
      }
    }

    const updatePayload: any = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (technicianNotes !== undefined) {
      updatePayload.technician_notes = technicianNotes;
    }

    let signaturePublicUrl = '';
    if (signature && typeof signature === 'string' && signature.startsWith('data:image/')) {
      try {
        const base64Data = signature.replace(/^data:image\/\w+;base64,/, '');
        const buffer = Buffer.from(base64Data, 'base64');
        const filename = `signatures/${workOrderId}-${Date.now()}.png`;

        const { error: uploadErr } = await supabase.storage
          .from('work-order-media')
          .upload(filename, buffer, {
            contentType: 'image/png',
            upsert: true,
          });

        if (!uploadErr) {
          const { data: publicUrlData } = supabase.storage
            .from('work-order-media')
            .getPublicUrl(filename);
          signaturePublicUrl = publicUrlData.publicUrl;
        }
      } catch (uploadExc) {
        console.error('Erro ao salvar imagem da assinatura:', uploadExc);
      }
    }

    if (signaturePublicUrl) {
      updatePayload.signature_url = signaturePublicUrl;
    }

    if (status === 'em_andamento') {
      updatePayload.started_at = new Date().toISOString();
    } else if (status === 'concluida') {
      updatePayload.completed_at = new Date().toISOString();
    }

    let { data, error } = await supabase
      .from('work_orders')
      .update(updatePayload)
      .eq('id', workOrderId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Se concluiu com assinatura, cria o evento de checkout na linha do tempo e dá baixa em estoque
    if (status === 'concluida') {
      const mediaList = signaturePublicUrl ? [signaturePublicUrl] : [];
      const { error: evErr } = await supabase.from('work_order_events').insert({
        tenant_id: data.tenant_id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
        work_order_id: workOrderId,
        event_type: 'checkout',
        title: 'Atendimento Concluído com Sucesso',
        description: signedBy
          ? `Serviço finalizado e inspecionado. Termo assinado por: ${signedBy}.`
          : 'Serviço finalizado e inspecionado pelo técnico.',
        media_urls: mediaList,
        status: 'aprovado',
      });
      if (evErr && /media_urls|status/i.test(evErr.message || '')) {
        await supabase.from('work_order_events').insert({
          tenant_id: data.tenant_id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
          work_order_id: workOrderId,
          event_type: 'checkout',
          title: 'Atendimento Concluído com Sucesso',
          description: signedBy
            ? `Serviço finalizado e inspecionado. Termo assinado por: ${signedBy}.`
            : 'Serviço finalizado e inspecionado pelo técnico.',
          photo_url: signaturePublicUrl || null,
        });
      }

      // Baixa automática de materiais utilizados (tubulação, gás, suporte, etc.)
      if (Array.isArray(materialsUsed) && materialsUsed.length > 0) {
        try {
          await InventoryService.deductMaterialsForWorkOrder(
            supabase,
            data.tenant_id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c',
            workOrderId,
            materialsUsed,
            signedBy || data.technician_name || 'Técnico de Campo',
            data.technician_id
          );
        } catch (stockErr: any) {
          console.error('Alerta ao dar baixa de estoque na OS:', stockErr.message);
        }
      }
    }

    return NextResponse.json({ success: true, workOrder: data, signatureUrl: signaturePublicUrl });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao atualizar status da OS.' }, { status: 500 });
  }
}

