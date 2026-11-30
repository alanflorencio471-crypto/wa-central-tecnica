'use client';

import React from 'react';
import { Printer, Share2, ArrowLeft, ShieldCheck, Download } from 'lucide-react';

interface Props {
  contractNumber: string;
  shareToken: string;
}

export default function PmocCertificadoPrintClient({ contractNumber, shareToken }: Props) {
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
    <div className="no-print bg-[#091E3A] text-white border-b border-slate-800 px-4 py-3 sticky top-0 z-40 shadow-md">
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <a
            href="/manual/pmoc"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-slate-800 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar ao Painel
          </a>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="text-xs text-slate-300 font-medium">
            Documento Oficial • <strong className="text-white">{contractNumber}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold text-xs text-white transition shadow-sm"
          >
            <Share2 className="w-3.5 h-3.5" /> WhatsApp
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-bold text-xs text-white transition shadow-sm"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimir / Salvar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
