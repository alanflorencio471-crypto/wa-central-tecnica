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

export interface AuthenticatedUserContext {
  user: any;
  profile: any;
  role: UserRole;
  tenantId: string;
  permissions: PermissionCheck;
  supabase: ReturnType<typeof createServerSupabase>;
}

export async function getAuthenticatedUserContext(): Promise<AuthenticatedUserContext | null> {
  const supabase = createServerSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile || profile.status !== 'active') {
    return null;
  }

  const { data: roleRow } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .single();

  const metaRole = user.user_metadata?.role as UserRole | undefined;
  const role = (metaRole === 'commercial' ? 'commercial' : (roleRow?.role || profile.role || 'technician')) as UserRole;
  const tenantId = (profile.tenant_id as string) || '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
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
    permissions,
    supabase,
  };
}
