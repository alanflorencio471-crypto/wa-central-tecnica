import crypto from 'crypto';

export const CONTRACT_ACCESS_COOKIE_PREFIX = 'wa_contract_pin_';
export const CONTRACT_ACCESS_TTL_SECONDS = 60 * 60 * 24; // 24 horas

/**
 * Extrai os 3 primeiros dígitos numéricos do CNPJ/CPF do contratante.
 * Retorna null se o documento não tiver ao menos 3 dígitos cadastrados.
 */
export function extractContractPinFromDocument(doc?: string | null): string | null {
  if (!doc) return null;
  const digits = doc.replace(/\D/g, '');
  if (digits.length < 3) return null;
  return digits.slice(0, 3);
}

/**
 * Normaliza a entrada do usuário (apenas números, máximo 3 dígitos).
 */
export function normalizePinInput(input?: string | null): string {
  if (!input) return '';
  return input.replace(/\D/g, '').slice(0, 3);
}

/**
 * Nome do cookie isolado por token (permite abrir múltiplos contratos sem conflito).
 */
export function getContractAccessCookieName(shareToken: string): string {
  const safePrefix = shareToken.replace(/[^a-zA-Z0-9]/g, '').slice(0, 12);
  return `${CONTRACT_ACCESS_COOKIE_PREFIX}${safePrefix}`;
}

function getSigningSecret(): string {
  return (
    process.env.CONTRACT_ACCESS_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'wa-contract-access-fallback-secret'
  );
}

/**
 * Gera assinatura HMAC-SHA256 vinculada ao ID do contrato, token público e PIN (3 dígitos do CNPJ).
 * Se o CNPJ do contratante for alterado, cookies antigos são invalidados automaticamente.
 */
export function signContractAccessCookie(params: {
  contractId: string;
  shareToken: string;
  expectedPin: string;
}): string {
  const payload = `${params.contractId}:${params.shareToken}:${params.expectedPin}`;
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex');
}

/**
 * Verifica com comparação em tempo constante se o cookie de acesso é válido para o contrato.
 */
export function verifyContractAccessCookie(params: {
  cookieValue?: string | null;
  contractId: string;
  shareToken: string;
  expectedPin: string;
}): boolean {
  if (!params.cookieValue) return false;
  const expected = signContractAccessCookie({
    contractId: params.contractId,
    shareToken: params.shareToken,
    expectedPin: params.expectedPin,
  });
  const a = Buffer.from(params.cookieValue, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Compara o PIN digitado pelo contratante com os 3 primeiros dígitos do CNPJ em tempo constante.
 */
export function verifyContractPin(inputPin: string, expectedPin: string): boolean {
  const normalized = normalizePinInput(inputPin);
  if (normalized.length !== 3 || expectedPin.length !== 3) return false;
  return crypto.timingSafeEqual(Buffer.from(normalized, 'utf8'), Buffer.from(expectedPin, 'utf8'));
}
