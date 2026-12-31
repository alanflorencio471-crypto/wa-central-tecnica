import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const token = String(formData.get('token') || '').trim();
    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Token inválido.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: contract, error: cErr } = await admin
      .from('service_contracts')
      .select('id, tenant_id, contract_number, notes, end_client_name')
      .eq('share_token', token)
      .maybeSingle();

    if (cErr || !contract) {
      return NextResponse.json({ error: 'Rascunho de contrato não encontrado.' }, { status: 404 });
    }

    const rawData = String(formData.get('data') || '{}');
    let intake: Record<string, any> = {};
    try {
      intake = JSON.parse(rawData);
    } catch {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const rawFiles = [...formData.getAll('files'), ...formData.getAll('file')].filter(
      (f): f is File => Boolean(f && typeof f !== 'string' && f.size > 0)
    );
    const attachments: Array<{ url: string; name: string }> = [];

    for (const file of rawFiles.slice(0, 10)) {
      if (file.size > 4 * 1024 * 1024) {
        return NextResponse.json(
          { error: `O arquivo "${file.name}" excede o limite de 4 MB.` },
          { status: 400 }
        );
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `pmoc-intake/${contract.id}/${Date.now()}-${attachments.length}-${safeName}`;
      const buf = Buffer.from(await file.arrayBuffer());
      const { error: upErr } = await admin.storage
        .from('work-order-media')
        .upload(path, buf, {
          contentType: file.type || 'application/octet-stream',
          upsert: true,
        });
      if (!upErr) {
        const { data: pub } = admin.storage.from('work-order-media').getPublicUrl(path);
        attachments.push({ url: pub.publicUrl, name: file.name });
      }
    }

    const uploadedFileUrl = attachments[0]?.url || null;
    const uploadedFileName = attachments[0]?.name || null;

    const prevNotes = (() => {
      try {
        return JSON.parse(contract.notes || '{}');
      } catch {
        return { legacy: contract.notes || '' };
      }
    })();

    const prevAttachments = Array.isArray(prevNotes?.pmoc_intake?.attachments)
      ? prevNotes.pmoc_intake.attachments
      : [];
    const mergedAttachments = [...prevAttachments, ...attachments];

    const nextNotes = {
      ...prevNotes,
      pmoc_intake: {
        submittedAt: new Date().toISOString(),
        ...intake,
        ...(mergedAttachments.length > 0
          ? {
              attachments: mergedAttachments,
              attachmentUrl: mergedAttachments[0].url,
              attachmentName: mergedAttachments[0].name,
            }
          : {}),
      },
    };

    const updatePayload: Record<string, any> = {
      notes: JSON.stringify(nextNotes),
      updated_at: new Date().toISOString(),
    };
    if (intake.contactName) updatePayload.partner_contact = String(intake.contactName).trim();
    if (intake.contactPhone) updatePayload.partner_phone = String(intake.contactPhone).trim();
    if (intake.contactEmail) updatePayload.partner_email = String(intake.contactEmail).trim();

    const { error: updErr } = await admin
      .from('service_contracts')
      .update(updatePayload)
      .eq('id', contract.id);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      contractNumber: contract.contract_number,
      attachmentUrl: uploadedFileUrl,
      attachmentName: uploadedFileName,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao enviar levantamento.' }, { status: 500 });
  }
}
