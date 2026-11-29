'use client';

import Link from 'next/link';
import { useActiveEquipment } from '@/lib/active-equipment';
import { AirVent, BookOpen, Bot, AlertTriangle, X, RefreshCw } from 'lucide-react';

export function ActiveEquipmentBanner() {
  const { activeEquipment, clearActiveEquipment } = useActiveEquipment();

  if (!activeEquipment) return null;

  const docId = activeEquipment.matched_document?.id;
  const brandSlug = activeEquipment.brand_slug;
  const brand = activeEquipment.brand;
  const model = activeEquipment.model_code;
  const cap = activeEquipment.capacity_btu || '';

  return (
    <div className="bg-gradient-to-r from-[#091E3A] via-[#0E2E59] to-[#091E3A] text-white rounded-2xl p-3.5 mb-5 shadow-md border border-sky-500/30">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Identificação do aparelho */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 bg-sky-500/20 text-sky-400 rounded-xl border border-sky-400/30 shrink-0">
            <AirVent className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-300 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Máquina em Atendimento Ativo</span>
            </div>
            <div className="text-xs font-bold truncate flex items-center gap-1.5 mt-0.5">
              <span className="px-1.5 py-0.2 bg-white/10 rounded text-[10px] uppercase">{brand}</span>
              <span className="font-mono text-white truncate">{model}</span>
              {cap && <span className="text-sky-200 text-[11px] font-normal truncate">• {cap}</span>}
              {activeEquipment.refrigerant && (
                <span className="text-cyan-300 text-[11px] font-normal hidden md:inline truncate">
                  • {activeEquipment.refrigerant}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Ações rápidas */}
        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
          {docId ? (
            <Link
              href={`/manuais?doc=${docId}`}
              className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-sky-200 text-[11px] font-bold rounded-lg flex items-center gap-1 transition"
            >
              <BookOpen className="w-3 h-3 text-sky-400" />
              <span>Manual</span>
            </Link>
          ) : (
            <Link
              href={`/manuais?q=${encodeURIComponent(brand)}`}
              className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-sky-200 text-[11px] font-bold rounded-lg flex items-center gap-1 transition"
            >
              <BookOpen className="w-3 h-3 text-sky-400" />
              <span>Manual</span>
            </Link>
          )}

          <Link
            href={`/assistente?q=${encodeURIComponent(
              `Estou trabalhando no aparelho ${brand} modelo ${model} (${cap}). Quais são os testes e parâmetros técnicos dele?`
            )}`}
            className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 transition shadow-sm"
          >
            <Bot className="w-3 h-3" />
            <span>IA</span>
          </Link>

          <Link
            href={brandSlug ? `/erros?marca=${brandSlug}` : `/erros?q=${encodeURIComponent(brand)}`}
            className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-[11px] font-bold rounded-lg flex items-center gap-1 transition"
          >
            <AlertTriangle className="w-3 h-3" />
            <span>Erros</span>
          </Link>

          <button
            type="button"
            onClick={clearActiveEquipment}
            title="Finalizar atendimento desta máquina e liberar para outro aparelho"
            className="p-1.5 hover:bg-red-500/20 text-slate-400 hover:text-red-300 rounded-lg transition ml-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
