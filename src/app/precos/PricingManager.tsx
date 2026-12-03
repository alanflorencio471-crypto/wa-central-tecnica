'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, RotateCcw, Save } from 'lucide-react';
import { DEFAULT_PRICING, PricingTable } from '@/lib/pricing';
import { InlineAlert } from '@/components/ui/InlineAlert';

interface FieldDef {
  key: keyof PricingTable;
  label: string;
  unit?: string;
}

const GROUPS: { id: string; title: string; subtitle: string; fields: FieldDef[] }[] = [
  {
    id: 'labor',
    title: 'Mão de Obra — Instalação Split',
    subtitle: 'Inclui furo padrão, dreno, acabamento e vácuo digital',
    fields: [
      { key: 'labor_9k_12k_no_infra', label: 'Instalação 9.000 / 12.000 BTUs (Sem Infra)' },
      { key: 'labor_18k_24k_no_infra', label: 'Instalação 18.000 / 24.000 BTUs (Sem Infra)' },
      { key: 'labor_9k_12k_with_infra', label: 'Instalação 9.000 / 12.000 BTUs (Com Infra Pronta)' },
      { key: 'labor_18k_24k_with_infra', label: 'Instalação 18.000 / 24.000 BTUs (Com Infra Pronta)' },
    ],
  },
  {
    id: 'materials',
    title: 'Materiais Frigorígenos & Base da Condensadora',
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
    id: 'electrical',
    title: 'Parte Elétrica Dedicada (Separada)',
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
    id: 'extras',
    title: 'Outros Serviços & Extras',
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
  const [savedSnapshot, setSavedSnapshot] = useState<PricingTable>(initialPricing);
  const [pricing, setPricing] = useState<PricingTable>(initialPricing);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(pricing) !== JSON.stringify(savedSnapshot),
    [pricing, savedSnapshot]
  );

  function setField(key: keyof PricingTable, raw: string) {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    setPricing((prev) => ({ ...prev, [key]: parsed }));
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
      setSavedSnapshot(json.pricing);
      setSavedMsg('Tabela de preços salva. Os novos orçamentos já utilizam estes valores.');
    } catch (e: any) {
      setErrorMsg(e.message || 'Não foi possível salvar a tabela de preços.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-4">
      {/* Barra de ações sticky com destaque quando há alterações */}
      <div
        className={`sticky top-14 lg:top-12 z-10 backdrop-blur-sm border rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition ${
          isDirty
            ? 'bg-amber-50/95 border-amber-300'
            : 'bg-white/95 border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2 text-xs">
          {isDirty ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 font-semibold">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Você tem alterações não salvas
            </span>
          ) : (
            <span className="text-slate-500">Todos os 26 preços base estão sincronizados.</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restaurar padrão
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 text-xs">
              <span className="text-amber-900 font-medium">Substituir os 26 itens?</span>
              <button
                type="button"
                onClick={() => {
                  setPricing({ ...DEFAULT_PRICING });
                  setConfirmReset(false);
                  setSavedMsg(null);
                }}
                className="px-2 py-1 rounded bg-slate-900 text-white font-medium"
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-1 rounded text-slate-600 hover:bg-white"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition disabled:opacity-50 ${
              isDirty ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-slate-800'
            }`}
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saving ? 'Salvando...' : 'Salvar Tabela'}
          </button>
        </div>
      </div>

      {savedMsg && (
        <InlineAlert variant="success" onDismiss={() => setSavedMsg(null)}>
          {savedMsg}
        </InlineAlert>
      )}
      {errorMsg && (
        <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
          {errorMsg}
        </InlineAlert>
      )}

      {/* Grupos em coluna única organizada */}
      <div className="space-y-3">
        {GROUPS.map((g) => {
          const isCollapsed = Boolean(collapsed[g.id]);
          return (
            <section key={g.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setCollapsed((prev) => ({ ...prev, [g.id]: !isCollapsed }))}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition"
              >
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900">{g.title}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">{g.subtitle}</p>
                </div>
                <span className="text-slate-400 shrink-0">
                  {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {!isCollapsed && (
                <div className="border-t border-slate-100 divide-y divide-slate-100">
                  {g.fields.map((f) => {
                    const inputId = `price-${f.key}`;
                    return (
                      <div
                        key={f.key}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/50 transition"
                      >
                        <label htmlFor={inputId} className="text-xs font-medium text-slate-700 cursor-pointer">
                          {f.label}
                          {f.unit && <span className="text-[11px] text-slate-400 ml-1">({f.unit})</span>}
                        </label>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-xs text-slate-400 font-medium">R$</span>
                          <input
                            id={inputId}
                            type="number"
                            min="0"
                            step="5"
                            value={pricing[f.key]}
                            onChange={(e) => setField(f.key, e.target.value)}
                            className="w-24 h-8 px-2.5 rounded-lg border border-slate-200 text-sm font-semibold text-slate-900 text-right focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
