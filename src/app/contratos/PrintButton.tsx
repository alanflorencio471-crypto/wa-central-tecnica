'use client';

import { Printer } from 'lucide-react';

export function PrintButton({ label = 'Imprimir / Salvar PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="print:hidden inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-xs"
    >
      <Printer className="w-4 h-4" />
      {label}
    </button>
  );
}
