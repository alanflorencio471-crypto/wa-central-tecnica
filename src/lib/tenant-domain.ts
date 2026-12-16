import { createAdminSupabase } from '@/lib/supabase/server';
import { PUBLIC_BASE_URL } from './agenda';

export interface ResolvedHostTenant {
  tenantId: string;
  slug: string;
  domain: string;
}

const CACHE_TTL_MS = 60_000;
const hostCache = new Map<string, { value: ResolvedHostTenant | null; expiresAt: number }>();

export function normalizeHost(rawHost?: string | null): string {
  if (!rawHost) return '';
  return rawHost
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

export function isLocalOrPreviewHost(host: string): boolean {
  if (!host) return true;
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.vercel.app') ||
    host.endsWith('.local')
  );
}

/**
 * Resolve qual tenant corresponde ao domínio acessado (via tabela `tenant_domains`
 * ou por subdomínio `<slug>.<NEXT_PUBLIC_PLATFORM_DOMAIN>`).
 * Retorna null quando não há domínio mapeado (preservando fallback padrão sem quebrar nada).
 */
export async function resolveTenantByHost(
  rawHost?: string | null
): Promise<ResolvedHostTenant | null> {
  const host = normalizeHost(rawHost);
  if (!host || isLocalOrPreviewHost(host)) return null;

  const now = Date.now();
  const cached = hostCache.get(host);
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  try {
    const admin = createAdminSupabase();

    // 1. Busca exata em tenant_domains (domínio próprio ou subdomínio cadastrado)
    const { data: domainRow } = await admin
      .from('tenant_domains')
      .select('hostname, tenant_id, tenants(id, slug, status)')
      .eq('hostname', host)
      .maybeSingle();

    if (domainRow?.tenant_id) {
      const t: any = Array.isArray(domainRow.tenants)
        ? domainRow.tenants[0]
        : domainRow.tenants;
      if (!t?.status || ['trialing', 'active', 'past_due'].includes(t.status)) {
        const resolved: ResolvedHostTenant = {
          tenantId: domainRow.tenant_id,
          slug: t?.slug || 'default',
          domain: host,
        };
        hostCache.set(host, { value: resolved, expiresAt: now + CACHE_TTL_MS });
        return resolved;
      }
    }

    // 2. Fallback por subdomínio wildcard: <slug>.<NEXT_PUBLIC_PLATFORM_DOMAIN>
    const platformDomain = normalizeHost(process.env.NEXT_PUBLIC_PLATFORM_DOMAIN);
    if (platformDomain && host.endsWith(`.${platformDomain}`)) {
      const sub = host.slice(0, -(platformDomain.length + 1));
      if (sub && !sub.includes('.') && !['www', 'app', 'admin', 'api'].includes(sub)) {
        const { data: tenantBySlug } = await admin
          .from('tenants')
          .select('id, slug, status')
          .eq('slug', sub)
          .in('status', ['trialing', 'active', 'past_due'])
          .maybeSingle();

        if (tenantBySlug?.id) {
          const resolved: ResolvedHostTenant = {
            tenantId: tenantBySlug.id,
            slug: tenantBySlug.slug,
            domain: host,
          };
          hostCache.set(host, { value: resolved, expiresAt: now + CACHE_TTL_MS });
          return resolved;
        }
      }
    }
  } catch {
    // Tolerante a falhas de rede/tabela
  }

  hostCache.set(host, { value: null, expiresAt: now + CACHE_TTL_MS });
  return null;
}

/**
 * Retorna a URL pública base de um tenant específico (para links de WhatsApp, propostas e contratos).
 * Se o tenant tiver um domínio cadastrado em `tenant_domains`, usa-o automaticamente;
 * caso contrário usa PUBLIC_BASE_URL (temporariamente `https://www.sfsolution.com.br`).
 */
export async function getTenantPublicBaseUrl(tenantId?: string | null): Promise<string> {
  if (!tenantId) return PUBLIC_BASE_URL;
  if (tenantId === 'wa-climatizacao' || tenantId === '631cc317-1b0e-4ab7-b222-cd61a51cce8c') {
    return 'https://waarcondicionado.com.br';
  }
  try {
    const admin = createAdminSupabase();
    const { data } = await admin
      .from('tenant_domains')
      .select('hostname, is_primary')
      .eq('tenant_id', tenantId)
      .order('is_primary', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (data?.hostname) {
      return `https://${data.hostname}`;
    }
  } catch {
    // Fallback seguro
  }
  return PUBLIC_BASE_URL;
}
