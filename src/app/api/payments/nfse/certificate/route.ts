import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import { NuvemFiscalConfig, uploadNuvemFiscalCertificate } from '@/lib/nuvem-fiscal-client';
import { uploadNotaasCertificate } from '@/lib/notaas-client';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Apenas administradores podem enviar o Certificado A1.' }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const password = String(formData.get('password') || '').trim();

    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'Selecione o arquivo do Certificado Digital A1 (.pfx ou .p12).' }, { status: 400 });
    }
    if (!password) {
      return NextResponse.json({ error: 'Informe a senha do Certificado Digital A1.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: config }, { data: org }] = await Promise.all([
      admin.from('tenant_payment_configs').select('*').eq('tenant_id', ctx.tenantId).maybeSingle(),
      admin.from('organization_settings').select('cnpj').eq('tenant_id', ctx.tenantId).maybeSingle(),
    ]);

    const pfxBase64 = Buffer.from(await file.arrayBuffer()).toString('base64');
    let result: { validUntil: string | null };

    if (process.env.NOTAAS_API_KEY && (config?.nfse_provider === 'notaas' || !config?.nuvem_fiscal_client_id)) {
      result = await uploadNotaasCertificate({
        cnpj: org?.cnpj || '',
        pfxBase64,
        password,
      });
    } else if (config?.nuvem_fiscal_client_id && config?.nuvem_fiscal_client_secret) {
      result = await uploadNuvemFiscalCertificate(config as NuvemFiscalConfig, {
        cnpj: org?.cnpj || '',
        pfxBase64,
        password,
      });
    } else {
      return NextResponse.json(
        { error: 'Chave da API Notaas (NOTAAS_API_KEY) não configurada na plataforma.' },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    await admin
      .from('tenant_payment_configs')
      .update({
        nfse_cert_uploaded_at: nowIso,
        nfse_cert_valid_until: result.validUntil,
        updated_at: nowIso,
      })
      .eq('tenant_id', ctx.tenantId);

    return NextResponse.json({
      success: true,
      uploadedAt: nowIso,
      validUntil: result.validUntil,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao enviar Certificado A1.' }, { status: 500 });
  }
}
