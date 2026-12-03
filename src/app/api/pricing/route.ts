import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getPricingTable, savePricingTable } from '@/lib/pricing-server';
import { mergePricing } from '@/lib/pricing';
import { isAdminOrCommercial } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  const pricing = await getPricingTable(ctx.supabase, ctx.tenantId);
  return NextResponse.json({ pricing });
}

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    if (!isAdminOrCommercial(ctx.role)) {
      return NextResponse.json({ error: 'Sem permissão para alterar preços.' }, { status: 403 });
    }

    const body = await request.json();
    const cleaned = mergePricing(body?.pricing || body);
    const saved = await savePricingTable(cleaned, ctx.supabase, ctx.tenantId);

    return NextResponse.json({ success: true, pricing: saved });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao salvar tabela de preços.' }, { status: 500 });
  }
}
