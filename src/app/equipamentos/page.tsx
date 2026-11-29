'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import {
  AirVent,
  Search,
  BookOpen,
  Bot,
  Loader2,
  Zap,
  Droplets,
  AlertTriangle,
  X,
} from 'lucide-react';
import { ModelSearchAutocomplete, ModelSuggestion } from '@/components/equipment/ModelSearchAutocomplete';

function normalize(str: string): string {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export default function EquipamentosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [manufacturers, setManufacturers] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [selectedMfg, setSelectedMfg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadEquipments() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const [{ data: prof }, { data: r }] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', user.id).single(),
          supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
        ]);
        if (prof?.full_name) setUserName(prof.full_name);
        if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
      }

      const [{ data: mfgs }, { data: mdls }] = await Promise.all([
        supabase.from('manufacturers').select('id, name, slug').eq('active', true).order('name'),
        supabase
          .from('equipment_models')
          .select('*, manufacturers(name, slug), equipment_types(name)')
          .eq('active', true)
          .order('model_code', { ascending: true }),
      ]);

      setManufacturers(mfgs || []);
      setModels(mdls || []);
      setLoading(false);
    }
    loadEquipments();
  }, []);

  const filtered = models.filter((m) => {
    if (selectedMfg && m.manufacturer_id !== selectedMfg) return false;
    if (searchTerm.trim()) {
      const q = normalize(searchTerm);
      const matchCode = normalize(m.model_code).includes(q);
      const matchLine = normalize(m.line_name).includes(q);
      const matchIndoor = normalize(m.indoor_unit_code).includes(q);
      const matchOutdoor = normalize(m.outdoor_unit_code).includes(q);
      if (!matchCode && !matchLine && !matchIndoor && !matchOutdoor) return false;
    }
    return true;
  });

  function handleSelectFromAutocomplete(s: ModelSuggestion) {
    setSearchTerm(s.model_code);
    if (s.brand_slug) {
      const mfg = manufacturers.find((m) => m.slug === s.brand_slug);
      if (mfg) setSelectedMfg(mfg.id);
    }
  }

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Biblioteca Técnica de Equipamentos</h1>
          <p className="text-xs text-slate-500">
            Consulte especificações de modelos split, inverter, piso-teto, cassete, fluido refrigerante e tensão.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Fabricante</label>
              <select
                value={selectedMfg}
                onChange={(e) => setSelectedMfg(e.target.value)}
                className="w-full px-3 py-2.5 text-xs border border-slate-300 rounded-xl bg-white font-semibold text-slate-800"
              >
                <option value="">Todas as marcas ({manufacturers.length})</option>
                {manufacturers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Busca com auto-preenchimento de modelo ou linha
              </label>
              <ModelSearchAutocomplete
                placeholder="Comece a digitar (ex: S4-Q, AR12, VIX, GWC, WindFree...)"
                onSelect={handleSelectFromAutocomplete}
              />
            </div>
          </div>

          {searchTerm && (
            <div className="flex items-center gap-2 pt-1 text-xs text-slate-600">
              <span>Filtrando por: <strong>&ldquo;{searchTerm}&rdquo;</strong></span>
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-500 text-[11px] font-bold flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Limpar filtro
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando biblioteca de modelos...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <AirVent className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Nenhum modelo cadastrado para este filtro</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Você pode consultar os 101 manuais em PDF diretamente na biblioteca técnica.
            </p>
            <Link
              href="/manuais"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#091E3A] text-white text-xs font-bold"
            >
              <BookOpen className="w-4 h-4 text-sky-400" /> Ir para Manuais Técnicos
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((m) => (
              <div
                key={m.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-sky-300 transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#091E3A] text-white text-[11px] font-bold">
                      {m.manufacturers?.name}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold">
                      {m.equipment_types?.name || m.technology}
                    </span>
                  </div>

                  <h2 className="text-sm font-bold text-slate-900 font-mono tracking-tight">{m.model_code}</h2>
                  {m.line_name && <p className="text-xs text-slate-500">{m.line_name}</p>}

                  <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600">
                    {m.capacity_btu && (
                      <span className="px-2 py-1 rounded-lg bg-slate-100 font-semibold">
                        {m.capacity_btu.toLocaleString('pt-BR')} BTU/h
                      </span>
                    )}
                    {m.refrigerant_type && (
                      <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold inline-flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-cyan-600" /> {m.refrigerant_type}
                      </span>
                    )}
                    {m.voltage && (
                      <span className="px-2 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold inline-flex items-center gap-1">
                        <Zap className="w-3 h-3 text-amber-600" /> {m.voltage}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  <Link
                    href={`/manuais?q=${encodeURIComponent(m.model_code)}`}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition text-center"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Manual Técnico
                  </Link>
                  <Link
                    href={`/assistente?q=${encodeURIComponent(
                      `Tenho o aparelho ${m.manufacturers?.name || ''} modelo ${m.model_code} (${m.capacity_btu ? m.capacity_btu + ' BTUs' : ''}). Quais são as especificações de carga de gás, sensores NTC e erros dele?`
                    )}`}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition text-center"
                  >
                    <Bot className="w-3.5 h-3.5 text-sky-600" /> Consultar IA
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
