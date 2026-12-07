'use client';

import { useEffect, useState } from 'react';
import { CreditCard, FileCheck2, Copy, Check, Loader2, Save, ShieldCheck } from 'lucide-react';

export function PaymentNfseConfigCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [migrationPending, setMigrationPending] = useState(false);
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [apiKeyMasked, setApiKeyMasked] = useState('');
  const [webhookToken, setWebhookToken] = useState('');
  const [serviceCode, setServiceCode] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [issRate, setIssRate] = useState('2');
  const [autoIssue, setAutoIssue] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/manual/api/webhooks/asaas`
      : 'https://waarcondicionado.com.br/manual/api/webhooks/asaas';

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
        setFeedback({
          type: 'ok',
          text: 'Integração de Pagamentos & NFS-e (Asaas) salva com sucesso!',
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Erro de conexão ao salvar.' });
    } finally {
      setSaving(false);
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
          <h2 className="text-sm font-semibold text-slate-900">Pagamentos & NFS-e (Asaas)</h2>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          Conecte a conta Asaas desta empresa para gerar cobranças (PIX, Boleto, Cartão) com baixa automática e emitir Nota Fiscal de Serviço (NFS-e) direto pelo Financeiro.
        </p>
        <div className="pt-1">
          {configured ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Conectado ({environment === 'production' ? 'Produção' : 'Sandbox'})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Aguardando chave de API
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
        {loading ? (
          <div className="py-6 flex items-center justify-center gap-2 text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" /> Carregando configuração...
          </div>
        ) : (
          <>
            {migrationPending && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-900">
                Rode a migration <code className="font-mono">20261207_01_payments_and_nfse.sql</code> no Supabase para ativar o salvamento.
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

            <div className="pt-2 border-t border-slate-100 space-y-3">
              <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                <FileCheck2 className="w-3.5 h-3.5 text-sky-600" /> Dados fiscais padrão para NFS-e
              </p>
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
            </div>

            <div className="pt-2 border-t border-slate-100 bg-slate-50 rounded-lg p-3 space-y-2">
              <p className="font-semibold text-slate-700">Webhook de Baixa Automática (cole no painel do Asaas)</p>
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
