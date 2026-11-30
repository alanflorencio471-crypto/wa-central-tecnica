'use client';

import React, { useState } from 'react';
import { 
  Building2, 
  Phone, 
  MapPin, 
  CreditCard, 
  ShieldCheck, 
  Save, 
  CheckCircle2, 
  Loader2, 
  Sparkles,
  Globe,
  Share2,
  AlertCircle
} from 'lucide-react';
import { OrganizationSettings } from '@/lib/organization';

interface Props {
  initialSettings: OrganizationSettings;
}

export function ConfiguracoesManager({ initialSettings }: Props) {
  const [formData, setFormData] = useState<OrganizationSettings>(initialSettings);
  const [regionsInput, setRegionsInput] = useState(
    (initialSettings.service_regions || []).join(', ')
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function handleChange(field: keyof OrganizationSettings, value: any) {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    const regions = regionsInput
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);

    const payload = {
      ...formData,
      service_regions: regions,
    };

    try {
      const res = await fetch('/manual/api/organization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        setSaveError(data.error || 'Erro ao salvar configurações.');
      }
    } catch (err: any) {
      setSaveError('Erro de conexão ao salvar configurações.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Banner SaaS / White-label */}
      <div className="bg-gradient-to-r from-[#0B2545] to-sky-900 rounded-3xl p-6 sm:p-7 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 text-xs font-bold border border-sky-400/30">
            <Sparkles className="w-3.5 h-3.5" /> Arquitetura Multi-Tenant / SaaS Ativa
          </div>
          <h2 className="text-xl sm:text-2xl font-black">Configurações da Empresa Prestadora</h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Personalize a identidade da sua empresa. Os dados abaixo são injetados automaticamente em todas as propostas comerciais, no rastreamento ao vivo do cliente e nos laudos fotográficos em PDF.
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-[11px] text-sky-200 block">Identificador da Organização:</span>
          <span className="font-mono text-xs bg-white/10 px-3 py-1 rounded-lg inline-block mt-0.5 font-bold">
            {formData.slug}
          </span>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-xs font-bold animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Configurações salvas com sucesso! Todas as propostas e laudos já refletem os novos dados.</span>
        </div>
      )}

      {saveError && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-800 text-xs font-medium">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>{saveError}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Bloco 1: Dados Institucionais & Fiscais */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200/80 space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="w-4 h-4 text-sky-600" />
            1. Dados Institucionais & Fiscais
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Nome da Empresa (Exibição)</label>
              <input
                type="text"
                value={formData.company_name}
                onChange={(e) => handleChange('company_name', e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Razão Social / Nome Fantasia Completo</label>
              <input
                type="text"
                value={formData.trade_name}
                onChange={(e) => handleChange('trade_name', e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">CNPJ</label>
              <input
                type="text"
                value={formData.cnpj}
                onChange={(e) => handleChange('cnpj', e.target.value)}
                placeholder="00.000.000/0001-00"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium font-mono"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Cidade Sede</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">UF (Estado)</label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => handleChange('state', e.target.value)}
                  maxLength={2}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium uppercase"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 uppercase mb-1">
                Regiões / Cidades Atendidas (separadas por vírgula)
              </label>
              <input
                type="text"
                value={regionsInput}
                onChange={(e) => setRegionsInput(e.target.value)}
                placeholder="Ex: Indaiatuba, Salto, Itu, Elias Fausto, Monte Mor"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium"
              />
            </div>
          </div>
        </div>

        {/* Bloco 2: Contato & Notificações WhatsApp */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200/80 space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
            <Phone className="w-4 h-4 text-emerald-600" />
            2. Contato & Notificações WhatsApp
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">WhatsApp Comercial (com DDD e 55)</label>
              <input
                type="text"
                value={formData.whatsapp}
                onChange={(e) => handleChange('whatsapp', e.target.value)}
                placeholder="5519971011131"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium font-mono"
                required
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Número utilizado para os botões diretos de atendimento ao cliente.</span>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Telefone Formatado (Exibição)</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                placeholder="(19) 97101-1131"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">E-mail de Contato</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="contato@empresa.com.br"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Website Oficial</label>
              <input
                type="text"
                value={formData.website}
                onChange={(e) => handleChange('website', e.target.value)}
                placeholder="https://suaempresa.com.br"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>
          </div>
        </div>

        {/* Bloco 3: Cobrança & Chave PIX (Exibido nas Propostas) */}
        <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200/80 space-y-4">
          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            3. Cobrança & Dados PIX (Propostas Comerciais)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Chave PIX Oficial</label>
              <input
                type="text"
                value={formData.pix_key}
                onChange={(e) => handleChange('pix_key', e.target.value)}
                placeholder="Chave CNPJ, Celular, E-mail ou Aleatória"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Nome do Titular / Favorecido</label>
              <input
                type="text"
                value={formData.pix_receiver}
                onChange={(e) => handleChange('pix_receiver', e.target.value)}
                placeholder="Ex: William Andrade Mata"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Banco / Instituição</label>
              <input
                type="text"
                value={formData.pix_bank}
                onChange={(e) => handleChange('pix_bank', e.target.value)}
                placeholder="Ex: Nubank / Itaú"
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Prazo Padrão de Garantia Técnica (Dias)</label>
              <input
                type="number"
                value={formData.warranty_days}
                onChange={(e) => handleChange('warranty_days', Number(e.target.value))}
                min={30}
                max={730}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">Padrão legal e fabricante: 90 dias.</span>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 uppercase mb-1">Texto Contratual do Termo de Garantia</label>
              <textarea
                value={formData.warranty_terms}
                onChange={(e) => handleChange('warranty_terms', e.target.value)}
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium leading-relaxed"
              />
            </div>
          </div>
        </div>

        {/* Botão de Salvar */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="py-3 px-6 rounded-2xl bg-[#0B2545] hover:bg-[#102F59] text-white font-bold text-sm shadow-lg shadow-slate-900/20 transition flex items-center gap-2 cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Salvando Alterações...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-sky-400" /> Salvar Configurações da Empresa
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
