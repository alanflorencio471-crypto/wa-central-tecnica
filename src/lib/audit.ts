import { createAdminSupabase } from '@/lib/supabase/server';

export async function logAuditEvent(params: {
  tenantId?: string | null;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    const admin = createAdminSupabase();
    const payload: Record<string, unknown> = {
      actor_id: params.actorId ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? null,
      details: params.details ?? {},
    };
    if (params.tenantId) {
      payload.tenant_id = params.tenantId;
    }
    await admin.from('audit_logs').insert(payload);
  } catch (err) {
    console.error('[AuditLog] Falha silenciosa ao gravar log:', err);
  }
}
