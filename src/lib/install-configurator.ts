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

/**
 * Monta os itens reais do orçamento de forma clara e editável:
 * - Furo padrão, dreno, fita PVC e vácuo digital já ficam inclusos na Mão de Obra (sem cobrar miudezas).
 * - Tubulação de Cobre + Cabo PP, Suporte/Base e Parte Elétrica ficam em linhas claras e ajustáveis.
 */
export function buildInstallationItems(cfg: InstallConfig): ConfiguredItem[] {
  const exactNum = parseInt(String(cfg.exactBtus || '').replace(/\D/g, ''), 10);
  const large = exactNum >= 18000 || cfg.btuTier === '18k_24k';
  const btuLabel = formatBtuLabel(cfg.exactBtus, large);
  const items: ConfiguredItem[] = [];

  // 1. Mão de obra de instalação (inclui furo padrão, dreno, acabamento e vácuo digital)
  const laborPrice = cfg.hasInfra ? (large ? 450 : 350) : large ? 600 : 450;
  items.push({
    description: cfg.hasInfra
      ? `Mão de Obra Instalação Split ${btuLabel} (Infra Pronta, Vácuo Digital e Testes)`
      : `Mão de Obra Instalação Split ${btuLabel} (Vácuo Digital, Dreno e Acabamento)`,
    quantity: 1,
    unit_price: laborPrice,
  });

  // 2. Linha Frigorígena (Cobre + Isolamento + Cabo PP de interligação) quando NÃO tem infra
  if (!cfg.hasInfra) {
    const meters = Math.max(1, Number(cfg.copperMeters) || 3);
    items.push({
      description: `Tubulação de Cobre + Isolamento + Cabo PP (${large ? '1/4 e 1/2' : '1/4 e 3/8'})`,
      quantity: meters,
      unit_price: large ? 85 : 65,
    });
  }

  // 3. Base da Condensadora (Parede ou Piso)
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

  // 4. Parte Elétrica (separada da instalação de refrigeração)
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
      description: `Disjuntor DIN ${large ? '25A/32A' : '16A/20A'} + Caixa Sobrepor`,
      quantity: 1,
      unit_price: 95,
    });
  }

  return items;
}

export function sumItems(items: ConfiguredItem[]): number {
  return items.reduce((acc, it) => acc + (Number(it.quantity) || 1) * (Number(it.unit_price) || 0), 0);
}
