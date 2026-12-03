import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

const ACTIVE_TENANT_COOKIE = 'wa_active_tenant_id';

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { tenantId } = await request.json();
    if (!tenantId || typeof tenantId !== 'string') {
      return NextResponse.json({ error: 'tenantId é obrigatório.' }, { status: 400 });
    }

    const hasMembership =
      authCtx.isPlatformAdmin ||
      authCtx.memberships.some((m) => m.tenantId === tenantId);

    if (!hasMembership) {
      return NextResponse.json({ error: 'Você não possui acesso ativo a esta empresa.' }, { status: 403 });
    }

    const response = NextResponse.json({ success: true, tenantId });
    response.cookies.set(ACTIVE_TENANT_COOKIE, tenantId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao alternar empresa.' }, { status: 500 });
  }
}
