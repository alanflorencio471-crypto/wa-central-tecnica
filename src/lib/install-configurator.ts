export interface InstallConfig {
  btuTier: '9k_12k' | '18k_24k';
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

/**
 * Monta uma proposta enxuta e de alto valor percebido para o cliente:
 * - Sem picotar miudezas (serra copo, fita PVC, buchas e cabo PP já vão embutidos no pacote padrão).
 * - Parte elétrica vem em linha única separada quando contratada, facilitando a comparação.
 */
export function buildInstallationItems(cfg: InstallConfig): ConfiguredItem[] {
  const large = cfg.btuTier === '18k_24k';
  const btuLabel = large ? '18k/24k BTUs' : '9k/12k BTUs';
  const mountLabel = cfg.mountType === 'parede' ? 'Suporte Parede c/ Coxins' : 'Base de Piso c/ Coxins';
  const items: ConfiguredItem[] = [];

  if (!cfg.hasInfra) {
    const meters = Math.max(3, Number(cfg.copperMeters) || 3);
    const basePrice = large ? 890 : 690; // Já inclui até 3m de cobre, cabo PP, furo, dreno, suporte e vácuo digital
    const extraMeters = Math.max(0, meters - 3);
    const extraPerMeter = large ? 85 : 65;

    items.push({
      description: `Instalação Completa Padrão Fabricante Split ${btuLabel} (Até 3m Cobre, Interligação PP, ${mountLabel}, Dreno e Vácuo Digital)`,
      quantity: 1,
      unit_price: basePrice,
    });

    if (extraMeters > 0) {
      items.push({
        description: `Tubulação Adicional de Cobre + Isolamento + Cabo PP (${large ? '1/4 e 1/2' : '1/4 e 3/8'})`,
        quantity: extraMeters,
        unit_price: extraPerMeter,
      });
    }
  } else {
    const infraPrice = large ? 520 : 390; // Infra pronta: mão de obra + suporte/base + testes/vácuo
    items.push({
      description: `Instalação Split ${btuLabel} em Infraestrutura Pronta (${mountLabel}, Vácuo Digital e Testes)`,
      quantity: 1,
      unit_price: infraPrice,
    });
  }

  if (cfg.withElectrical) {
    const dist = Math.max(1, Number(cfg.electricalMeters) || 10);
    const cablePrice = large ? 20 : 15;
    const electricalTotal = 180 + dist * cablePrice + 95; // Mão de obra elétrica + cabo até o quadro + disjuntor/caixa

    items.push({
      description: `Parte Elétrica Dedicada até o Quadro (${dist}m Cabo ${large ? '3x4,0mm' : '3x2,5mm'}, Disjuntor ${large ? '25A' : '20A'} e Mão de Obra)`,
      quantity: 1,
      unit_price: electricalTotal,
    });
  }

  return items;
}

export function sumItems(items: ConfiguredItem[]): number {
  return items.reduce((acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0), 0);
}
