'use client';

import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { OrdemServicoNr1Template } from './OrdemServicoNr1Template';

interface Props {
  initialMode: 'nr1' | 'tecnica';
  nr1Props: {
    org: {
      company_name: string;
      trade_name?: string;
      cnpj?: string;
      phone?: string;
      email?: string;
      website?: string;
      city?: string;
      state?: string;
      logo_url?: string;
      responsible_name?: string;
    };
    orderNumber: string;
    token: string;
    defaultWorkerName: string;
    defaultRole?: string;
    defaultActivities: string;
    defaultDateBr: string;
  };
  technicalChildren: React.ReactNode;
}

export function OrdemServicoModeSwitch({ initialMode, nr1Props, technicalChildren }: Props) {
  const [mode, setMode] = useState<'nr1' | 'tecnica'>(initialMode);

  if (mode === 'nr1') {
    return (
      <OrdemServicoNr1Template
        {...nr1Props}
        showTechnicalToggle
        onSwitchToTechnical={() => setMode('tecnica')}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="print:hidden max-w-4xl mx-auto flex justify-end">
        <button
          type="button"
          onClick={() => setMode('nr1')}
          className="h-9 px-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133563] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Voltar p/ OS de Segurança (NR-1)
        </button>
      </div>
      {technicalChildren}
    </div>
  );
}
