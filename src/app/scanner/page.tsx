'use client';

import { useState, useEffect } from 'react';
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
  RefreshCw,
  X,
  History,
} from 'lucide-react';
import { ModelSearchAutocomplete, ModelSuggestion } from '@/components/equipment/ModelSearchAutocomplete';
import { useActiveEquipment, ActiveEquipment } from '@/lib/active-equipment';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { UserRole } from '@/modules/iam/types';

export default function ScannerPage() {
  const { activeEquipment, setActiveEquipment, clearActiveEquipment, isLoaded } = useActiveEquipment();
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<UserRole>('technician');

  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isChangingMachine, setIsChangingMachine] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: prof }, { data: r }] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', user.id).single(),
        supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
      ]);
      if (prof?.full_name) setUserName(prof.full_name);
      const metaRole = user.user_metadata?.role;
      setRole((metaRole === 'commercial' ? 'commercial' : r?.role || 'technician') as UserRole);
    }
    loadUser();
  }, []);

  // Se não há equipamento ativo, garante que o formulário de foto/busca fique aberto
  useEffect(() => {
    if (isLoaded && !activeEquipment) {
      setIsChangingMachine(true);
    }
  }, [isLoaded, activeEquipment]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setMimeType(file.type || 'image/jpeg');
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
      } else if (data.equipment) {
        // Salva persistentemente no contexto global e localStorage
        const newEq: ActiveEquipment = {
          ...data.equipment,
          analysis_text: data.analysis || null,
        };
        setActiveEquipment(newEq);
        setIsChangingMachine(false);
        setPreview(null);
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
        const newEq: ActiveEquipment = {
          ...data.equipment,
          analysis_text: `Equipamento ${data.equipment.brand} ${data.equipment.model_code} carregado através da busca rápida por código.`,
        };
        setActiveEquipment(newEq);
        setIsChangingMachine(false);
      }
    } catch {
      setError('Falha ao carregar detalhes do equipamento.');
    } finally {
      setLookupLoading(false);
    }
  }

  function handleClearCurrentMachine() {
    clearActiveEquipment();
    setPreview(null);
    setError(null);
    setIsChangingMachine(true);
  }

  return (
    <AppShell userName={userName} role={role}>
      <div className="max-w-3xl space-y-5">
        <PageHeader
          title="Ler Etiqueta & Identificar Equipamento"
          description="Identifique rapidamente o aparelho por foto da etiqueta/selo ENCE ou buscando o código."
          actions={
            activeEquipment ? (
              <button
                type="button"
                onClick={handleClearCurrentMachine}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Encerrar contexto
              </button>
            ) : null
          }
        />

      <div className="space-y-4">
        {/* Banner de Máquina em Atendimento Ativo (Preservada) */}
        {activeEquipment && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">
                  Atendimento em Andamento (Preservado)
                </span>
                <span className="text-xs font-bold text-slate-800 font-mono truncate block">
                  {activeEquipment.brand} • {activeEquipment.model_code} {activeEquipment.capacity_btu ? `(${activeEquipment.capacity_btu})` : ''}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsChangingMachine((prev) => !prev)}
                className="px-3 py-1.5 bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-900 rounded-xl text-xs font-bold transition flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{isChangingMachine ? 'Ocultar Leitor' : 'Ler Outro'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearCurrentMachine}
                title="Encerrar atendimento desta máquina"
                className="p-1.5 hover:bg-red-100 text-slate-400 hover:text-red-600 rounded-lg transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Card do Equipamento Carregado (Permanece sempre visível se houver máquina ativa) */}
        {activeEquipment && (
          <div className="bg-white rounded-2xl border-2 border-sky-500 p-5 shadow-lg space-y-4 transition-all">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 bg-sky-100 text-sky-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                    {activeEquipment.brand}
                  </span>
                  {activeEquipment.technology && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                      {activeEquipment.technology}
                    </span>
                  )}
                  {activeEquipment.efficiency && (
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold text-[10px] uppercase rounded-md tracking-wider">
                      {activeEquipment.efficiency}
                    </span>
                  )}
                </div>
                <h2 className="text-lg font-black text-slate-900 mt-1 font-mono tracking-tight">
                  {activeEquipment.model_code}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {activeEquipment.equipment_type || 'Equipamento de Ar-Condicionado'}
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
                  {activeEquipment.capacity_btu || 'Multicapacidade'}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  <Droplets className="w-3 h-3 text-cyan-500" /> Fluido & Carga
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {activeEquipment.refrigerant || 'R-410A / R-32'}
                  {activeEquipment.gas_charge ? ` (${activeEquipment.gas_charge})` : ''}
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 col-span-2 sm:col-span-1">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">
                  <Zap className="w-3 h-3 text-amber-500" /> Alimentação
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">
                  {activeEquipment.voltage || '220V'}
                  {activeEquipment.current ? ` • ${activeEquipment.current}` : ''}
                </div>
              </div>
            </div>

            {/* Unidades Interna / Externa se existirem */}
            {(activeEquipment.indoor_model || activeEquipment.outdoor_model) && (
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-xs space-y-1">
                {activeEquipment.indoor_model && (
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="text-slate-400 font-semibold text-[11px]">Unid. Interna (Evaporadora):</span>
                    <span className="font-mono font-bold">{activeEquipment.indoor_model}</span>
                  </div>
                )}
                {activeEquipment.outdoor_model && (
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="text-slate-400 font-semibold text-[11px]">Unid. Externa (Condensadora):</span>
                    <span className="font-mono font-bold">{activeEquipment.outdoor_model}</span>
                  </div>
                )}
              </div>
            )}

            {/* Manual Vinculado Encontrado */}
            {activeEquipment.matched_document && (
              <div className="bg-sky-50/70 border border-sky-100 rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-bold text-sky-800 uppercase tracking-wider">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Manual Oficial Encontrado
                  </div>
                  <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {activeEquipment.matched_document.name}
                  </div>
                </div>
                <Link
                  href={`/manuais?doc=${activeEquipment.matched_document.id}`}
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
                  activeEquipment.matched_document
                    ? `/manuais?doc=${activeEquipment.matched_document.id}`
                    : `/manuais?q=${encodeURIComponent(activeEquipment.brand)}`
                }
                className="py-2.5 px-3 rounded-xl bg-[#091E3A] hover:bg-[#0c2a52] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                <span>Manual do Modelo</span>
              </Link>

              <Link
                href={`/assistente?q=${encodeURIComponent(
                  `Estou atendendo o aparelho ${activeEquipment.brand} modelo ${activeEquipment.model_code} (${activeEquipment.capacity_btu || ''}). Quais são as especificações e procedimentos técnicos dele?`
                )}`}
                className="py-2.5 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition text-center shadow-sm"
              >
                <Bot className="w-3.5 h-3.5 text-sky-200" />
                <span>Consultar IA</span>
              </Link>

              <Link
                href={
                  activeEquipment.brand_slug
                    ? `/erros?marca=${activeEquipment.brand_slug}`
                    : `/erros?q=${encodeURIComponent(activeEquipment.brand)}`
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
        {activeEquipment?.analysis_text && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-slate-500" />
              <span>Laudo Técnico da Identificação</span>
            </h3>
            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100 font-sans">
              {activeEquipment.analysis_text}
            </div>
          </div>
        )}

        {/* Seção de Entrada (Busca e Câmera) — Exibida quando não há equipamento ou quando clicado em 'Ler Outro' */}
        {(!activeEquipment || isChangingMachine) && (
          <div className="space-y-4 pt-2">
            {activeEquipment && (
              <div className="flex items-center justify-between bg-slate-200/70 px-4 py-2 rounded-xl text-xs font-bold text-slate-700">
                <span>Escanear novo aparelho ou trocar modelo:</span>
                <button
                  type="button"
                  onClick={() => setIsChangingMachine(false)}
                  className="text-slate-500 hover:text-slate-800 text-[11px]"
                >
                  Cancelar
                </button>
              </div>
            )}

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
          </div>
        )}
      </div>
      </div>
    </AppShell>
  );
}
