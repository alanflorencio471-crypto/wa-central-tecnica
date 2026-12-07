// =============================================================================
// CLIENTE ASAAS v3 MULTI-TENANT — COBRANÇAS (PIX / BOLETO / CARTÃO) + NFS-e
// =============================================================================

export type AsaasEnvironment = 'sandbox' | 'production';
export type AsaasBillingType = 'PIX' | 'BOLETO' | 'CREDIT_CARD' | 'UNDEFINED';

export interface TenantAsaasConfig {
  tenant_id: string;
  provider: string;
  environment: AsaasEnvironment;
  asaas_api_key: string | null;
  asaas_webhook_token: string | null;
  nfse_municipal_service_id: string | null;
  nfse_municipal_service_code: string | null;
  nfse_municipal_service_name: string | null;
  nfse_iss_rate: number;
  nfse_auto_issue: boolean;
}

function getBaseUrl(env: AsaasEnvironment): string {
  return env === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://sandbox.asaas.com/api/v3';
}

async function asaasFetch<T = any>(
  config: Pick<TenantAsaasConfig, 'environment' | 'asaas_api_key'>,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (!config.asaas_api_key) {
    throw new Error('Chave de API do Asaas não configurada em Gestão → Minha Empresa.');
  }
  const url = `${getBaseUrl(config.environment)}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      access_token: config.asaas_api_key,
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr =
      Array.isArray(data?.errors) && data.errors[0]?.description
        ? data.errors[0].description
        : data?.message || `Erro Asaas HTTP ${res.status}`;
    throw new Error(firstErr);
  }
  return data as T;
}

export async function ensureAsaasCustomer(
  config: Pick<TenantAsaasConfig, 'environment' | 'asaas_api_key'>,
  customer: {
    name: string;
    cpfCnpj?: string | null;
    email?: string | null;
    phone?: string | null;
    externalReference?: string | null;
  }
): Promise<string> {
  const cleanDoc = (customer.cpfCnpj || '').replace(/\D/g, '');
  const cleanPhone = (customer.phone || '').replace(/\D/g, '');

  // 1. Tenta localizar cliente existente por CPF/CNPJ
  if (cleanDoc.length === 11 || cleanDoc.length === 14) {
    const found = await asaasFetch<{ data?: Array<{ id: string }> }>(
      config,
      `/customers?cpfCnpj=${encodeURIComponent(cleanDoc)}`
    );
    if (found?.data?.[0]?.id) {
      return found.data[0].id;
    }
  }

  // 2. Cria novo cliente no Asaas
  const created = await asaasFetch<{ id: string }>(config, '/customers', {
    method: 'POST',
    body: JSON.stringify({
      name: customer.name.trim() || 'Cliente',
      ...(cleanDoc.length === 11 || cleanDoc.length === 14 ? { cpfCnpj: cleanDoc } : {}),
      ...(customer.email ? { email: customer.email.trim() } : {}),
      ...(cleanPhone.length >= 10 ? { mobilePhone: cleanPhone.replace(/^55/, '') } : {}),
      ...(customer.externalReference ? { externalReference: customer.externalReference } : {}),
      notificationDisabled: false,
    }),
  });

  if (!created?.id) {
    throw new Error('Não foi possível criar o cliente no Asaas.');
  }
  return created.id;
}

export async function createAsaasCharge(
  config: Pick<TenantAsaasConfig, 'environment' | 'asaas_api_key'>,
  params: {
    customerId: string;
    billingType: AsaasBillingType;
    value: number;
    dueDate: string; // YYYY-MM-DD
    description: string;
    externalReference: string;
  }
): Promise<{
  paymentId: string;
  status: string;
  invoiceUrl: string | null;
  boletoUrl: string | null;
  pixQrCode: string | null;
  pixCopyPaste: string | null;
}> {
  const payment = await asaasFetch<any>(config, '/payments', {
    method: 'POST',
    body: JSON.stringify({
      customer: params.customerId,
      billingType: params.billingType,
      value: Number(params.value.toFixed(2)),
      dueDate: params.dueDate,
      description: params.description.slice(0, 500),
      externalReference: params.externalReference,
    }),
  });

  let pixQrCode: string | null = null;
  let pixCopyPaste: string | null = null;

  if (payment?.id && (params.billingType === 'PIX' || params.billingType === 'UNDEFINED')) {
    try {
      const pix = await asaasFetch<{ encodedImage?: string; payload?: string }>(
        config,
        `/payments/${payment.id}/pixQrCode`
      );
      pixQrCode = pix?.encodedImage || null;
      pixCopyPaste = pix?.payload || null;
    } catch {
      // QR Code PIX opcional se conta ainda não ativou chave PIX no sandbox
    }
  }

  return {
    paymentId: payment.id,
    status: payment.status || 'PENDING',
    invoiceUrl: payment.invoiceUrl || null,
    boletoUrl: payment.bankSlipUrl || null,
    pixQrCode,
    pixCopyPaste,
  };
}

export async function issueAsaasNfse(
  config: TenantAsaasConfig,
  params: {
    paymentId?: string | null;
    customerId?: string | null;
    serviceDescription: string;
    observations?: string;
    value: number;
    effectiveDate: string; // YYYY-MM-DD
    externalReference: string;
  }
): Promise<{
  nfseId: string;
  status: string;
  number: string | null;
  pdfUrl: string | null;
  xmlUrl: string | null;
}> {
  if (!params.paymentId && !params.customerId) {
    throw new Error('Informe uma cobrança Asaas ou um cliente cadastrado para emitir a NFS-e.');
  }

  const body: Record<string, any> = {
    serviceDescription: params.serviceDescription.slice(0, 2000),
    observations: params.observations || 'Serviço prestado conforme Ordem de Serviço.',
    value: Number(params.value.toFixed(2)),
    deductions: 0,
    effectiveDate: params.effectiveDate,
    externalReference: params.externalReference,
    taxes: {
      retainIss: false,
      iss: Number(config.nfse_iss_rate || 2),
      cofins: 0,
      csll: 0,
      inss: 0,
      ir: 0,
      pis: 0,
    },
  };

  if (params.paymentId) {
    body.payment = params.paymentId;
  } else if (params.customerId) {
    body.customer = params.customerId;
  }

  if (config.nfse_municipal_service_id) {
    body.municipalServiceId = config.nfse_municipal_service_id;
  } else if (config.nfse_municipal_service_code) {
    body.municipalServiceCode = config.nfse_municipal_service_code;
  }
  if (config.nfse_municipal_service_name) {
    body.municipalServiceName = config.nfse_municipal_service_name;
  }

  const inv = await asaasFetch<any>(config, '/invoices', {
    method: 'POST',
    body: JSON.stringify(body),
  });

  // Se foi agendada, tenta disparar autorização imediata quando suportado
  let finalInv = inv;
  if (inv?.id && inv?.status === 'SCHEDULED') {
    try {
      finalInv = await asaasFetch<any>(config, `/invoices/${inv.id}/authorize`, {
        method: 'POST',
      });
    } catch {
      // Mantém como agendada se a prefeitura exigir processamento assíncrono
    }
  }

  return {
    nfseId: finalInv.id,
    status: mapAsaasNfseStatus(finalInv.status),
    number: finalInv.number ? String(finalInv.number) : null,
    pdfUrl: finalInv.pdfUrl || null,
    xmlUrl: finalInv.xmlUrl || null,
  };
}

export async function getAsaasNfseStatus(
  config: Pick<TenantAsaasConfig, 'environment' | 'asaas_api_key'>,
  nfseId: string
): Promise<{
  status: string;
  number: string | null;
  pdfUrl: string | null;
  xmlUrl: string | null;
  errorMessage: string | null;
}> {
  const inv = await asaasFetch<any>(config, `/invoices/${nfseId}`);
  return {
    status: mapAsaasNfseStatus(inv.status),
    number: inv.number ? String(inv.number) : null,
    pdfUrl: inv.pdfUrl || null,
    xmlUrl: inv.xmlUrl || null,
    errorMessage: inv.statusDescription || null,
  };
}

export function mapAsaasNfseStatus(raw?: string | null): string {
  const s = String(raw || '').toUpperCase();
  if (s === 'AUTHORIZED') return 'emitida';
  if (s === 'CANCELED' || s === 'CANCELLED' || s === 'CANCELLATION_DENIED') return 'cancelada';
  if (s === 'ERROR') return 'erro';
  return 'agendada';
}

export function maskApiKey(key?: string | null): string {
  if (!key) return '';
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••••••${key.slice(-4)}`;
}
