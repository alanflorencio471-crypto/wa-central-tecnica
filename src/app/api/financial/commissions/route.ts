import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) return NextResponse.json({ error: 'Acesso restrito.' }, { status: 403 });

  const month = request.nextUrl.searchParams.get('month') || new Date().toISOString().slice(0, 7);
  const startDate = `${month}-01`;
  const [y, m] = month.split('-').map(Number);
  const endDate =
    y && m
      ? new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
      : `${month}-31`;

  const admin = createAdminSupabase();

  const [{ data: workOrders }, { data: records }] = await Promise.all([
    admin
      .from('work_orders')
      .select('id, technician_name, total_service, total_additionals, completed_at, scheduled_for, created_at')
      .eq('tenant_id', ctx.tenantId)
      .eq('status', 'concluida')
      .limit(500),
    admin
      .from('customer_records')
      .select('id, created_by_name, record_date, record_type')
      .eq('tenant_id', ctx.tenantId)
      .gte('record_date', startDate)
      .lte('record_date', endDate)
      .limit(500),
  ]);

  const byProfessional = new Map<
    string,
    {
      professional: string;
      workOrdersCount: number;
      workOrdersRevenue: number;
      sessionsCount: number;
    }
  >();

  function getOrCreate(name: string) {
    const key = name.trim() || 'Sem profissional atribuído';
    if (!byProfessional.has(key)) {
      byProfessional.set(key, {
        professional: key,
        workOrdersCount: 0,
        workOrdersRevenue: 0,
        sessionsCount: 0,
      });
    }
    return byProfessional.get(key)!;
  }

  for (const wo of workOrders || []) {
    const refDate = String(wo.completed_at || wo.scheduled_for || wo.created_at || '').slice(0, 7);
    if (refDate !== month) continue;
    const item = getOrCreate(wo.technician_name || 'Sem profissional atribuído');
    item.workOrdersCount += 1;
    item.workOrdersRevenue += (Number(wo.total_service) || 0) + (Number(wo.total_additionals) || 0);
  }

  for (const rec of records || []) {
    const item = getOrCreate(rec.created_by_name || 'Equipe');
    item.sessionsCount += 1;
  }

  const professionals = Array.from(byProfessional.values()).sort(
    (a, b) => b.workOrdersRevenue + b.sessionsCount * 100 - (a.workOrdersRevenue + a.sessionsCount * 100)
  );

  return NextResponse.json({
    month,
    professionals,
  });
}
