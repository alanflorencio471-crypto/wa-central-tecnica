// Integração pronta para Cobrança Recorrente SaaS via Asaas (PIX / Boleto / Cartão)
// Basta configurar ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN na Vercel para ativar cobrança real.

const ASAAS_BASE_URL =
  process.env.ASAAS_BASE_URL ||
  (process.env.ASAAS_SANDBOX === 'true'
    ? 'https://sandbox.asaas.com/api/v3'
    : 'https://api.asaas.com/v3');

export function isAsaasConfigured(): boolean {
  return Boolean(process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.trim().length > 10);
}

async function asaasRequest(path: string, method = 'GET', body?: any) {
  const apiKey = process.env.ASAAS_API_KEY;
  if (!apiKey) {
    throw new Error('ASAAS_API_KEY não configurada no ambiente.');
  }

  const res = await fetch(`${ASAAS_BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      access_token: apiKey,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.errors?.[0]?.description || data?.message || `Asaas HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export async function createAsaasSubscription(params: {
  tenantId: string;
  companyName: string;
  cnpj?: string | null;
  email?: string | null;
  phone?: string | null;
  planName: string;
  valueReais: number;
  billingType?: 'UNDEFINED' | 'PIX' | 'BOLETO' | 'CREDIT_CARD';
}): Promise<{
  customerId: string;
  subscriptionId: string;
  paymentUrl: string | null;
}> {
  const cleanDoc = (params.cnpj || '').replace(/\D/g, '');
  const cleanPhone = (params.phone || '').replace(/\D/g, '');

  // 1. Cria cliente no Asaas
  const customer = await asaasRequest('/customers', 'POST', {
    name: params.companyName,
    cpfCnpj: cleanDoc || undefined,
    email: params.email || undefined,
    mobilePhone: cleanPhone || undefined,
    externalReference: params.tenantId,
  });

  // 2. Cria assinatura mensal recorrente (vencimento em +3 dias)
  const due = new Date();
  due.setDate(due.getDate() + 3);
  const nextDueDate = due.toISOString().slice(0, 10);

  const sub = await asaasRequest('/subscriptions', 'POST', {
    customer: customer.id,
    billingType: params.billingType || 'UNDEFINED', // cliente escolhe PIX, Boleto ou Cartão
    value: Number(params.valueReais.toFixed(2)),
    nextDueDate,
    cycle: 'MONTHLY',
    description: `Assinatura Mensal ERP — Plano ${params.planName}`,
    externalReference: params.tenantId,
  });

  // 3. Busca o link de pagamento da primeira cobrança gerada
  let paymentUrl: string | null = null;
  try {
    const payments = await asaasRequest(`/subscriptions/${sub.id}/payments`, 'GET');
    paymentUrl = payments?.data?.[0]?.invoiceUrl || null;
  } catch {
    paymentUrl = null;
  }

  return {
    customerId: customer.id,
    subscriptionId: sub.id,
    paymentUrl,
  };
}
