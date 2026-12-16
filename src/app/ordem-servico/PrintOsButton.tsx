'use client';

import { Printer } from 'lucide-react';

export function PrintOsButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="h-9 px-3.5 rounded-xl bg-[#0B2545] hover:bg-[#133563] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
    >
      <Printer className="w-3.5 h-3.5" />
      Imprimir / Salvar PDF
    </button>
  );
}
