import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { UserRole, getRolePermissions, PermissionCheck } from '@/modules/iam/types';

export function createServerSupabase() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignorado quando chamado de Server Component somente-leitura
          }
        },
      },
    }
  );
}

export function createAdminSupabase() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}

export interface TenantMembershipSummary {
  tenantId: string;
  role: UserRole;
  slug?: string;
  companyName?: string;
  status?: string;
}

export interface AuthenticatedUserContext {
  user: any;
  profile: any;
  role: UserRole;
  tenantId: string;
  tenant: {
    id: string;
    slug: string;
    company_name: string;
    status: string;
  } | null;
  memberships: TenantMembershipSummary[];
  isPlatformAdmin: boolean;
  permissions: PermissionCheck;
  supabase: ReturnType<typeof createServerSupabase>;
}

const ACTIVE_TENANT_COOKIE = 'wa_active_tenant_id';

export async function getAuthenticatedUserContext(): Promise<AuthenticatedUserContext | null> {
  const supabase = createServerSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const admin = createAdminSupabase();
  const { data: profile } = await admin
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile || profile.status !== 'active') {
    return null;
  }

  // 1. Verifica se é ADM Master (Super-Admin) da plataforma SaaS
  // Fonte primária: app_metadata.is_platform_admin (gravável apenas via service_role no servidor)
  // Fonte secundária: tabela platform_admins (quando Fase 2 SQL estiver aplicada)
  let isPlatformAdmin = user.app_metadata?.is_platform_admin === true;
  if (!isPlatformAdmin) {
    try {
      const { data: pa } = await supabase
        .from('platform_admins')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();
      isPlatformAdmin = Boolean(pa?.user_id);
    } catch {
      isPlatformAdmin = false;
    }
  }

  // 2. Tenta resolver contexto via tenant_memberships (arquitetura Multi-Tenant N:N)
  let memberships: TenantMembershipSummary[] = [];
  let activeTenant: AuthenticatedUserContext['tenant'] = null;
  let role: UserRole | null = null;
  let tenantId: string | null = null;

  try {
    const { data: rows, error: mErr } = await supabase
      .from('tenant_memberships')
      .select('tenant_id, role, status, tenants(id, slug, company_name, status)')
      .eq('user_id', user.id)
      .eq('status', 'active');

    if (!mErr && Array.isArray(rows) && rows.length > 0) {
      memberships = rows
        .map((r: any) => {
          const t = Array.isArray(r.tenants) ? r.tenants[0] : r.tenants;
          return {
            tenantId: r.tenant_id as string,
            role: r.role as UserRole,
            slug: t?.slug,
            companyName: t?.company_name,
            status: t?.status,
          };
        })
        .filter((m) => !m.status || ['trialing', 'active', 'past_due'].includes(m.status) || isPlatformAdmin);

      if (memberships.length === 0 && !isPlatformAdmin) {
        return null; // Tenant suspenso ou cancelado
      }

      const cookieStore = cookies();
      const requestedTenantId =
        cookieStore.get(ACTIVE_TENANT_COOKIE)?.value ||
        (user.app_metadata?.active_tenant_id as string | undefined);

      const selected =
        memberships.find((m) => m.tenantId === requestedTenantId) || memberships[0];

      if (selected) {
        tenantId = selected.tenantId;
        role = selected.role;
        activeTenant = {
          id: selected.tenantId,
          slug: selected.slug || 'default',
          company_name: selected.companyName || 'Empresa',
          status: selected.status || 'active',
        };
      }
    }
  } catch {
    // Tabela tenant_memberships ainda não migrada — segue fallback legado seguro abaixo
  }

  // 3. Fallback legado seguro enquanto Fase 2/3 não é aplicada ao banco ao vivo
  if (!role || !tenantId) {
    const { data: roleRow } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    // Usa apenas fontes confiáveis (app_metadata só é gravável via service_role; nunca confiar em user_metadata)
    const appMetaRole = user.app_metadata?.role as UserRole | undefined;
    role = (appMetaRole === 'commercial' ? 'commercial' : (roleRow?.role || profile.role || 'technician')) as UserRole;
    tenantId = (profile.tenant_id as string) || '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  }

  // ADM Master da plataforma (Alan Florêncio Souza) tem privilégio de Admin em qualquer empresa/tenant
  if (isPlatformAdmin) {
    role = 'admin';
  }

  const permissions = getRolePermissions(role);

  return {
    user,
    profile: {
      ...profile,
      tenant_id: tenantId,
      role,
    },
    role,
    tenantId,
    tenant: activeTenant,
    memberships,
    isPlatformAdmin,
    permissions,
    supabase,
  };
}
