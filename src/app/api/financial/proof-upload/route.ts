import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'Selecione a imagem ou PDF do comprovante.' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'O comprovante deve ter no máximo 8 MB.' }, { status: 400 });
    }
    const isImage = file.type.startsWith('image/');
    const isPdf = file.type === 'application/pdf';
    if (!isImage && !isPdf) {
      return NextResponse.json({ error: 'Envie imagem (JPG/PNG/WebP) ou PDF.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const ext = isPdf
      ? 'pdf'
      : (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeExt = ['pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(ext) ? ext : 'jpg';
    const path = `payment-proofs/${ctx.tenantId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${safeExt}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: upErr } = await admin.storage
      .from('work-order-media')
      .upload(path, buffer, { contentType: file.type, upsert: true });

    if (upErr) {
      return NextResponse.json({ error: `Erro no upload: ${upErr.message}` }, { status: 500 });
    }

    const { data: urlData } = admin.storage.from('work-order-media').getPublicUrl(path);
    return NextResponse.json({ success: true, proofUrl: urlData.publicUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao anexar comprovante.' }, { status: 500 });
  }
}
