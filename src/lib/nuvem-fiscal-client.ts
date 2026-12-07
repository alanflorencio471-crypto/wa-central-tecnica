// =============================================================================
// CLIENTE NUVEM FISCAL — EMISSOR NACIONAL NFS-e (MEI & PREFEITURAS)
// Docs: https://dev.nuvemfiscal.com.br/docs/api
// =============================================================================

export interface NuvemFiscalConfig {
  nuvem_fiscal_env: 'sandbox' | 'production';
  nuvem_fiscal_client_id: string | null;
  nuvem_fiscal_client_secret: string | null;
  nfse_ctrib_nac?: string | null;
  nfse_inscricao_municipal?: string | null;
  nfse_regime_tributario?: string | null;
}

function getApiBase(env: 'sandbox' | 'production'): string {
  return env === 'production'
    ? 'https://api.nuvemfiscal.com.br'
    : 'https://api.sandbox.nuvemfiscal.com.br';
}

export async function getNuvemFiscalAccessToken(
  config: Pick<NuvemFiscalConfig, 'nuvem_fiscal_client_id' | 'nuvem_fiscal_client_secret'>
): Promise<string> {
  if (!config.nuvem_fiscal_client_id || !config.nuvem_fiscal_client_secret) {
    throw new Error('Configure o Client ID e Client Secret da Nuvem Fiscal em Gestão → Minha Empresa.');
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: config.nuvem_fiscal_client_id,
    client_secret: config.nuvem_fiscal_client_secret,
    scope: 'empresa nfse',
  });

  const res = await fetch('https://auth.nuvemfiscal.com.br/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || 'Falha ao autenticar na Nuvem Fiscal.');
  }
  return data.access_token as string;
}

async function nfFetch<T = any>(
  config: NuvemFiscalConfig,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getNuvemFiscalAccessToken(config);
  const url = `${getApiBase(config.nuvem_fiscal_env)}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.error?.message ||
      (Array.isArray(data?.mensagens) && data.mensagens[0]?.descricao) ||
      data?.message ||
      `Erro Nuvem Fiscal HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function uploadNuvemFiscalCertificate(
  config: NuvemFiscalConfig,
  params: {
    cnpj: string;
    pfxBase64: string;
    password: string;
  }
): Promise<{ validUntil: string | null }> {
  const cleanCnpj = params.cnpj.replace(/\D/g, '');
  if (cleanCnpj.length !== 14) {
    throw new Error('Cadastre o CNPJ válido da empresa em Gestão → Minha Empresa antes de enviar o Certificado A1.');
  }

  const res = await nfFetch<any>(config, `/empresas/${cleanCnpj}/certificado`, {
    method: 'PUT',
    body: JSON.stringify({
      certificado: params.pfxBase64,
      password: params.password,
    }),
  });

  return {
    validUntil: res?.not_after || res?.validade || null,
  };
}

export async function issueNuvemFiscalNfse(
  config: NuvemFiscalConfig,
  params: {
    providerCnpj: string;
    customerName: string;
    customerCpfCnpj: string;
    customerEmail?: string | null;
    serviceDescription: string;
    value: number;
    reference: string;
  }
): Promise<{
  nfseId: string;
  status: string;
  number: string | null;
}> {
  const prestCnpj = params.providerCnpj.replace(/\D/g, '');
  const tomaDoc = params.customerCpfCnpj.replace(/\D/g, '');

  if (prestCnpj.length !== 14) {
    throw new Error('Cadastre o CNPJ da sua empresa em Gestão → Minha Empresa para emitir NFS-e.');
  }
  if (tomaDoc.length !== 11 && tomaDoc.length !== 14) {
    throw new Error('Informe o CPF ou CNPJ válido do cliente tomador.');
  }

  const nowIso = new Date().toISOString();
  const today = nowIso.slice(0, 10);
  const cTribNac = (config.nfse_ctrib_nac || '140101').replace(/\D/g, '').padStart(6, '0');
  const isMei = (config.nfse_regime_tributario || 'mei') === 'mei';

  const payload = {
    provedor: 'padrao',
    ambiente: config.nuvem_fiscal_env === 'production' ? 'producao' : 'homologacao',
    referencia: params.reference,
    infDPS: {
      dhEmi: nowIso,
      dCompet: today,
      prest: {
        CNPJ: prestCnpj,
        ...(config.nfse_inscricao_municipal ? { IM: config.nfse_inscricao_municipal } : {}),
        regTrib: {
          opSimpNac: isMei ? 2 : 3, // 2 = Optante MEI, 3 = Optante ME/EPP Simples Nacional
          regEspTrib: 0,
        },
      },
      toma: {
        ...(tomaDoc.length === 14 ? { CNPJ: tomaDoc } : { CPF: tomaDoc }),
        xNome: params.customerName.slice(0, 150),
        ...(params.customerEmail ? { email: params.customerEmail.trim() } : {}),
      },
      serv: {
        cServ: {
          cTribNac,
          xDescServ: params.serviceDescription.slice(0, 2000),
        },
      },
      valores: {
        vServPrest: {
          vServ: Number(params.value.toFixed(2)),
        },
        trib: {
          tribMun: {
            tribISSQN: 1,
          },
        },
      },
    },
  };

  const res = await nfFetch<any>(config, '/nfse/dps', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    nfseId: res.id,
    status: mapNuvemFiscalStatus(res.status),
    number: res.numero ? String(res.numero) : null,
  };
}

export async function getNuvemFiscalNfseStatus(
  config: NuvemFiscalConfig,
  nfseId: string
): Promise<{
  status: string;
  number: string | null;
  errorMessage: string | null;
}> {
  const res = await nfFetch<any>(config, `/nfse/${nfseId}`);
  const firstErr =
    Array.isArray(res?.mensagens) && res.mensagens.length > 0
      ? res.mensagens.map((m: any) => m.descricao || m.codigo).join(' · ')
      : null;

  return {
    status: mapNuvemFiscalStatus(res.status),
    number: res.numero ? String(res.numero) : null,
    errorMessage: mapNuvemFiscalStatus(res.status) === 'erro' ? firstErr : null,
  };
}

export async function downloadNuvemFiscalDocument(
  config: NuvemFiscalConfig,
  nfseId: string,
  format: 'pdf' | 'xml'
): Promise<{ buffer: ArrayBuffer; contentType: string }> {
  const token = await getNuvemFiscalAccessToken(config);
  const url = `${getApiBase(config.nuvem_fiscal_env)}/nfse/${nfseId}/${format}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Não foi possível baixar o ${format.toUpperCase()} da NFS-e (HTTP ${res.status}).`);
  }
  const buffer = await res.arrayBuffer();
  return {
    buffer,
    contentType: format === 'pdf' ? 'application/pdf' : 'application/xml',
  };
}

export function mapNuvemFiscalStatus(raw?: string | null): string {
  const s = String(raw || '').toLowerCase();
  if (s === 'autorizada') return 'emitida';
  if (s === 'cancelada') return 'cancelada';
  if (s === 'erro' || s === 'rejeitada' || s === 'negada') return 'erro';
  return 'agendada';
}
