import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';

export const dynamic = 'force-dynamic';

const MAX_LOGO_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Apenas administradores podem alterar o logo.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'Selecione uma imagem de logo (PNG, JPG, WebP ou SVG).' }, { status: 400 });
    }
    if (file.size > MAX_LOGO_BYTES) {
      return NextResponse.json({ error: 'O arquivo de logo deve ter no máximo 5 MB.' }, { status: 400 });
    }
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Envie apenas arquivos de imagem.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const ext = (file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '');
    const safeExt = ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext) ? ext : 'png';
    const path = `tenant-logos/${ctx.tenantId}/logo-${Date.now()}.${safeExt}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: upErr } = await admin.storage
      .from('work-order-media')
      .upload(path, buffer, {
        contentType: file.type,
        upsert: true,
      });

    if (upErr) {
      return NextResponse.json({ error: `Erro no upload: ${upErr.message}` }, { status: 500 });
    }

    const { data: urlData } = admin.storage.from('work-order-media').getPublicUrl(path);
    const logoUrl = urlData.publicUrl;

    await admin
      .from('tenants')
      .update({ logo_url: logoUrl, updated_at: new Date().toISOString() })
      .eq('id', ctx.tenantId);

    return NextResponse.json({ success: true, logoUrl });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao enviar logo.' }, { status: 500 });
  }
}
