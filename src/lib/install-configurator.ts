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

export function buildInstallationItems(cfg: InstallConfig): ConfiguredItem[] {
  const large = cfg.btuTier === '18k_24k';
  const items: ConfiguredItem[] = [];

  // 1. Mão de obra de refrigeração (separada da elétrica)
  const laborPrice = cfg.hasInfra ? (large ? 450 : 350) : large ? 600 : 450;
  items.push({
    description: cfg.hasInfra
      ? `Mão de Obra Instalação Split ${large ? '18k/24k' : '9k/12k'} (Infra Pronta + Vácuo + Testes)`
      : `Mão de Obra Instalação Split ${large ? '18k/24k' : '9k/12k'} (Vácuo Digital + Testes)`,
    quantity: 1,
    unit_price: laborPrice,
  });

  // 2. Infraestrutura frigorígena (somente quando NÃO tem infra)
  if (!cfg.hasInfra) {
    const meters = Math.max(1, Number(cfg.copperMeters) || 3);
    items.push({
      description: `Tubulação de Cobre + Isolamento Blindado (${large ? '1/4 e 1/2' : '1/4 e 3/8'})`,
      quantity: meters,
      unit_price: large ? 75 : 55,
    });
    items.push({
      description: `Cabo PP ${large ? '4x2,5mm' : '4x1,5mm'} (Interligação Elétrica)`,
      quantity: meters + 1,
      unit_price: large ? 16 : 12,
    });
    items.push({
      description: 'Furo Serra Copo + Mangueira Dreno + Fita PVC + Acabamento',
      quantity: 1,
      unit_price: 65,
    });
  }

  // 3. Base da condensadora (Parede ou Piso)
  if (cfg.mountType === 'parede') {
    items.push({
      description: `Suporte Mão Francesa ${large ? 'Reforçado 60cm' : 'Padrão'} + Coxins (Base Condensadora)`,
      quantity: 1,
      unit_price: large ? 95 : 65,
    });
  } else {
    items.push({
      description: 'Base de Piso / Laje + Coxins Antivibração',
      quantity: 1,
      unit_price: 45,
    });
  }

  // 4. Parte Elétrica (Mão de obra + cabo por distância do quadro + disjuntor)
  if (cfg.withElectrical) {
    const dist = Math.max(1, Number(cfg.electricalMeters) || 10);
    items.push({
      description: 'Mão de Obra Elétrica Dedicada (Passagem + Ligação no Quadro)',
      quantity: 1,
      unit_price: 180,
    });
    items.push({
      description: `Cabo Elétrico Alimentação ${large ? '3x4,0mm' : '3x2,5mm'} (Distância do Quadro)`,
      quantity: dist,
      unit_price: large ? 20 : 15,
    });
    items.push({
      description: `Disjuntor DIN ${large ? '25A/32A' : '16A/20A'} + Caixa Sobrepor + Acabamento`,
      quantity: 1,
      unit_price: 95,
    });
  }

  return items;
}

export function sumItems(items: ConfiguredItem[]): number {
  return items.reduce((acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0), 0);
}
