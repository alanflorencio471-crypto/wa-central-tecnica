'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, Copy, Check, Rocket, X, ArrowRight } from 'lucide-react';

interface Props {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  hasLogoOrWhatsapp: boolean;
  hasCustomers: boolean;
  customerLabel: string;
}

export function DashboardOnboardingCard({
  tenantId,
  tenantSlug,
  tenantName,
  hasLogoOrWhatsapp,
  hasCustomers,
  customerLabel,
}: Props) {
  const storageKey = `onboarding_dismissed_${tenantId}`;
  const copiedKey = `onboarding_link_copied_${tenantId}`;
  const [dismissed, setDismissed] = useState(true);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    try {
      const isDismissed = localStorage.getItem(storageKey) === '1';
      const isCopied = localStorage.getItem(copiedKey) === '1';
      setDismissed(isDismissed);
      setLinkCopied(isCopied);
    } catch {
      setDismissed(false);
    }
  }, [storageKey, copiedKey]);

  const completedCount = (hasLogoOrWhatsapp ? 1 : 0) + (hasCustomers ? 1 : 0) + (linkCopied ? 1 : 0);

  // Esconde se o usuário dispensou ou já completou os 3 passos
  if (dismissed || completedCount === 3) return null;

  const publicUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/manual/solicitar?empresa=${encodeURIComponent(tenantSlug)}`
      : `https://waarcondicionado.com.br/manual/solicitar?empresa=${encodeURIComponent(tenantSlug)}`;

  function handleCopyLink() {
    navigator.clipboard?.writeText(publicUrl).catch(() => {});
    setLinkCopied(true);
    try {
      localStorage.setItem(copiedKey, '1');
    } catch {}
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(storageKey, '1');
    } catch {}
  }

  return (
    <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-5 shadow-sm border border-slate-700/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/20 border border-sky-400/30 text-sky-300 flex items-center justify-center shrink-0">
            <Rocket className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold tracking-tight">
              Primeiros Passos — {tenantName} ({completedCount}/3)
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Complete estes 3 passos rápidos para deixar sua operação pronta para receber pedidos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
          title="Ocultar guia"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
        {/* Passo 1 */}
        <Link
          href="/configuracoes"
          className={`rounded-xl p-3.5 border transition flex flex-col justify-between gap-2 ${
            hasLogoOrWhatsapp
              ? 'bg-emerald-500/10 border-emerald-400/30'
              : 'bg-white/5 border-white/10 hover:bg-white/10'
          }`}
        >
          <div className="flex items-start gap-2">
            {hasLogoOrWhatsapp ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-semibold">1. Logo & WhatsApp</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Configure sua marca e número de atendimento.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">
            {hasLogoOrWhatsapp ? 'Configurado' : 'Configurar agora'} <ArrowRight className="w-3 h-3" />
          </span>
        </Link>

        {/* Passo 2 */}
        <Link
          href="/clientes"
          className={`rounded-xl p-3.5 border transition flex flex-col justify-between gap-2 ${
            hasCustomers
              ? 'bg-emerald-500/10 border-emerald-400/30'
              : 'bg-white/5 border-white/10 hover:bg-white/10'
          }`}
        >
          <div className="flex items-start gap-2">
            {hasCustomers ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-semibold">2. Cadastrar {customerLabel}</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Adicione seu primeiro cadastro no portfólio.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-sky-300 inline-flex items-center gap-1">
            {hasCustomers ? 'Já possui cadastros' : 'Cadastrar agora'} <ArrowRight className="w-3 h-3" />
          </span>
        </Link>

        {/* Passo 3 */}
        <div
          className={`rounded-xl p-3.5 border transition flex flex-col justify-between gap-2 ${
            linkCopied
              ? 'bg-emerald-500/10 border-emerald-400/30'
              : 'bg-white/5 border-white/10'
          }`}
        >
          <div className="flex items-start gap-2">
            {linkCopied ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="text-xs font-semibold">3. Divulgar Link na Bio</p>
              <p className="text-[11px] text-slate-300 mt-0.5">
                Coloque seu formulário no Instagram e WhatsApp.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="h-7 px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 w-fit transition"
          >
            {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {linkCopied ? 'Link copiado!' : 'Copiar Link de Pedidos'}
          </button>
        </div>
      </div>
    </div>
  );
}
