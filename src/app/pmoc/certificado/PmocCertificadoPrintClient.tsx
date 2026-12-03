'use client';

import React from 'react';
import { Printer, Share2, ArrowLeft } from 'lucide-react';

interface Props {
  contractNumber: string;
  shareToken: string;
  showBackToPanel?: boolean;
}

export default function PmocCertificadoPrintClient({
  contractNumber,
  shareToken,
  showBackToPanel = false,
}: Props) {
  function handlePrint() {
    window.print();
  }

  function handleShareWhatsApp() {
    const url = `${window.location.origin}/manual/pmoc/certificado?token=${shareToken}`;
    const text = encodeURIComponent(
      `Olá! Segue o Certificado Oficial de Conformidade do PMOC (Lei 13.589/2018) referente ao Contrato ${contractNumber}:\n\n${url}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  }

  return (
    <div className="no-print bg-white border-b border-slate-200 px-4 py-3 sticky top-0 z-40">
      <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          {showBackToPanel && (
            <>
              <a
                href="/manual/pmoc"
                className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Painel PMOC
              </a>
              <span className="hidden sm:inline text-slate-300">|</span>
            </>
          )}
          <span className="text-slate-600 font-medium">
            Certificado PMOC • <strong className="text-slate-900">{contractNumber}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 font-medium text-xs text-white transition"
          >
            <Share2 className="w-3.5 h-3.5" /> WhatsApp
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 font-medium text-xs text-white transition"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
          </button>
        </div>
      </div>
    </div>
  );
}
