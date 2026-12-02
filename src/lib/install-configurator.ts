import { DEFAULT_PRICING, PricingTable } from './pricing';

export interface InstallConfig {
  btuTier: '9k_12k' | '18k_24k';
  exactBtus?: string | number | null;
  hasInfra: boolean;
  copperMeters: number;
  mountType: 'parede' | 'piso';
  withElectrical: boolean;
  electricalMeters: number;
}

export interface ConfiguredItem {
  description: string;
  quantity: number;
  unit_price: number;
}

function formatBtuLabel(exactBtus: string | number | null | undefined, large: boolean): string {
  const num = parseInt(String(exactBtus || '').replace(/\D/g, ''), 10);
  if (num > 0) return `${num.toLocaleString('pt-BR')} BTUs`;
  return large ? '18.000/24.000 BTUs' : '9.000/12.000 BTUs';
}

export function buildInstallationItems(
  cfg: InstallConfig,
  pricing: PricingTable = DEFAULT_PRICING
): ConfiguredItem[] {
  const exactNum = parseInt(String(cfg.exactBtus || '').replace(/\D/g, ''), 10);
  const large = exactNum >= 18000 || cfg.btuTier === '18k_24k';
  const btuLabel = formatBtuLabel(cfg.exactBtus, large);
  const items: ConfiguredItem[] = [];

  const laborPrice = cfg.hasInfra
    ? large
      ? pricing.labor_18k_24k_with_infra
      : pricing.labor_9k_12k_with_infra
    : large
    ? pricing.labor_18k_24k_no_infra
    : pricing.labor_9k_12k_no_infra;

  items.push({
    description: cfg.hasInfra
      ? `Mão de Obra Instalação Split ${btuLabel} (Infra Pronta, Vácuo Digital e Testes)`
      : `Mão de Obra Instalação Split ${btuLabel} (Vácuo Digital, Dreno e Acabamento)`,
    quantity: 1,
    unit_price: laborPrice,
  });

  if (!cfg.hasInfra) {
    const meters = Math.max(1, Number(cfg.copperMeters) || 3);
    items.push({
      description: `Tubulação de Cobre + Isolamento + Cabo PP (${large ? '1/4 e 1/2' : '1/4 e 3/8'})`,
      quantity: meters,
      unit_price: large ? pricing.piping_18k_24k_per_meter : pricing.piping_9k_12k_per_meter,
    });
  }

  if (cfg.mountType === 'parede') {
    items.push({
      description: `Suporte Mão Francesa ${large ? 'Reforçado 60cm' : 'Padrão'} + Coxins (Base Condensadora)`,
      quantity: 1,
      unit_price: large ? pricing.support_wall_18k_24k : pricing.support_wall_9k_12k,
    });
  } else {
    items.push({
      description: 'Base de Piso / Laje + Coxins Antivibração',
      quantity: 1,
      unit_price: pricing.support_floor,
    });
  }

  if (cfg.withElectrical) {
    const dist = Math.max(1, Number(cfg.electricalMeters) || 10);
    items.push({
      description: 'Mão de Obra Elétrica Dedicada (Passagem + Ligação no Quadro)',
      quantity: 1,
      unit_price: pricing.electrical_labor,
    });
    items.push({
      description: `Cabo Flexível ${large ? '3x4,0mm' : '3x2,5mm'} (Fase/Neutro/Terra)`,
      quantity: dist,
      unit_price: large ? pricing.electrical_cable_18k_24k_per_meter : pricing.electrical_cable_9k_12k_per_meter,
    });
    items.push({
      description: 'Eletroduto / Conduíte 3/4" (Proteção Elétrica)',
      quantity: dist,
      unit_price: pricing.electrical_conduit_per_meter,
    });
    items.push({
      description: `Disjuntor DIN Bipolar ${large ? '25A/32A' : '16A/20A'}`,
      quantity: 1,
      unit_price: pricing.electrical_breaker_din,
    });
    items.push({
      description: 'Caixa de Sobrepor p/ Disjuntor + Barramento',
      quantity: 1,
      unit_price: pricing.electrical_breaker_box,
    });
    items.push({
      description: 'Tomada 20A / Conjunto Caixa + Plugue',
      quantity: 1,
      unit_price: pricing.electrical_outlet_20a,
    });
    items.push({
      description: 'Kit Terminais, Fita Isolante 3M e Abraçadeiras',
      quantity: 1,
      unit_price: pricing.electrical_terminals_kit,
    });
  }

  return items;
}

export function sumItems(items: ConfiguredItem[]): number {
  return items.reduce((acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0), 0);
}
