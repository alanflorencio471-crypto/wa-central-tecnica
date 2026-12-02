'use client';

import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Loader2, RotateCcw, Save } from 'lucide-react';
import { DEFAULT_PRICING, PricingTable } from '@/lib/pricing';

interface FieldDef {
  key: keyof PricingTable;
  label: string;
  unit?: string;
}

const GROUPS: { title: string; subtitle: string; fields: FieldDef[] }[] = [
  {
    title: '1. Mão de Obra — Instalação Split',
    subtitle: 'Inclui furo padrão, dreno, acabamento e vácuo digital',
    fields: [
      { key: 'labor_9k_12k_no_infra', label: 'Instalação 9.000 / 12.000 BTUs (Sem Infra)' },
      { key: 'labor_18k_24k_no_infra', label: 'Instalação 18.000 / 24.000 BTUs (Sem Infra)' },
      { key: 'labor_9k_12k_with_infra', label: 'Instalação 9.000 / 12.000 BTUs (Com Infra Pronta)' },
      { key: 'labor_18k_24k_with_infra', label: 'Instalação 18.000 / 24.000 BTUs (Com Infra Pronta)' },
    ],
  },
  {
    title: '2. Materiais Frigorígenos & Base da Condensadora',
    subtitle: 'Cobre, isolamento blindado, cabo PP de interligação e suportes',
    fields: [
      { key: 'piping_9k_12k_per_meter', label: 'Tubulação + Isolamento + Cabo PP (1/4 e 3/8)', unit: 'por metro' },
      { key: 'piping_18k_24k_per_meter', label: 'Tubulação + Isolamento + Cabo PP (1/4 e 1/2)', unit: 'por metro' },
      { key: 'support_wall_9k_12k', label: 'Suporte Parede Mão Francesa + Coxins (9k/12k)' },
      { key: 'support_wall_18k_24k', label: 'Suporte Parede Reforçado 60cm + Coxins (18k/24k)' },
      { key: 'support_floor', label: 'Base de Piso / Laje + Coxins Antivibração' },
    ],
  },
  {
    title: '3. Parte Elétrica Dedicada (Separada)',
    subtitle: 'Cabos, eletroduto, disjuntor, tomada, terminais e mão de obra',
    fields: [
      { key: 'electrical_labor', label: 'Mão de Obra Elétrica Dedicada (Ligação no Quadro)' },
      { key: 'electrical_cable_9k_12k_per_meter', label: 'Cabo Flexível 3x2,5mm (9k/12k)', unit: 'por metro' },
      { key: 'electrical_cable_18k_24k_per_meter', label: 'Cabo Flexível 3x4,0mm (18k/24k)', unit: 'por metro' },
      { key: 'electrical_conduit_per_meter', label: 'Eletroduto / Conduíte 3/4" (Corrugado ou PVC)', unit: 'por metro' },
      { key: 'electrical_breaker_din', label: 'Disjuntor DIN Bipolar (16A / 20A / 25A)' },
      { key: 'electrical_breaker_box', label: 'Caixa de Sobrepor p/ Disjuntor + Barramento' },
      { key: 'electrical_outlet_20a', label: 'Tomada 20A / Conjunto Caixa + Plugue' },
      { key: 'electrical_terminals_kit', label: 'Kit Terminais, Fita Isolante 3M e Abraçadeiras' },
    ],
  },
  {
    title: '4. Outros Serviços & Extras',
    subtitle: 'Higienização, manutenção, obra, bomba de dreno e adicionais',
    fields: [
      { key: 'cleaning_split', label: 'Higienização e Limpeza Bactericida' },
      { key: 'gas_charge', label: 'Carga e Balanceamento de Gás R410A / R32' },
      { key: 'drain_pump', label: 'Bomba de Remoção de Dreno' },
      { key: 'high_ladder', label: 'Adicional Trabalho em Altura (Escada Alta)' },
      { key: 'uninstall', label: 'Desinstalação com Recolhimento de Gás' },
      { key: 'trunking_per_meter', label: 'Canaleta PVC Acabamento Aparente', unit: 'por metro' },
      { key: 'diagnostic_visit', label: 'Visita Técnica e Diagnóstico' },
      { key: 'infra_rough_in', label: 'Infraestrutura Frigorígena em Obra' },
      { key: 'pmoc_monthly', label: 'Contrato Mensal PMOC (por equipamento)' },
    ],
  },
];

export default function PricingManager({ initialPricing }: { initialPricing: PricingTable }) {
  const [pricing, setPricing] = useState<PricingTable>(initialPricing);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function setField(key: keyof PricingTable, raw: string) {
    const val = Math.max(0, Number(raw) || 0);
    setPricing((prev) => ({ ...prev, [key]: val }));
    setSavedMsg(null);
  }

  async function handleSave() {
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    try {
      const res = await fetch('/manual/api/pricing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pricing }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar tabela.');
      setPricing(json.pricing);
      setSavedMsg('Tabela de preços salva! Todos os novos orçamentos já usam estes valores.');
    } catch (e: any) {
      setErrorMsg(e.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      {savedMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {savedMsg}
        </div>
      )}
      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {GROUPS.map((g) => {
          const isCollapsed = Boolean(collapsed[g.title]);
          return (
            <div key={g.title} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setCollapsed((prev) => ({ ...prev, [g.title]: !isCollapsed }))}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left bg-slate-50/70 hover:bg-slate-100/70 border-b border-slate-100 transition"
              >
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{g.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{g.subtitle}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 shrink-0">
                  {isCollapsed ? (
                    <>
                      <span>Maximizar</span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  ) : (
                    <>
                      <span>Minimizar</span>
                      <ChevronDown className="w-4 h-4" />
                    </>
                  )}
                </span>
              </button>
              {!isCollapsed && (
                <div className="p-5 space-y-3">
                  {g.fields.map((f) => (
                    <div key={f.key} className="flex items-center justify-between gap-3">
                      <label className="text-xs font-medium text-slate-700">
                        {f.label}
                        {f.unit && <span className="text-[11px] text-slate-400 ml-1">({f.unit})</span>}
                      </label>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-slate-400 font-semibold">R$</span>
                        <input
                          type="number"
                          min="0"
                          step="5"
                          value={pricing[f.key]}
                          onChange={(e) => setField(f.key, e.target.value)}
                          className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-slate-900 text-right focus:outline-none focus:border-sky-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <button
          type="button"
          onClick={() => {
            setPricing({ ...DEFAULT_PRICING });
            setSavedMsg(null);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Restaurar Padrão de Mercado
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-sm transition disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar Tabela de Preços
        </button>
      </div>
    </div>
  );
}
