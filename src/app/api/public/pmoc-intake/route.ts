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

    let uploadedFileUrl: string | null = null;
    let uploadedFileName: string | null = null;
    const file = formData.get('file');
    if (file && typeof file !== 'string' && file.size > 0) {
      if (file.size > 15 * 1024 * 1024) {
        return NextResponse.json({ error: 'Arquivo excede o limite de 15 MB.' }, { status: 400 });
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `pmoc-intake/${contract.id}/${Date.now()}-${safeName}`;
      const buf = Buffer.from(await file.arrayBuffer());
      const { error: upErr } = await admin.storage
        .from('work-order-media')
        .upload(path, buf, {
          contentType: file.type || 'application/octet-stream',
          upsert: true,
        });
      if (!upErr) {
        const { data: pub } = admin.storage.from('work-order-media').getPublicUrl(path);
        uploadedFileUrl = pub.publicUrl;
        uploadedFileName = file.name;
      }
    }

    const prevNotes = (() => {
      try {
        return JSON.parse(contract.notes || '{}');
      } catch {
        return { legacy: contract.notes || '' };
      }
    })();

    const nextNotes = {
      ...prevNotes,
      pmoc_intake: {
        submittedAt: new Date().toISOString(),
        ...intake,
        ...(uploadedFileUrl ? { attachmentUrl: uploadedFileUrl, attachmentName: uploadedFileName } : {}),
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
