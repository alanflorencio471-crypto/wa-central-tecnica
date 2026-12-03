'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActiveEquipment } from '@/lib/active-equipment';
import { AirVent, BookOpen, Bot, AlertTriangle, X } from 'lucide-react';

export function ActiveEquipmentBanner() {
  const pathname = usePathname();
  const { activeEquipment, clearActiveEquipment } = useActiveEquipment();

  if (!activeEquipment) return null;

  const docId = activeEquipment.matched_document?.id;
  const brandSlug = activeEquipment.brand_slug;
  const brand = activeEquipment.brand;
  const model = activeEquipment.model_code;
  const cap = activeEquipment.capacity_btu || '';

  const onManuais = pathname.startsWith('/manuais');
  const onAssistente = pathname.startsWith('/assistente');
  const onErros = pathname.startsWith('/erros');

  return (
    <div className="bg-sky-50/90 border border-sky-200/90 text-slate-900 rounded-xl px-3.5 py-2.5 mb-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border border-sky-200 text-sky-600 flex items-center justify-center shrink-0">
            <AirVent className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold text-sky-700 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Equipamento em atendimento</span>
            </div>
            <Link
              href="/scanner"
              title="Ver ficha ou trocar equipamento"
              className="text-xs font-semibold text-slate-900 hover:text-sky-700 truncate flex items-center gap-1.5 mt-0.5 transition"
            >
              <span className="px-1.5 py-0.5 bg-white border border-sky-200 rounded text-[10px] font-semibold uppercase text-slate-700">
                {brand}
              </span>
              <span className="font-mono truncate">{model}</span>
              {cap && <span className="text-slate-500 font-normal truncate">• {cap}</span>}
              {activeEquipment.refrigerant && (
                <span className="text-slate-500 font-normal hidden md:inline truncate">
                  • {activeEquipment.refrigerant}
                </span>
              )}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
          {!onManuais && (
            <Link
              href={docId ? `/manuais?doc=${docId}` : `/manuais?q=${encodeURIComponent(brand)}`}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-medium rounded-lg inline-flex items-center gap-1 transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>Manual</span>
            </Link>
          )}

          {!onAssistente && (
            <Link
              href={`/assistente?q=${encodeURIComponent(
                `Estou trabalhando no aparelho ${brand} modelo ${model} (${cap}). Quais são os testes e parâmetros técnicos dele?`
              )}`}
              className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-medium rounded-lg inline-flex items-center gap-1 transition"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>IA</span>
            </Link>
          )}

          {!onErros && (
            <Link
              href={brandSlug ? `/erros?marca=${brandSlug}` : `/erros?q=${encodeURIComponent(brand)}`}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[11px] font-medium rounded-lg inline-flex items-center gap-1 transition"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Erros</span>
            </Link>
          )}

          <button
            type="button"
            onClick={clearActiveEquipment}
            title="Encerrar contexto desta máquina"
            aria-label="Encerrar contexto desta máquina"
            className="p-1.5 hover:bg-white text-slate-400 hover:text-rose-600 rounded-lg transition ml-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
