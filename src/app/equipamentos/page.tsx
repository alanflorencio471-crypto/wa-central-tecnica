'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserRole } from '@/modules/iam/types';
import { useActiveEquipment } from '@/lib/active-equipment';
import {
  AirVent,
  BookOpen,
  Bot,
  Loader2,
  Zap,
  Droplets,
  X,
  CheckCircle2,
} from 'lucide-react';
import { ModelSearchAutocomplete, ModelSuggestion } from '@/components/equipment/ModelSearchAutocomplete';

function normalize(str: string): string {
  return (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export default function EquipamentosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<UserRole>('technician');
  const [manufacturers, setManufacturers] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [models, setModels] = useState<any[]>([]);
  const [selectedMfg, setSelectedMfg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const { activeEquipment, setActiveEquipment } = useActiveEquipment();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q') || '';
    if (qParam) setSearchTerm(qParam);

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
        const metaRole = user.app_metadata?.role;
        setRole((metaRole === 'commercial' ? 'commercial' : r?.role || 'technician') as UserRole);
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
      <div className="space-y-4">
        <PageHeader
          title="Equipamentos & Especificações"
          description="Consulte especificações de modelos split, inverter, piso-teto, cassete, fluido refrigerante e tensão."
          metrics={
            !loading ? (
              <span className="text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                {filtered.length} {filtered.length === 1 ? 'modelo' : 'modelos'}
              </span>
            ) : null
          }
        />

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="eq-mfg" className="block text-[11px] font-medium text-slate-600 mb-1">
                Fabricante
              </label>
              <select
                id="eq-mfg"
                value={selectedMfg}
                onChange={(e) => setSelectedMfg(e.target.value)}
                className="w-full h-10 px-3 text-xs border border-slate-200 rounded-lg bg-white font-medium text-slate-800 focus:outline-none focus:border-sky-500"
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
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Buscar modelo ou linha
              </label>
              <ModelSearchAutocomplete
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Comece a digitar (ex: S4-Q, AR12, VIX, GWC, WindFree...)"
                onSelect={handleSelectFromAutocomplete}
              />
            </div>
          </div>

          {(searchTerm || selectedMfg) && (
            <div className="flex items-center gap-2 pt-1 text-xs text-slate-600">
              {searchTerm && (
                <span>
                  Filtrando por: <strong>&ldquo;{searchTerm}&rdquo;</strong>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedMfg('');
                }}
                className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-medium inline-flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Limpar filtros
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando modelos...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<AirVent className="w-5 h-5" />}
            title="Nenhum modelo encontrado para este filtro"
            description="Você pode consultar a biblioteca completa de manuais em PDF ou perguntar para a IA Técnica."
            action={
              <Link
                href="/manuais"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
              >
                <BookOpen className="w-3.5 h-3.5" /> Ir para Manuais Técnicos
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filtered.map((m) => {
              const isCurrent = activeEquipment?.model_code === m.model_code;
              return (
                <div
                  key={m.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                    isCurrent
                      ? 'bg-emerald-50/40 border-emerald-300 border-l-4 border-l-emerald-500'
                      : 'bg-white border-slate-200 border-l-4 border-l-sky-500 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-semibold">
                        {m.manufacturers?.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                        {m.equipment_types?.name || m.technology}
                      </span>
                    </div>

                    <h2 className="text-sm font-semibold text-slate-900 font-mono tracking-tight">
                      {m.model_code}
                    </h2>
                    {m.line_name && <p className="text-xs text-slate-500">{m.line_name}</p>}

                    <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-slate-600">
                      {m.capacity_btu && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 font-medium">
                          {m.capacity_btu.toLocaleString('pt-BR')} BTU/h
                        </span>
                      )}
                      {m.refrigerant_type && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium inline-flex items-center gap-1">
                          <Droplets className="w-3 h-3 text-emerald-600" /> {m.refrigerant_type}
                        </span>
                      )}
                      {m.voltage && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-medium inline-flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-600" /> {m.voltage}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                    <Link
                      href={`/manuais?q=${encodeURIComponent(m.model_code)}`}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium inline-flex items-center gap-1.5 transition"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Manual
                    </Link>
                    <Link
                      href={`/assistente?q=${encodeURIComponent(
                        `Quais os parâmetros técnicos e testes do modelo ${m.manufacturers?.name || ''} ${m.model_code}?`
                      )}&mfg=${m.manufacturer_id}`}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5 transition"
                    >
                      <Bot className="w-3.5 h-3.5 text-slate-500" /> IA
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveEquipment({
                          brand: m.manufacturers?.name || 'Marca',
                          brand_slug: m.manufacturers?.slug || '',
                          model_code: m.model_code,
                          capacity_btu: m.capacity_btu ? `${m.capacity_btu} BTUs` : undefined,
                          refrigerant: m.refrigerant_type || undefined,
                          voltage: m.voltage || undefined,
                        })
                      }
                      className={`ml-auto px-2.5 py-1.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 transition ${
                        isCurrent
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isCurrent ? 'Em atendimento' : 'Usar no atendimento'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
