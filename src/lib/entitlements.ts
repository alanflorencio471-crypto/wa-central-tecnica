// =============================================================================
// MOTOR DE ENTITLEMENTS & LIMITES POR PLANO SAAS (FASE 7)
// =============================================================================

import { createAdminSupabase } from '@/lib/supabase/server';

export type PlanFeatureKey =
  | 'white_label'
  | 'pmoc'
  | 'inventory'
  | 'custom_domain'
  | 'ai_assistant'
  | 'scanner'
  | 'api_access';

export interface TenantEntitlements {
  tenantId: string;
  tenantStatus: string;
  planSlug: string;
  planName: string;
  maxUsers: number;
  activeUsers: number;
  maxMonthlyOrders: number | null;
  ordersThisMonth: number;
  maxMonthlyAiCalls: number;
  aiCallsThisMonth: number;
  maxStorageMb: number;
  features: Record<string, boolean>;
  migrated: boolean;
}

const DEFAULT_ENTITLEMENTS: Omit<TenantEntitlements, 'tenantId'> = {
  tenantStatus: 'active',
  planSlug: 'enterprise',
  planName: 'Enterprise',
  maxUsers: 999,
  activeUsers: 0,
  maxMonthlyOrders: null,
  ordersThisMonth: 0,
  maxMonthlyAiCalls: 2000,
  aiCallsThisMonth: 0,
  maxStorageMb: 102400,
  features: {
    white_label: true,
    pmoc: true,
    inventory: true,
    custom_domain: true,
    ai_assistant: true,
    scanner: true,
    api_access: true,
  },
  migrated: false,
};

export async function getTenantEntitlements(tenantId: string): Promise<TenantEntitlements> {
  try {
    const admin = createAdminSupabase();
    const { data: tenantRow, error: tErr } = await admin
      .from('tenants')
      .select('id, status, plan_id, custom_max_users, custom_price_monthly_cents, plans(slug, name, max_users, max_monthly_orders, max_monthly_ai_calls, max_storage_mb, features)')
      .eq('id', tenantId)
      .maybeSingle();

    if (tErr || !tenantRow) {
      // Fallback caso colunas custom_* ainda não tenham sido migradas
      const { data: fallbackRow } = await admin
        .from('tenants')
        .select('id, status, plan_id, plans(slug, name, max_users, max_monthly_orders, max_monthly_ai_calls, max_storage_mb, features)')
        .eq('id', tenantId)
        .maybeSingle();
      if (!fallbackRow) return { tenantId, ...DEFAULT_ENTITLEMENTS };
      const fPlan = Array.isArray((fallbackRow as any).plans) ? (fallbackRow as any).plans[0] : (fallbackRow as any).plans;
      return {
        ...DEFAULT_ENTITLEMENTS,
        tenantId,
        tenantStatus: fallbackRow.status || 'active',
        planSlug: fPlan?.slug || 'starter',
        planName: fPlan?.name || 'Starter',
        maxUsers: typeof fPlan?.max_users === 'number' ? fPlan.max_users : 2,
        migrated: true,
      };
    }

    const plan = Array.isArray((tenantRow as any).plans)
      ? (tenantRow as any).plans[0]
      : (tenantRow as any).plans;

    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

    const [usersRes, ordersRes, aiRes] = await Promise.all([
      admin
        .from('tenant_memberships')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .eq('status', 'active'),
      admin
        .from('work_orders')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .gte('created_at', startOfMonth),
      admin
        .from('ai_usage_logs')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenantId)
        .gte('created_at', startOfMonth),
    ]);

    const customMaxUsers = (tenantRow as any).custom_max_users;
    return {
      tenantId,
      tenantStatus: tenantRow.status || 'active',
      planSlug: plan?.slug || 'starter',
      planName: plan?.name || 'Starter',
      maxUsers:
        typeof customMaxUsers === 'number'
          ? customMaxUsers
          : typeof plan?.max_users === 'number'
          ? plan.max_users
          : 2,
      activeUsers: usersRes.count || 0,
      maxMonthlyOrders: typeof plan?.max_monthly_orders === 'number' ? plan.max_monthly_orders : null,
      ordersThisMonth: ordersRes.count || 0,
      maxMonthlyAiCalls: typeof plan?.max_monthly_ai_calls === 'number' ? plan.max_monthly_ai_calls : 50,
      aiCallsThisMonth: aiRes.count || 0,
      maxStorageMb: typeof plan?.max_storage_mb === 'number' ? plan.max_storage_mb : 2048,
      features: (plan?.features as Record<string, boolean>) || DEFAULT_ENTITLEMENTS.features,
      migrated: true,
    };
  } catch {
    return { tenantId, ...DEFAULT_ENTITLEMENTS };
  }
}

export async function canAddUserToTenant(tenantId: string): Promise<{ allowed: boolean; reason?: string }> {
  const ent = await getTenantEntitlements(tenantId);
  if (!ent.migrated) return { allowed: true };
  if (ent.activeUsers >= ent.maxUsers) {
    return {
      allowed: false,
      reason: `Limite de usuários do plano ${ent.planName} atingido (${ent.activeUsers}/${ent.maxUsers}). Faça upgrade para adicionar mais membros.`,
    };
  }
  return { allowed: true };
}

export async function canUseFeature(
  tenantId: string,
  feature: PlanFeatureKey
): Promise<{ allowed: boolean; reason?: string }> {
  const ent = await getTenantEntitlements(tenantId);
  if (!ent.migrated) return { allowed: true };
  if (!ent.features[feature]) {
    return {
      allowed: false,
      reason: `O recurso "${feature}" não está incluído no plano ${ent.planName}.`,
    };
  }
  return { allowed: true };
}
