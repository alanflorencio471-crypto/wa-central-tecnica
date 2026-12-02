import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getAgendaConfig, saveAgendaConfig } from '@/lib/agenda-config-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Não autorizado.' }, { status: 401 });
    }
    let supabase: any = ctx.supabase;
    try {
      supabase = createAdminSupabase();
    } catch {}
    const config = await getAgendaConfig(supabase);
    return NextResponse.json({ config }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar disponibilidade.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx || (ctx.role !== 'admin' && ctx.role !== 'commercial')) {
      return NextResponse.json({ error: 'Apenas administradores ou comercial podem alterar a disponibilidade.' }, { status: 403 });
    }
    const body = await request.json();
    let supabase: any = ctx.supabase;
    try {
      supabase = createAdminSupabase();
    } catch {}
    const config = await saveAgendaConfig(supabase, body?.config || body);
    return NextResponse.json({ success: true, config }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao salvar disponibilidade.' }, { status: 500 });
  }
}
