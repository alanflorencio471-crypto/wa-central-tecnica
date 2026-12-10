// =============================================================================
// CLIENTE NOTAAS API v1 — EMISSÃO DE NFS-e (PADRÃO NACIONAL MEI & PREFEITURAS)
// Usa a chave da plataforma (NOTAAS_API_KEY) com suporte multi-CNPJ.
// =============================================================================

const NOTAAS_BASE_URL = 'https://platform.notaas.com.br';

function getPlatformApiKey(): string {
  const key = process.env.NOTAAS_API_KEY?.trim();
  if (!key) {
    throw new Error('NOTAAS_API_KEY não configurada nas variáveis de ambiente da Vercel.');
  }
  return key;
}

async function notaasRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const apiKey = getPlatformApiKey();
  const res = await fetch(`${NOTAAS_BASE_URL}${path}`, {
    ...init,
    headers: {
      'x-api-key': apiKey,
      ...(init.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });

  const text = await res.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    const msg =
      json?.message ||
      json?.error ||
      json?.errors?.[0]?.message ||
      `Notaas HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json as T;
}

export function mapNotaasStatus(
  status?: string
): 'processando' | 'emitida' | 'erro' | 'cancelada' {
  const s = String(status || '').toLowerCase();
  if (s === 'authorized' || s === 'issued' || s === 'emitida' || s === 'autorizada') return 'emitida';
  if (s === 'cancelled' || s === 'canceled' || s === 'cancelada') return 'cancelada';
  if (s === 'error' || s === 'rejected' || s === 'erro' || s === 'rejeitada') return 'erro';
  return 'processando';
}

export async function issueNotaasNfse(params: {
  providerCnpj?: string | null;
  customerName: string;
  customerCpfCnpj: string;
  customerEmail?: string | null;
  serviceDescription: string;
  serviceCode?: string | null;
  issRate?: number | null;
  value: number;
  reference: string;
  dryRun?: boolean;
}): Promise<{
  nfseId: string;
  status: 'processando' | 'emitida' | 'erro' | 'cancelada';
  number: string | null;
  pdfUrl: string | null;
  xmlUrl: string | null;
}> {
  const docDigits = params.customerCpfCnpj.replace(/\D/g, '');
  const tomador: Record<string, any> = {
    nome: params.customerName || 'Tomador',
  };
  if (docDigits.length === 14) tomador.cnpj = docDigits;
  else if (docDigits.length === 11) tomador.cpf = docDigits;
  if (params.customerEmail) tomador.email = params.customerEmail;

  const body: Record<string, any> = {
    tomador,
    servico: {
      codigo: params.serviceCode || '140101',
      descricao: params.serviceDescription,
    },
    valores: {
      total: Number(params.value.toFixed(2)),
      aliquotaIss: Number(params.issRate ?? 2),
    },
    competencia: new Date().toISOString().slice(0, 7),
    referencia: params.reference,
  };

  if (params.providerCnpj) {
    const provDigits = params.providerCnpj.replace(/\D/g, '');
    if (provDigits) body.prestador = { cnpj: provDigits };
  }
  if (params.dryRun) body.dryRun = true;

  const data = await notaasRequest<any>('/api/v1/emitir', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  return {
    nfseId: String(data?.id || data?.invoiceId || params.reference),
    status: mapNotaasStatus(data?.status),
    number: data?.numero ? String(data.numero) : data?.number ? String(data.number) : null,
    pdfUrl: data?.pdfUrl || data?.danfseUrl || null,
    xmlUrl: data?.xmlUrl || null,
  };
}

export async function getNotaasNfseStatus(invoiceId: string): Promise<{
  status: 'processando' | 'emitida' | 'erro' | 'cancelada';
  number: string | null;
  pdfUrl: string | null;
  xmlUrl: string | null;
  errorMessage: string | null;
}> {
  const data = await notaasRequest<any>(`/api/v1/invoices/${encodeURIComponent(invoiceId)}/status`, {
    method: 'GET',
  });

  return {
    status: mapNotaasStatus(data?.status),
    number: data?.numero ? String(data.numero) : data?.number ? String(data.number) : null,
    pdfUrl: data?.pdfUrl || data?.danfseUrl || null,
    xmlUrl: data?.xmlUrl || null,
    errorMessage: data?.errorMessage || data?.motivo || data?.message || null,
  };
}

export async function uploadNotaasCertificate(params: {
  cnpj: string;
  pfxBase64: string;
  password: string;
}): Promise<{ validUntil: string | null }> {
  const cleanCnpj = params.cnpj.replace(/\D/g, '');
  const data = await notaasRequest<any>('/api/v1/certificado', {
    method: 'POST',
    body: JSON.stringify({
      cnpj: cleanCnpj,
      certificado: params.pfxBase64,
      senha: params.password,
    }),
  });
  return { validUntil: data?.validUntil || data?.expiresAt || null };
}
