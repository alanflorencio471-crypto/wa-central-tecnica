export interface PricingTable {
  // Mão de obra instalação
  labor_9k_12k_no_infra: number;
  labor_18k_24k_no_infra: number;
  labor_9k_12k_with_infra: number;
  labor_18k_24k_with_infra: number;

  // Tubulação de cobre + isolamento + cabo PP (por metro)
  piping_9k_12k_per_meter: number;
  piping_18k_24k_per_meter: number;

  // Base da condensadora
  support_wall_9k_12k: number;
  support_wall_18k_24k: number;
  support_floor: number;

  // Parte elétrica dedicada
  electrical_labor: number;
  electrical_cable_9k_12k_per_meter: number;
  electrical_cable_18k_24k_per_meter: number;
  electrical_conduit_per_meter: number;
  electrical_breaker_din: number;
  electrical_breaker_box: number;
  electrical_outlet_20a: number;
  electrical_terminals_kit: number;

  // Outros serviços e extras
  cleaning_split: number;
  gas_charge: number;
  drain_pump: number;
  high_ladder: number;
  uninstall: number;
  trunking_per_meter: number;
  diagnostic_visit: number;
  infra_rough_in: number;
  pmoc_monthly: number;
}

/** Valores revisados de mercado (SP Interior — serviço com NF, vácuo digital e garantia 90 dias). */
export const DEFAULT_PRICING: PricingTable = {
  labor_9k_12k_no_infra: 550,
  labor_18k_24k_no_infra: 750,
  labor_9k_12k_with_infra: 420,
  labor_18k_24k_with_infra: 580,

  piping_9k_12k_per_meter: 90,
  piping_18k_24k_per_meter: 125,

  support_wall_9k_12k: 90,
  support_wall_18k_24k: 130,
  support_floor: 70,

  electrical_labor: 220,
  electrical_cable_9k_12k_per_meter: 18,
  electrical_cable_18k_24k_per_meter: 28,
  electrical_conduit_per_meter: 14,
  electrical_breaker_din: 65,
  electrical_breaker_box: 75,
  electrical_outlet_20a: 55,
  electrical_terminals_kit: 35,

  cleaning_split: 200,
  gas_charge: 280,
  drain_pump: 450,
  high_ladder: 150,
  uninstall: 220,
  trunking_per_meter: 55,
  diagnostic_visit: 150,
  infra_rough_in: 750,
  pmoc_monthly: 280,
};

export function mergePricing(raw: any): PricingTable {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PRICING };
  const merged: any = { ...DEFAULT_PRICING };
  for (const key of Object.keys(DEFAULT_PRICING) as (keyof PricingTable)[]) {
    const val = Number(raw[key]);
    if (Number.isFinite(val) && val >= 0) merged[key] = val;
  }
  return merged as PricingTable;
}
