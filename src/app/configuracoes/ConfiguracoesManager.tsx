'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Save, Loader2, Check, Upload, Palette, Trash2, Copy, ExternalLink } from 'lucide-react';
import { OrganizationSettings } from '@/lib/organization';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { PaymentNfseConfigCard } from '@/components/payments/PaymentNfseConfigCard';

const COLOR_PRESETS = [
  { label: 'Azul Marinho', primary: '#0B2545', accent: '#0EA5E9' },
  { label: 'Verde Esmeralda', primary: '#064E3B', accent: '#10B981' },
  { label: 'Preto Executivo', primary: '#0F172A', accent: '#38BDF8' },
  { label: 'Roxo Tech', primary: '#3B0764', accent: '#A855F7' },
  { label: 'Laranja Energia', primary: '#7C2D12', accent: '#F97316' },
  { label: 'Vermelho Corp', primary: '#7F1D1D', accent: '#EF4444' },
];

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
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedPublicLink, setCopiedPublicLink] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const publicFormUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/manual/solicitar?empresa=${formData.slug || 'empresa'}`
      : `https://waarcondicionado.com.br/manual/solicitar?empresa=${formData.slug || 'empresa'}`;

  async function handleLogoUpload(file: File | null) {
    if (!file) return;
    setUploadingLogo(true);
    setSaveError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/manual/api/organization/logo', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setSaveError(data?.error || 'Erro ao enviar logo.');
      } else if (data.logoUrl) {
        setFormData((prev) => ({ ...prev, logo_url: data.logoUrl }));
        setSavedSnapshot((prev) => ({ ...prev, logo_url: data.logoUrl }));
        setSaveSuccess(true);
      }
    } catch {
      setSaveError('Erro de conexão ao enviar logo.');
    } finally {
      setUploadingLogo(false);
      if (logoInputRef.current) logoInputRef.current.value = '';
    }
  }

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

  const isServiceWarrantySegment =
    !formData.segment ||
    ['climatizacao', 'eletrica', 'energia_solar', 'facilities', 'servicos_gerais'].includes(formData.segment);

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
            {isServiceWarrantySegment
              ? 'Aplicadas automaticamente nas propostas comerciais, acompanhamento ao vivo e laudos PDF.'
              : 'Aplicadas automaticamente na sua página pública, relatórios de acompanhamento e cobranças PIX.'}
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
        {/* Seção 0: Identidade Visual White-Label (Logo & Cores) */}
        <section className="py-6 first:pt-2 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-sky-600" /> Identidade Visual (Marca)
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Personalize o logotipo e as cores da sua empresa no menu, propostas comerciais, portal do cliente e laudos PDF.
            </p>
          </div>

          <div className="lg:col-span-2 space-y-4">
            <div
              className="rounded-2xl p-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              style={{ backgroundColor: formData.primary_color || '#0B2545' }}
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="h-16 min-w-[64px] max-w-[160px] px-2 rounded-xl bg-white shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                  {formData.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formData.logo_url}
                      alt={formData.company_name}
                      className="h-14 w-auto max-w-[144px] object-contain"
                    />
                  ) : (
                    <span className="text-xs font-bold text-slate-400 px-2">SEU LOGO</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-base font-bold truncate">{formData.company_name || 'Sua Empresa'}</p>
                  {formData.trade_name && formData.trade_name !== formData.company_name && (
                    <p className="text-xs text-white/80 truncate">{formData.trade_name}</p>
                  )}
                  <p className="text-[11px] text-white/65 mt-0.5">
                    Prévia real do cabeçalho da sua marca
                  </p>
                </div>
              </div>
              <span
                className="text-xs font-bold px-3 py-1.5 rounded-full text-white shrink-0 self-start sm:self-center shadow-xs"
                style={{ backgroundColor: formData.accent_color || '#0EA5E9' }}
              >
                Botão Destaque
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleLogoUpload(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                disabled={uploadingLogo}
                onClick={() => logoInputRef.current?.click()}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition"
              >
                {uploadingLogo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                {uploadingLogo ? 'Enviando logo...' : formData.logo_url ? 'Trocar Logotipo' : 'Enviar Logotipo (PNG/JPG)'}
              </button>
              {formData.logo_url && (
                <button
                  type="button"
                  onClick={() => handleChange('logo_url', '')}
                  className="h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover logo
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Cor Primária (Cabeçalhos / Marca)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.primary_color || '#0B2545'}
                    onChange={(e) => handleChange('primary_color', e.target.value)}
                    className="h-9 w-12 rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={formData.primary_color || '#0B2545'}
                    onChange={(e) => handleChange('primary_color', e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Cor de Destaque (Botões / Selos)</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formData.accent_color || '#0EA5E9'}
                    onChange={(e) => handleChange('accent_color', e.target.value)}
                    className="h-9 w-12 rounded-lg border border-slate-200 cursor-pointer bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={formData.accent_color || '#0EA5E9'}
                    onChange={(e) => handleChange('accent_color', e.target.value)}
                    className={`${inputCls} font-mono`}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      primary_color: p.primary,
                      accent_color: p.accent,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-700"
                >
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: p.primary }} />
                  <span className="w-2.5 h-2.5 rounded-full -ml-2 border border-white" style={{ backgroundColor: p.accent }} />
                  {p.label}
                </button>
              ))}
            </div>

            {/* Link Público White-Label para Bio do Instagram / Facebook / WhatsApp */}
            <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-3.5 space-y-2">
              <p className="text-xs font-semibold text-sky-950">
                Seu Link Público (coloque na Bio do Instagram, Facebook e WhatsApp)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  readOnly
                  value={publicFormUrl}
                  className="flex-1 min-w-[200px] h-8 px-2.5 rounded-lg border border-sky-200 bg-white font-mono text-[11px] text-slate-700"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(publicFormUrl);
                      setCopiedPublicLink(true);
                      setTimeout(() => setCopiedPublicLink(false), 2000);
                    } catch {}
                  }}
                  className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {copiedPublicLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedPublicLink ? 'Copiado!' : 'Copiar Link'}
                </button>
                <a
                  href={publicFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-2.5 rounded-lg border border-sky-200 bg-white hover:bg-sky-50 text-sky-800 text-xs font-medium inline-flex items-center gap-1"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Abrir
                </a>
              </div>
            </div>
          </div>
        </section>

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

        {/* Seção 3: Cobrança PIX & Política / Garantia */}
        <section className="py-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {isServiceWarrantySegment ? 'PIX & Termo de Garantia' : 'PIX & Regras de Atendimento'}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isServiceWarrantySegment
                ? 'Chave PIX exibida nas cobranças e cláusula de garantia impressa nos laudos.'
                : 'Chave PIX para recebimentos com taxa zero e política opcional de reagendamento/cancelamento.'}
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
                placeholder="Ex: Nome da Empresa ou Titular"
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

            {isServiceWarrantySegment && (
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
            )}

            <div className="sm:col-span-2">
              <label htmlFor="cfg-warranty-terms" className={labelCls}>
                {isServiceWarrantySegment
                  ? 'Texto do Termo de Garantia'
                  : 'Política de Reagendamento / Cancelamento (opcional)'}
              </label>
              <textarea
                id="cfg-warranty-terms"
                value={formData.warranty_terms}
                onChange={(e) => handleChange('warranty_terms', e.target.value)}
                rows={3}
                placeholder={
                  isServiceWarrantySegment
                    ? 'Cláusula de garantia...'
                    : 'Ex: Reagendamentos devem ser avisados com 24h de antecedência.'
                }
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
