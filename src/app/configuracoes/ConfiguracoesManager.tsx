'use client';

import React, { useMemo, useState } from 'react';
import { Save, Loader2, Check } from 'lucide-react';
import { OrganizationSettings } from '@/lib/organization';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { PaymentNfseConfigCard } from '@/components/payments/PaymentNfseConfigCard';

interface ConfiguracoesManagerProps {
  initialSettings: OrganizationSettings;
}

export function ConfiguracoesManager({ initialSettings }: ConfiguracoesManagerProps) {
  const [savedSnapshot, setSavedSnapshot] = useState<OrganizationSettings>(initialSettings);
  const [formData, setFormData] = useState<OrganizationSettings>(initialSettings);
  const [regionsInput, setRegionsInput] = useState(
    (initialSettings.service_regions || []).join(', ')
  );
  const [savedRegions, setSavedRegions] = useState(
    (initialSettings.service_regions || []).join(', ')
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const isDirty = useMemo(
    () =>
      JSON.stringify(formData) !== JSON.stringify(savedSnapshot) ||
      regionsInput !== savedRegions,
    [formData, savedSnapshot, regionsInput, savedRegions]
  );

  function handleChange(field: keyof OrganizationSettings, value: any) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setSaveSuccess(false);
    setSaveError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    try {
      const regionsArray = regionsInput
        .split(',')
        .map((r) => r.trim())
        .filter(Boolean);

      const payload = {
        ...formData,
        service_regions: regionsArray,
      };

      const res = await fetch('/manual/api/organization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setSavedSnapshot(payload);
        setSavedRegions(regionsInput);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4500);
      } else {
        setSaveError(data.error || 'Erro ao salvar configurações.');
      }
    } catch {
      setSaveError('Erro de conexão ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  }

  const inputCls =
    'w-full h-9 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition';
  const labelCls = 'block text-xs font-medium text-slate-700 mb-1.5';

  return (
    <div className="max-w-5xl">
    <form onSubmit={handleSave} className="space-y-6">
      {/* Barra superior sticky estilo Stripe Settings */}
      <div className="sticky top-14 lg:top-12 z-10 bg-[#F8FAFC]/95 backdrop-blur-sm py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Configurações da Empresa
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Aplicadas automaticamente nas propostas comerciais, acompanhamento ao vivo e laudos PDF.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          {isDirty && !saveSuccess && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              Alterações não salvas
            </span>
          )}
          {saveSuccess && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check className="w-3.5 h-3.5" /> Salvo
            </span>
          )}
          <button
            type="submit"
            disabled={isSaving}
            className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {isSaving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      </div>

      {saveError && (
        <InlineAlert variant="error" onDismiss={() => setSaveError(null)}>
          {saveError}
        </InlineAlert>
      )}
      {saveSuccess && (
        <InlineAlert variant="success" onDismiss={() => setSaveSuccess(false)}>
          Configurações atualizadas. Todas as novas propostas e laudos já refletem estes dados.
        </InlineAlert>
      )}

      {/* Superfície plana dividida apenas por linhas sutis (2 colunas: descrição 1/3 + campos 2/3) */}
      <div className="divide-y divide-slate-200">
        {/* Seção 1: Identidade & Fiscal */}
        <section className="py-6 first:pt-2 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Identidade & Fiscal</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Nome exibido nos cabeçalhos, CNPJ e regiões de atuação da empresa.
            </p>
            <p className="text-[11px] font-mono text-slate-400 pt-1">
              ID: {formData.slug}
            </p>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-name" className={labelCls}>
                Nome de exibição <span className="text-rose-500">*</span>
              </label>
              <input
                id="cfg-name"
                type="text"
                value={formData.company_name}
                onChange={(e) => handleChange('company_name', e.target.value)}
                className={inputCls}
                required
              />
            </div>

            <div>
              <label htmlFor="cfg-trade" className={labelCls}>
                Razão social / Nome fantasia
              </label>
              <input
                id="cfg-trade"
                type="text"
                value={formData.trade_name}
                onChange={(e) => handleChange('trade_name', e.target.value)}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cfg-cnpj" className={labelCls}>
                CNPJ
              </label>
              <input
                id="cfg-cnpj"
                type="text"
                value={formData.cnpj}
                onChange={(e) => handleChange('cnpj', e.target.value)}
                placeholder="00.000.000/0001-00"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label htmlFor="cfg-city" className={labelCls}>
                  Cidade sede
                </label>
                <input
                  id="cfg-city"
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="cfg-state" className={labelCls}>
                  UF
                </label>
                <input
                  id="cfg-state"
                  type="text"
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value)}
                  maxLength={2}
                  className={`${inputCls} uppercase`}
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="cfg-regions" className={labelCls}>
                Cidades atendidas (separadas por vírgula)
              </label>
              <input
                id="cfg-regions"
                type="text"
                value={regionsInput}
                onChange={(e) => {
                  setRegionsInput(e.target.value);
                  setSaveSuccess(false);
                }}
                placeholder="Ex: Indaiatuba, Salto, Itu, Elias Fausto, Monte Mor"
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Seção 2: Contato & WhatsApp */}
        <section className="py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">Contato & WhatsApp</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Canais usados nos botões de atendimento ao cliente e envio de propostas.
            </p>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-wa" className={labelCls}>
                WhatsApp comercial (55 + DDD) <span className="text-rose-500">*</span>
              </label>
              <input
                id="cfg-wa"
                type="text"
                value={formData.whatsapp}
                onChange={(e) => handleChange('whatsapp', e.target.value)}
                placeholder="5519971011131"
                className={`${inputCls} font-mono`}
                required
              />
              <span className="text-[11px] text-slate-400 mt-1 block">
                Somente números, usado nos links diretos do WhatsApp.
              </span>
            </div>

            <div>
              <label htmlFor="cfg-phone" className={labelCls}>
                Telefone formatado (exibição)
              </label>
              <input
                id="cfg-phone"
                type="text"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="(19) 97101-1131"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cfg-email" className={labelCls}>
                E-mail de contato
              </label>
              <input
                id="cfg-email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="contato@empresa.com.br"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cfg-site" className={labelCls}>
                Website oficial
              </label>
              <input
                id="cfg-site"
                type="text"
                value={formData.website}
                onChange={(e) => handleChange('website', e.target.value)}
                placeholder="https://suaempresa.com.br"
                className={inputCls}
              />
            </div>
          </div>
        </section>

        {/* Seção 3: Cobrança PIX & Garantia */}
        <section className="py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">PIX & Termo de Garantia</h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Chave PIX exibida no bloco de pagamento das propostas e cláusula impressa nos laudos.
            </p>
          </div>

          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-pix" className={labelCls}>
                Chave PIX oficial
              </label>
              <input
                id="cfg-pix"
                type="text"
                value={formData.pix_key}
                onChange={(e) => handleChange('pix_key', e.target.value)}
                placeholder="CNPJ, celular, e-mail ou chave aleatória"
                className={`${inputCls} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="cfg-receiver" className={labelCls}>
                Titular / Favorecido
              </label>
              <input
                id="cfg-receiver"
                type="text"
                value={formData.pix_receiver}
                onChange={(e) => handleChange('pix_receiver', e.target.value)}
                placeholder="Ex: William Andrade Mata"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cfg-bank" className={labelCls}>
                Banco / Instituição
              </label>
              <input
                id="cfg-bank"
                type="text"
                value={formData.pix_bank}
                onChange={(e) => handleChange('pix_bank', e.target.value)}
                placeholder="Ex: Nubank / Itaú"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="cfg-warranty-days" className={labelCls}>
                Garantia padrão (dias)
              </label>
              <input
                id="cfg-warranty-days"
                type="number"
                value={formData.warranty_days}
                onChange={(e) => handleChange('warranty_days', Number(e.target.value))}
                min={30}
                max={730}
                className={inputCls}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="cfg-warranty-terms" className={labelCls}>
                Texto do Termo de Garantia
              </label>
              <textarea
                id="cfg-warranty-terms"
                value={formData.warranty_terms}
                onChange={(e) => handleChange('warranty_terms', e.target.value)}
                rows={3}
                className="w-full p-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 leading-relaxed"
              />
            </div>
          </div>
        </section>
      </div>
    </form>

    <PaymentNfseConfigCard />
    </div>
  );
}
