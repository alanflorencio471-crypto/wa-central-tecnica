'use client';

import { useEffect, useState } from 'react';
import {
  CreditCard,
  FileCheck2,
  Copy,
  Check,
  Loader2,
  Save,
  ShieldCheck,
  Upload,
} from 'lucide-react';

export function PaymentNfseConfigCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCert, setUploadingCert] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [migrationPending, setMigrationPending] = useState(false);

  // Gateway Pagamento (Asaas)
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyMasked, setApiKeyMasked] = useState('');
  const [webhookToken, setWebhookToken] = useState('');

  // Emissor NFS-e (Notaas Integrado / Asaas / Nuvem Fiscal / Manual MEI)
  const [nfseProvider, setNfseProvider] = useState<'notaas' | 'asaas' | 'nuvem_fiscal' | 'manual_mei'>('notaas');
  const [nfEnv, setNfEnv] = useState<'sandbox' | 'production'>('sandbox');
  const [nfClientId, setNfClientId] = useState('');
  const [nfClientSecretInput, setNfClientSecretInput] = useState('');
  const [nfClientSecretMasked, setNfClientSecretMasked] = useState('');
  const [ctribNac, setCtribNac] = useState('140101');
  const [inscMunicipal, setInscMunicipal] = useState('');
  const [regime, setRegime] = useState('mei');
  const [certUploadedAt, setCertUploadedAt] = useState<string | null>(null);
  const [certValidUntil, setCertValidUntil] = useState<string | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [certPassword, setCertPassword] = useState('');

  // Campos fiscais Asaas
  const [serviceCode, setServiceCode] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [issRate, setIssRate] = useState('2');
  const [autoIssue, setAutoIssue] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/manual/api/webhooks/asaas`
      : 'https://www.sfsolution.com.br/manual/api/webhooks/asaas';

  useEffect(() => {
    let active = true;
    fetch('/manual/api/payments/config')
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setConfigured(Boolean(d.configured));
        setMigrationPending(Boolean(d.migrationPending));
        if (d.config) {
          setEnvironment(d.config.environment === 'production' ? 'production' : 'sandbox');
          setApiKeyMasked(d.config.apiKeyMasked || '');
          setWebhookToken(d.config.asaas_webhook_token || '');
          setNfseProvider(d.config.nfse_provider || 'asaas');
          setNfEnv(d.config.nuvem_fiscal_env === 'production' ? 'production' : 'sandbox');
          setNfClientId(d.config.nuvem_fiscal_client_id || '');
          setNfClientSecretMasked(d.config.nuvemFiscalSecretMasked || '');
          setCtribNac(d.config.nfse_ctrib_nac || '140101');
          setInscMunicipal(d.config.nfse_inscricao_municipal || '');
          setRegime(d.config.nfse_regime_tributario || 'mei');
          setCertUploadedAt(d.config.nfse_cert_uploaded_at || null);
          setCertValidUntil(d.config.nfse_cert_valid_until || null);
          setServiceCode(d.config.nfse_municipal_service_code || '');
          setServiceName(d.config.nfse_municipal_service_name || '');
          setIssRate(String(d.config.nfse_iss_rate ?? 2));
          setAutoIssue(Boolean(d.config.nfse_auto_issue));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch('/manual/api/payments/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          environment,
          asaas_api_key: apiKeyInput.trim() || undefined,
          asaas_webhook_token: webhookToken.trim() || undefined,
          nfse_provider: nfseProvider,
          nuvem_fiscal_env: nfEnv,
          nuvem_fiscal_client_id: nfClientId.trim(),
          nuvem_fiscal_client_secret: nfClientSecretInput.trim() || undefined,
          nfse_ctrib_nac: ctribNac.trim() || '140101',
          nfse_inscricao_municipal: inscMunicipal.trim(),
          nfse_regime_tributario: regime,
          nfse_municipal_service_code: serviceCode.trim(),
          nfse_municipal_service_name: serviceName.trim(),
          nfse_iss_rate: Number(issRate.replace(',', '.')) || 2,
          nfse_auto_issue: autoIssue,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Erro ao salvar integração.' });
      } else {
        setConfigured(Boolean(data.configured));
        if (data.apiKeyMasked) setApiKeyMasked(data.apiKeyMasked);
        if (data.asaas_webhook_token) setWebhookToken(data.asaas_webhook_token);
        setApiKeyInput('');
        setNfClientSecretInput('');
        setFeedback({
          type: 'ok',
          text: 'Configurações de Pagamentos & NFS-e salvas com sucesso!',
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Erro de conexão ao salvar.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleUploadCert() {
    if (!certFile || !certPassword.trim()) {
      setFeedback({ type: 'err', text: 'Selecione o arquivo .pfx e informe a senha do Certificado A1.' });
      return;
    }
    setUploadingCert(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', certFile);
      fd.append('password', certPassword.trim());
      const res = await fetch('/manual/api/payments/nfse/certificate', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Erro ao enviar Certificado A1.' });
      } else {
        setCertUploadedAt(data.uploadedAt);
        setCertValidUntil(data.validUntil || null);
        setCertFile(null);
        setCertPassword('');
        setFeedback({ type: 'ok', text: 'Certificado Digital A1 enviado e validado com sucesso!' });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Erro de conexão ao enviar Certificado A1.' });
    } finally {
      setUploadingCert(false);
    }
  }

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {}
  }

  return (
    <section className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-sky-600" />
          <h2 className="text-sm font-semibold text-slate-900">Pagamentos & NFS-e</h2>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Configure o gateway de cobrança (Asaas) e o emissor de Nota Fiscal de Serviço — incluindo <strong>Nuvem Fiscal (Emissor Nacional MEI)</strong> com Certificado A1.
        </p>
        <div className="pt-1 flex flex-wrap gap-1.5">
          {configured ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Integração ativa
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Aguardando credenciais
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-5 text-xs">
        {loading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando configuração...
          </div>
        ) : (
          <>
            {migrationPending && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                Rode as migrations <code className="font-mono">20261207_01</code> e <code className="font-mono">20261207_02</code> no Supabase.
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-lg px-3 py-2 font-medium border ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {/* BLOCO 1: EMISSOR DE NOTA FISCAL (NFS-e) */}
            <div className="space-y-3">
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-sky-600" /> 1. Emissor de Nota Fiscal (NFS-e)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Provedor de NFS-e</label>
                  <select
                    value={nfseProvider}
                    onChange={(e) => setNfseProvider(e.target.value as any)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                  >
                    <option value="notaas">Emissor Nacional Integrado (MEI / Prefeituras — Recomendado)</option>
                    <option value="asaas">Asaas NFS-e (Unificado com cobranças)</option>
                    <option value="manual_mei">Emissor Nacional Manual (MEI via Gov.br)</option>
                    <option value="nuvem_fiscal">Nuvem Fiscal (Legado)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Regime Tributário</label>
                  <select
                    value={regime}
                    onChange={(e) => setRegime(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                  >
                    <option value="mei">MEI (Emissor Nacional nfse.gov.br)</option>
                    <option value="simples">Simples Nacional (ME / EPP)</option>
                    <option value="presumido">Lucro Presumido / Real</option>
                  </select>
                </div>
              </div>

              {(nfseProvider === 'notaas' || nfseProvider === 'nuvem_fiscal') && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Código Tributação Nacional (cTribNac)</label>
                      <input
                        type="text"
                        value={ctribNac}
                        onChange={(e) => setCtribNac(e.target.value)}
                        placeholder="140101"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Inscrição Municipal (opcional MEI)</label>
                      <input
                        type="text"
                        value={inscMunicipal}
                        onChange={(e) => setInscMunicipal(e.target.value)}
                        placeholder="Somente números"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Alíquota ISS (%)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={issRate}
                        onChange={(e) => setIssRate(e.target.value)}
                        placeholder="2"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  {nfseProvider === 'nuvem_fiscal' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Client ID (Legado)</label>
                      <input
                        type="text"
                        value={nfClientId}
                        onChange={(e) => setNfClientId(e.target.value)}
                        placeholder="Cole o Client ID"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Client Secret {nfClientSecretMasked ? `(salvo: ${nfClientSecretMasked})` : ''}
                      </label>
                      <input
                        type="password"
                        value={nfClientSecretInput}
                        onChange={(e) => setNfClientSecretInput(e.target.value)}
                        placeholder={nfClientSecretMasked ? 'Deixe em branco para manter' : 'Cole o Client Secret'}
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white font-mono"
                      />
                    </div>
                  </div>
                  )}

                  {/* Upload Certificado Digital A1 */}
                  <div className="pt-2 border-t border-sky-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">Certificado Digital e-CNPJ A1 (.pfx)</span>
                      {certUploadedAt && (
                        <span className="text-[11px] font-semibold text-emerald-700">
                          Certificado ativo {certValidUntil ? `(válido até ${certValidUntil.slice(0, 10)})` : ''}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="file"
                        accept=".pfx,.p12"
                        onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                        className="text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-1.5"
                      />
                      <input
                        type="password"
                        value={certPassword}
                        onChange={(e) => setCertPassword(e.target.value)}
                        placeholder="Senha do Certificado A1"
                        className="h-9 px-3 rounded-lg border border-slate-200 bg-white"
                      />
                      <button
                        type="button"
                        disabled={uploadingCert || !certFile}
                        onClick={handleUploadCert}
                        className="h-9 px-3 rounded-lg bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        {uploadingCert ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                        Enviar A1
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {nfseProvider === 'asaas' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Código Serviço Municipal</label>
                    <input
                      type="text"
                      value={serviceCode}
                      onChange={(e) => setServiceCode(e.target.value)}
                      placeholder="Ex: 14.01"
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Descrição do Serviço</label>
                    <input
                      type="text"
                      value={serviceName}
                      onChange={(e) => setServiceName(e.target.value)}
                      placeholder="Ex: Manutenção de Ar Condicionado"
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Alíquota ISS (%)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={issRate}
                      onChange={(e) => setIssRate(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 text-slate-900"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* BLOCO 2: GATEWAY DE PAGAMENTO ASAAS */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-sky-600" /> 2. Gateway de Pagamentos (Asaas — Baixa Automática)
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Ambiente Asaas</label>
                  <select
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as 'sandbox' | 'production')}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-900"
                  >
                    <option value="sandbox">Sandbox (Testes gratuitos)</option>
                    <option value="production">Produção (Cobrança e NFS-e reais)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Chave de API Asaas {apiKeyMasked ? `(salva: ${apiKeyMasked})` : ''}
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={apiKeyMasked ? 'Deixe em branco para manter a chave atual' : '$aact_...'}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-slate-900"
                  />
                </div>
              </div>

              <div className="bg-slate-50 rounded-lg p-3 space-y-2">
                <p className="font-semibold text-slate-700">Webhook de Baixa Automática (Asaas)</p>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={webhookUrl}
                    className="flex-1 h-8 px-2.5 rounded border border-slate-200 bg-white font-mono text-[11px] text-slate-700"
                  />
                  <button
                    type="button"
                    onClick={() => copyText('url', webhookUrl)}
                    className="h-8 px-2.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1"
                  >
                    {copiedField === 'url' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    URL
                  </button>
                </div>
                {webhookToken && (
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={webhookToken}
                      className="flex-1 h-8 px-2.5 rounded border border-slate-200 bg-white font-mono text-[11px] text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => copyText('token', webhookToken)}
                      className="h-8 px-2.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center gap-1"
                    >
                      {copiedField === 'token' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      Token
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium inline-flex items-center gap-1.5 transition"
              >
                {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {saving ? 'Salvando...' : 'Salvar Pagamentos & NFS-e'}
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  );
}
