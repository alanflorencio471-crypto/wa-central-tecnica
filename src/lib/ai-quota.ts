// =============================================================================
// CONTROLE DE COTA E CONSUMO DE IA (GEMINI) POR TENANT
// =============================================================================

import { createAdminSupabase } from '@/lib/supabase/server';

export interface AiQuotaStatus {
  allowed: boolean;
  usedThisMonth: number;
  monthlyLimit: number | null; // null = ilimitado ou tabelas SaaS ainda não migradas
}

/**
 * Verifica se o tenant ainda possui cota mensal de chamadas de IA no plano contratado.
 * Fail-open controlado enquanto as tabelas `tenants`/`plans`/`ai_usage_logs` não são migradas.
 */
export async function checkTenantAiQuota(tenantId: string): Promise<AiQuotaStatus> {
  try {
    const admin = createAdminSupabase();

    const { data: tenantRow, error: tErr } = await admin
      .from('tenants')
      .select('plan_id, plans(max_monthly_ai_calls)')
      .eq('id', tenantId)
      .maybeSingle();

    if (tErr || !tenantRow) {
      return { allowed: true, usedThisMonth: 0, monthlyLimit: null };
    }

    const plan = Array.isArray((tenantRow as any).plans)
      ? (tenantRow as any).plans[0]
      : (tenantRow as any).plans;

    const monthlyLimit: number | null =
      typeof plan?.max_monthly_ai_calls === 'number' ? plan.max_monthly_ai_calls : null;

    if (monthlyLimit === null) {
      return { allowed: true, usedThisMonth: 0, monthlyLimit: null };
    }

    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

    const { count, error: cErr } = await admin
      .from('ai_usage_logs')
      .select('id', { count: 'exact', head: true })
      .eq('tenant_id', tenantId)
      .gte('created_at', startOfMonth);

    if (cErr) {
      return { allowed: true, usedThisMonth: 0, monthlyLimit };
    }

    const usedThisMonth = count || 0;
    return {
      allowed: usedThisMonth < monthlyLimit,
      usedThisMonth,
      monthlyLimit,
    };
  } catch {
    return { allowed: true, usedThisMonth: 0, monthlyLimit: null };
  }
}

/**
 * Registra o consumo de uma chamada de IA para auditoria de margem e controle de cota.
 */
export async function recordTenantAiUsage(params: {
  tenantId: string;
  userId?: string | null;
  feature: 'chat' | 'scanner' | 'document_process' | 'lead_interpreter';
  model?: string;
  tokensIn?: number;
  tokensOut?: number;
  estimatedCostUsd?: number;
}) {
  try {
    const admin = createAdminSupabase();
    await admin.from('ai_usage_logs').insert({
      tenant_id: params.tenantId,
      user_id: params.userId ?? null,
      feature: params.feature,
      model: params.model ?? 'gemini',
      tokens_in: params.tokensIn ?? 0,
      tokens_out: params.tokensOut ?? 0,
      estimated_cost_usd: params.estimatedCostUsd ?? 0,
    });
  } catch {
    // Falha silenciosa enquanto ai_usage_logs não existe no banco ao vivo
  }
}
