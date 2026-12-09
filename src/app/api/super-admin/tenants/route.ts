import { NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { logAuditEvent } from '@/lib/audit';
import { DEFAULT_PRICING } from '@/lib/pricing';
import { DEFAULT_AGENDA_CONFIG } from '@/lib/agenda';
import { TENANT_SEGMENTS } from '@/lib/segments';

export const dynamic = 'force-dynamic';

function slugify(input: string): string {
  return String(input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function GET() {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (!authCtx.isPlatformAdmin) {
      return NextResponse.json({ error: 'Acesso restrito ao Super-Admin da plataforma.' }, { status: 403 });
    }

    const admin = createAdminSupabase();

    const [tenantsRes, plansRes, membershipsRes] = await Promise.all([
      admin
        .from('tenants')
        .select('*, plans(id, slug, name, max_users, max_monthly_ai_calls, price_monthly_cents), subscriptions(status, billing_cycle, current_period_end)')
        .order('created_at', { ascending: false }),
      admin.from('plans').select('*').order('price_monthly_cents', { ascending: true }),
      admin.from('tenant_memberships').select('tenant_id, status').eq('status', 'active'),
    ]);

    if (tenantsRes.error) {
      return NextResponse.json(
        {
          migrated: false,
          error: 'As tabelas SaaS da Fase 2 ainda não foram aplicadas no banco Supabase.',
          tenants: [],
          plans: [],
        },
        { status: 200 }
      );
    }

    const usersCountByTenant = new Map<string, number>();
    for (const m of membershipsRes.data || []) {
      usersCountByTenant.set(m.tenant_id, (usersCountByTenant.get(m.tenant_id) || 0) + 1);
    }

    const tenants = (tenantsRes.data || []).map((t: any) => ({
      ...t,
      active_users: usersCountByTenant.get(t.id) || 0,
    }));

    return NextResponse.json({
      migrated: true,
      tenants,
      plans: plansRes.data || [],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro ao carregar empresas.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (!authCtx.isPlatformAdmin) {
      return NextResponse.json({ error: 'Acesso restrito ao Super-Admin da plataforma.' }, { status: 403 });
    }

    const body = await request.json();
    const action = body.action as string;
    const admin = createAdminSupabase();

    // 1. Criar nova empresa (Onboarding SaaS em 1 clique)
    if (action === 'create_tenant') {
      const companyName = String(body.company_name || '').trim();
      const slug = slugify(body.slug || companyName);
      const planId = body.plan_id || null;
      const ownerEmail = String(body.owner_email || '').trim().toLowerCase();
      const ownerName = String(body.owner_name || '').trim();
      const ownerPassword = String(body.owner_password || '').trim();

      if (!companyName || !slug) {
        return NextResponse.json({ error: 'Informe o nome e slug da empresa.' }, { status: 400 });
      }

      let resolvedPlanId = planId;
      if (!resolvedPlanId) {
        const { data: starterPlan } = await admin
          .from('plans')
          .select('id')
          .eq('slug', 'starter')
          .maybeSingle();
        resolvedPlanId = starterPlan?.id || null;
      }

      const { data: newTenant, error: tErr } = await admin
        .from('tenants')
        .insert({
          slug,
          company_name: companyName,
          trade_name: body.trade_name || companyName,
          cnpj: body.cnpj || null,
          phone: body.phone || null,
          whatsapp: String(body.whatsapp || '').replace(/\D/g, '') || null,
          email: body.email || ownerEmail || null,
          city: body.city || null,
          state: body.state || 'SP',
          primary_color: body.primary_color || '#0B2545',
          accent_color: body.accent_color || '#0EA5E9',
          segment: body.segment || 'climatizacao',
          enabled_modules: Array.isArray(body.enabled_modules) ? body.enabled_modules : null,
          status: body.status || 'trialing',
          plan_id: resolvedPlanId,
        })
        .select('*')
        .single();

      if (tErr || !newTenant) {
        return NextResponse.json({ error: tErr?.message || 'Erro ao criar empresa.' }, { status: 500 });
      }

      // Cria assinatura, tabela de preços padrão e configuração de agenda padrão
      if (resolvedPlanId) {
        await admin.from('subscriptions').insert({
          tenant_id: newTenant.id,
          plan_id: resolvedPlanId,
          status: newTenant.status,
          billing_cycle: 'monthly',
          trial_ends_at: new Date(Date.now() + 14 * 86400000).toISOString(),
          external_provider: 'manual',
        });
      }

      await Promise.all([
        admin.from('tenant_pricing_configs').upsert({
          tenant_id: newTenant.id,
          config: DEFAULT_PRICING,
        }),
        admin.from('tenant_agenda_configs').upsert({
          tenant_id: newTenant.id,
          config: DEFAULT_AGENDA_CONFIG,
        }),
        // Vincula automaticamente o Super-Admin criador para conseguir alternar pelo menu lateral
        admin.from('tenant_memberships').upsert(
          {
            tenant_id: newTenant.id,
            user_id: authCtx.user.id,
            role: 'admin',
            status: 'active',
            invited_by: authCtx.user.id,
          },
          { onConflict: 'tenant_id,user_id' }
        ),
      ]);

      // Opcionalmente cria o proprietário (owner) inicial
      let ownerCreated = false;
      if (ownerEmail && ownerPassword.length >= 6) {
        const { data: authCreated, error: authErr } = await admin.auth.admin.createUser({
          email: ownerEmail,
          password: ownerPassword,
          email_confirm: true,
          user_metadata: { full_name: ownerName || companyName },
          app_metadata: { role: 'owner', active_tenant_id: newTenant.id },
        });

        if (!authErr && authCreated?.user) {
          await admin.from('profiles').upsert({
            id: authCreated.user.id,
            full_name: ownerName || companyName,
            email: ownerEmail,
            status: 'active',
          });
          await admin.from('tenant_memberships').insert({
            tenant_id: newTenant.id,
            user_id: authCreated.user.id,
            role: 'owner',
            status: 'active',
            invited_by: authCtx.user.id,
          });
          ownerCreated = true;
        }
      }

      await logAuditEvent({
        tenantId: newTenant.id,
        actorId: authCtx.user.id,
        action: 'super_admin.create_tenant',
        entityType: 'tenant',
        entityId: newTenant.id,
        details: { slug, companyName, ownerCreated },
      });

      return NextResponse.json({ success: true, tenant: newTenant, ownerCreated }, { status: 201 });
    }

    // 2. Ativar / Suspender / Bloquear empresa
    if (action === 'update_status') {
      const { tenantId, status } = body;
      const validStatuses = ['trialing', 'active', 'past_due', 'suspended', 'canceled'];
      if (!tenantId || !validStatuses.includes(status)) {
        return NextResponse.json({ error: 'tenantId ou status inválido.' }, { status: 400 });
      }

      const { data: updated, error: upErr } = await admin
        .from('tenants')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', tenantId)
        .select('*')
        .single();

      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }

      await admin
        .from('subscriptions')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('tenant_id', tenantId);

      await logAuditEvent({
        tenantId,
        actorId: authCtx.user.id,
        action: 'super_admin.update_tenant_status',
        entityType: 'tenant',
        entityId: tenantId,
        details: { status },
      });

      return NextResponse.json({ success: true, tenant: updated });
    }

    // 3. Upgrade / Downgrade de plano
    if (action === 'change_plan') {
      const { tenantId, planId } = body;
      if (!tenantId || !planId) {
        return NextResponse.json({ error: 'tenantId e planId são obrigatórios.' }, { status: 400 });
      }

      const { data: updated, error: upErr } = await admin
        .from('tenants')
        .update({ plan_id: planId, updated_at: new Date().toISOString() })
        .eq('id', tenantId)
        .select('*')
        .single();

      if (upErr) {
        return NextResponse.json({ error: upErr.message }, { status: 500 });
      }

      await admin
        .from('subscriptions')
        .update({ plan_id: planId, updated_at: new Date().toISOString() })
        .eq('tenant_id', tenantId);

      await logAuditEvent({
        tenantId,
        actorId: authCtx.user.id,
        action: 'super_admin.change_plan',
        entityType: 'tenant',
        entityId: tenantId,
        details: { planId },
      });

      return NextResponse.json({ success: true, tenant: updated });
    }

    // 4. Alterar segmento de atuação (Multi-Vertical ERP)
    if (action === 'change_segment') {
      const { tenantId, segment } = body;
      const validSegments = Object.keys(TENANT_SEGMENTS);
      if (!tenantId || !validSegments.includes(segment)) {
        return NextResponse.json({ error: 'tenantId ou segmento inválido.' }, { status: 400 });
      }

      const { data: updated, error: upErr } = await admin
        .from('tenants')
        .update({ segment, updated_at: new Date().toISOString() })
        .eq('id', tenantId)
        .select('*')
        .single();

      if (upErr) {
        return NextResponse.json(
          {
            error: upErr.message.includes('segment')
              ? 'Execute a migration 20261204_02_tenant_segment_and_billing.sql no Supabase para habilitar segmentos.'
              : upErr.message,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({ success: true, tenant: updated });
    }

    // 5. Configurar módulos ativos por empresa (Feature Flags Multi-Tenant)
    if (action === 'change_modules') {
      const { tenantId, enabledModules } = body;
      if (!tenantId || !Array.isArray(enabledModules)) {
        return NextResponse.json({ error: 'tenantId ou enabledModules inválido.' }, { status: 400 });
      }
      const cleanModules = enabledModules.map((m: any) => String(m).trim()).filter(Boolean);
      const { data: updated, error: upErr } = await admin
        .from('tenants')
        .update({ enabled_modules: cleanModules, updated_at: new Date().toISOString() })
        .eq('id', tenantId)
        .select('*')
        .single();

      if (upErr) {
        return NextResponse.json(
          {
            error: upErr.message.includes('enabled_modules')
              ? 'Execute a migration 20261208_01_tenant_modules.sql no Supabase para habilitar módulos por empresa.'
              : upErr.message,
          },
          { status: 400 }
        );
      }

      await logAuditEvent({
        tenantId,
        actorId: authCtx.user.id,
        action: 'super_admin.change_modules',
        entityType: 'tenant',
        entityId: tenantId,
        details: { enabledModules: cleanModules },
      });

      return NextResponse.json({ success: true, tenant: updated });
    }

    // 6. Excluir empresa (tenant) de teste / cancelada
    if (action === 'delete_tenant') {
      const { tenantId } = body;
      if (!tenantId) {
        return NextResponse.json({ error: 'tenantId obrigatório.' }, { status: 400 });
      }
      if (tenantId === '631cc317-1b0e-4ab7-b222-cd61a51cce8c') {
        return NextResponse.json(
          { error: 'A empresa matriz principal não pode ser excluída por aqui.' },
          { status: 400 }
        );
      }

      const { data: members } = await admin
        .from('tenant_memberships')
        .select('user_id')
        .eq('tenant_id', tenantId);

      await admin.from('subscriptions').delete().eq('tenant_id', tenantId);
      await admin.from('tenant_domains').delete().eq('tenant_id', tenantId);
      await admin.from('tenant_pricing_configs').delete().eq('tenant_id', tenantId);
      await admin.from('tenant_agenda_configs').delete().eq('tenant_id', tenantId);
      await admin.from('tenant_memberships').delete().eq('tenant_id', tenantId);

      const { error: delErr } = await admin.from('tenants').delete().eq('id', tenantId);
      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 500 });
      }

      // Remove usuários órfãos que pertenciam apenas a essa empresa
      for (const m of members || []) {
        if (m.user_id === authCtx.user.id) continue;
        const { data: other } = await admin
          .from('tenant_memberships')
          .select('id')
          .eq('user_id', m.user_id)
          .limit(1);
        if (!other || other.length === 0) {
          await admin.from('user_roles').delete().eq('user_id', m.user_id);
          await admin.from('profiles').delete().eq('id', m.user_id);
          await admin.auth.admin.deleteUser(m.user_id).catch(() => {});
        }
      }

      return NextResponse.json({ success: true, deletedTenantId: tenantId });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Erro na operação Super-Admin.' }, { status: 500 });
  }
}
