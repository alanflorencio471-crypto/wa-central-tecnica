'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  ArrowLeft,
  Loader2,
  Sparkles,
  BookOpen,
  AlertTriangle,
  AirVent,
  Zap,
  Droplets,
  Search,
  ExternalLink,
  Bot,
  CheckCircle2,
  FileText,
  Wrench,
} from 'lucide-react';
import { ModelSearchAutocomplete, ModelSuggestion } from '@/components/equipment/ModelSearchAutocomplete';

interface LoadedEquipment {
  brand: string;
  brand_slug?: string;
  model_code: string;
  indoor_model?: string | null;
  outdoor_model?: string | null;
  equipment_type?: string;
  capacity_btu?: string;
  technology?: string;
  refrigerant?: string;
  gas_charge?: string | null;
  voltage?: string;
  current?: string | null;
  efficiency?: string | null;
  matched_document?: {
    id: string;
    name: string;
    document_type?: string;
    storage_path?: string;
  } | null;
  key_pages?: { page_number: number; section_title: string }[];
}

export default function ScannerPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [equipment, setEquipment] = useState<LoadedEquipment | null>(null);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setMimeType(file.type || 'image/jpeg');
    setEquipment(null);
    setAnalysisText(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    if (!preview || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/manual/api/ai/scan-label', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: preview, mimeType }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setEquipment(data.equipment || null);
        setAnalysisText(data.analysis || null);
      }
    } catch {
      setError('Falha de conexão ao enviar imagem. Verifique a internet e tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectModelFromAutocomplete(suggestion: ModelSuggestion) {
    setLookupLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/manual/api/equipment/lookup?code=${encodeURIComponent(suggestion.model_code)}&brand=${encodeURIComponent(suggestion.brand || '')}`
      );
      const data = await res.json();

      if (data.error) {
        setError(data.error);
      } else if (data.equipment) {
        setEquipment(data.equipment);
        setAnalysisText(
          `Equipamento ${data.equipment.brand} ${data.equipment.model_code} carregado com sucesso através da busca rápida por código.`
        );
      }
    } catch {
      setError('Falha ao carregar detalhes do equipamento.');
    } finally {
      setLookupLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col pb-12">
      {/* Header */}
      <header className="bg-[#091E3A] text-white px-4 py-3.5 flex items-center justify-between shadow-md sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-sky-400" />
            <div>
              <h1 className="text-sm font-bold leading-tight">Identificação de Equipamento & Scanner</h1>
              <p className="text-[11px] text-sky-300">Carregamento instantâneo por foto da etiqueta ou código</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto p-4 space-y-4">
        {/* Bloco 1: Busca Rápida por Código com Autocomplete */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
              <Search className="w-4 h-4 text-sky-600" />
              <span>Busca Rápida por Código (com Auto-preenchimento)</span>
            </div>
            {lookupLoading && (
              <span className="text-[11px] font-semibold text-sky-600 flex items-center gap-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando...
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Comece a digitar qualquer parte do código (ex: <code className="text-sky-700 bg-sky-50 px-1 py-0.5 rounded font-mono">S4-Q09</code>, <code className="text-sky-700 bg-sky-50 px-1 py-0.5 rounded font-mono">AR12</code>, <code className="text-sky-700 bg-sky-50 px-1 py-0.5 rounded font-mono">RR58</code>, <code className="text-sky-700 bg-sky-50 px-1 py-0.5 rounded font-mono">GWC</code>) para auto-completar:
          </p>
          <ModelSearchAutocomplete onSelect={handleSelectModelFromAutocomplete} />
        </div>

        {/* Divisor Visual */}
        <div className="flex items-center gap-3 my-1">
          <div className="flex-1 h-px bg-slate-200"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">OU TIRE UMA FOTO</span>
          <div className="flex-1 h-px bg-slate-200"></div>
        </div>

        {/* Bloco 2: Scanner de Foto da Etiqueta Técnica / Inmetro */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
            <Camera className="w-4 h-4 text-sky-600" />
            <span>Foto da Etiqueta Lateral / Selo ENCE Inmetro</span>
          </div>
          <p className="text-xs text-slate-500">
            Fotografe a etiqueta técnica de identificação do aparelho. A IA reconhecerá o modelo, fluido e tensão e carregará o equipamento automaticamente no sistema.
          </p>

          <label className="block w-full cursor-pointer border-2 border-dashed border-sky-300 hover:border-sky-500 bg-sky-50/50 rounded-2xl p-6 text-center transition">
            <Camera className="w-8 h-8 text-sky-600 mx-auto mb-2" />
            <span className="text-xs font-bold text-sky-900 block">
              Tirar Foto ou Escolher Imagem da Etiqueta
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Abre a câmera no celular ou seleciona da galeria
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {preview && (
            <div className="space-y-3">
              <img
                src={preview}
                alt="Prévia da etiqueta"
                className="w-full max-h-64 object-contain rounded-xl border border-slate-200 bg-slate-900"
              />
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Analisando etiqueta e localizando manual...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Identificar e Carregar Equipamento
                  </>
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold p-3 rounded-xl flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Bloco 3: CARD DO EQUIPAMENTO CARREGADO (Destaque Principal) */}
        {equipment && (
          <div className="bg-white rounded-2xl border-2 border-sky-500 p-5 shadow-lg space-y-4 transition-all">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 bg-sky-100 text-sky-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                    {equipment.brand}
                  </span>
                  {equipment.technology && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                      {equipment.technology}
                    </span>
                  )}
                  {equipment.efficiency && (
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                      {equipment.efficiency}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-black text-slate-900 mt-1 font-mono tracking-tight">
                  {equipment.model_code}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {equipment.equipment_type || 'Equipamento de Ar-Condicionado'}
                </p>
              </div>

              <div className="p-2.5 bg-sky-50 rounded-xl text-sky-600 shrink-0">
                <AirVent className="w-6 h-6" />
              </div>
            </div>

            {/* Grid de Especificações Críticas */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  <AirVent className="w-3 h-3 text-sky-500" /> Capacidade
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {equipment.capacity_btu || 'Multicapacidade'}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  <Droplets className="w-3 h-3 text-cyan-500" /> Fluido & Carga
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {equipment.refrigerant || 'R-410A / R-32'}
                  {equipment.gas_charge ? ` (${equipment.gas_charge})` : ''}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 col-span-2 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  <Zap className="w-3 h-3 text-amber-500" /> Alimentação
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {equipment.voltage || '220V'}
                  {equipment.current ? ` • ${equipment.current}` : ''}
                </div>
              </div>
            </div>

            {/* Unidades Interna / Externa se existirem */}
            {(equipment.indoor_model || equipment.outdoor_model) && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs space-y-1">
                {equipment.indoor_model && (
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="text-slate-400 font-semibold text-[11px]">Unid. Interna (Evaporadora):</span>
                    <span className="font-mono font-bold">{equipment.indoor_model}</span>
                  </div>
                )}
                {equipment.outdoor_model && (
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="text-slate-400 font-semibold text-[11px]">Unid. Externa (Condensadora):</span>
                    <span className="font-mono font-bold">{equipment.outdoor_model}</span>
                  </div>
                )}
              </div>
            )}

            {/* Manual Vinculado Encontrado */}
            {equipment.matched_document && (
              <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-sky-800 uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Manual Oficial Encontrado
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {equipment.matched_document.name}
                  </div>
                </div>
                <Link
                  href={`/manuais?doc=${equipment.matched_document.id}`}
                  className="shrink-0 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Abrir PDF
                </Link>
              </div>
            )}

            {/* Botões de Ação Direta no Equipamento */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <Link
                href={
                  equipment.matched_document
                    ? `/manuais?doc=${equipment.matched_document.id}`
                    : `/manuais?q=${encodeURIComponent(equipment.brand)}`
                }
                className="py-2.5 px-3 rounded-xl bg-[#091E3A] hover:bg-[#0c2a52] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Manual do Modelo</span>
              </Link>

              <Link
                href={`/assistente?q=${encodeURIComponent(
                  `Tenho um aparelho ${equipment.brand} modelo ${equipment.model_code} (${equipment.capacity_btu || ''}). Quais são os dados de carga de gás, sensores e erros dele?`
                )}`}
                className="py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
              >
                <Bot className="w-3.5 h-3.5 text-sky-200" />
                <span>Consultar IA</span>
              </Link>

              <Link
                href={
                  equipment.brand_slug
                    ? `/erros?marca=${equipment.brand_slug}`
                    : `/erros?q=${encodeURIComponent(equipment.brand)}`
                }
                className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-slate-950" />
                <span>Códigos de Erro</span>
              </Link>
            </div>
          </div>
        )}

        {/* Laudo Técnico da Foto / IA */}
        {analysisText && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Laudo Técnico da Identificação</span>
            </h3>
            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100 font-sans">
              {analysisText}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
