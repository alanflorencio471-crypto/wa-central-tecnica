// =============================================================================
// UTILITÁRIOS DE SEGURANÇA (FASE 1 - BLINDAGEM SAAS MULTI-TENANT)
// =============================================================================

import type { UserRole } from '@/modules/iam/types';

const DEFAULT_ALLOWED_ORIGINS = [
  'https://www.sfsolution.com.br',
  'https://sfsolution.com.br',
  'https://waarcondicionado.com.br',
  'https://www.waarcondicionado.com.br',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000',
];

function getAllowedOrigins(): string[] {
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const list = [...DEFAULT_ALLOWED_ORIGINS, ...extra];
  if (siteUrl) list.push(siteUrl);
  return Array.from(new Set(list));
}

/**
 * Retorna headers CORS seguros para rotas que usam credenciais (cookies).
 * Nunca reflete uma Origin arbitrária com Access-Control-Allow-Credentials: true.
 */
export function getCredentialedCorsHeaders(
  request: Request,
  methods = 'GET, POST, OPTIONS'
): Record<string, string> {
  const origin = request.headers.get('origin') || '';
  const allowed = getAllowedOrigins();
  const matchedOrigin = allowed.includes(origin) ? origin : allowed[0];

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': methods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

/**
 * Sanitiza um valor antes de interpolar em filtros `.or(...)` do PostgREST,
 * removendo caracteres de controle de sintaxe (vírgulas, parênteses, aspas, asteriscos).
 */
export function sanitizePostgrestValue(input: string, maxLength = 120): string {
  return String(input || '')
    .trim()
    .slice(0, maxLength)
    .replace(/[,()\\'"*%;]/g, '');
}

export function isAdminRole(role?: UserRole | string | null): boolean {
  return role === 'owner' || role === 'admin';
}

export function isAdminOrCommercial(role?: UserRole | string | null): boolean {
  return role === 'owner' || role === 'admin' || role === 'manager' || role === 'commercial';
}

export function isStaffRole(role?: UserRole | string | null): boolean {
  return (
    role === 'owner' ||
    role === 'admin' ||
    role === 'manager' ||
    role === 'commercial' ||
    role === 'technician'
  );
}
