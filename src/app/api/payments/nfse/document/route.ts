import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import { NuvemFiscalConfig, downloadNuvemFiscalDocument } from '@/lib/nuvem-fiscal-client';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const entryId = req.nextUrl.searchParams.get('entryId');
  const format = req.nextUrl.searchParams.get('format') === 'xml' ? 'xml' : 'pdf';
  if (!entryId) return NextResponse.json({ error: 'entryId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const [{ data: config }, { data: entry }] = await Promise.all([
    admin.from('tenant_payment_configs').select('*').eq('tenant_id', ctx.tenantId).maybeSingle(),
    admin
      .from('financial_entries')
      .select('id, nfse_id, nfse_number')
      .eq('id', entryId)
      .eq('tenant_id', ctx.tenantId)
      .single(),
  ]);

  if (!entry?.nfse_id || !config) {
    return NextResponse.json({ error: 'NFS-e não encontrada.' }, { status: 404 });
  }

  try {
    const { buffer, contentType } = await downloadNuvemFiscalDocument(
      config as NuvemFiscalConfig,
      entry.nfse_id,
      format
    );
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="NFSe-${entry.nfse_number || entry.nfse_id}.${format}"`,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao baixar documento.' }, { status: 500 });
  }
}
