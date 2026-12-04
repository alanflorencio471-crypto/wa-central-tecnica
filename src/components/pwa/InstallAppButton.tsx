'use client';

import { useEffect, useState } from 'react';
import { Smartphone, Share, PlusSquare, MoreVertical, X, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface Props {
  variant?: 'sidebar' | 'login';
}

export function InstallAppButton({ variant = 'sidebar' }: Props) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(true); // evita flash até checar no client
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Registra o Service Worker minimalista (obrigatório para instalação nativa no Android Chrome)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/manual/sw.js', { scope: '/manual/' })
        .catch(() => {});
    }

    // 2. Detecta se já está rodando como app instalado (atalho na tela inicial)
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(standalone);

    // 3. Detecta iPhone / iPad (iOS) e navegadores internos (WhatsApp/Instagram)
    const ua = window.navigator.userAgent || '';
    const iosDevice =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    // 4. Aproveita evento beforeinstallprompt caso o Chrome tenha disparado antes do React hidratar
    const earlyPrompt = (window as any).__deferredInstallPrompt as BeforeInstallPromptEvent | undefined;
    if (earlyPrompt) {
      setDeferredPrompt(earlyPrompt);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      (window as any).__deferredInstallPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstalledNow(true);
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (isStandalone && !installedNow) return null;

  async function handleClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalledNow(true);
        setDeferredPrompt(null);
      }
      return;
    }
    // No iOS (Safari) ou navegadores sem prompt automático, abre o guia visual de 2 passos
    setShowGuide(true);
  }

  return (
    <>
      {installedNow ? (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          Instalação enviada! Procure o ícone &ldquo;Central ERP&rdquo; na tela inicial ou gaveta de apps.
        </div>
      ) : variant === 'login' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition shadow-2xs"
        >
          <Smartphone className="w-4 h-4 text-sky-600" />
          Instalar Atalho no Celular (Android / iPhone)
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg border border-sky-200 bg-sky-50/70 hover:bg-sky-100/80 text-sky-900 text-xs font-semibold transition"
          title="Adicionar atalho na tela inicial do celular para abrir em tela cheia e continuar logado"
        >
          <Smartphone className="w-4 h-4 text-sky-600 shrink-0" />
          <span className="truncate">Instalar no Celular</span>
        </button>
      )}

      {/* Modal Guia Visual (iPhone Safari + Android fallback) */}
      {showGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-sky-300" />
                <div>
                  <h3 className="text-sm font-bold leading-tight">Instalar Atalho no Celular</h3>
                  <p className="text-[11px] text-sky-200">
                    {isIos ? 'Passo a passo para iPhone (Safari)' : 'Passo a passo para Android / Chrome'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              {isIos ? (
                <ol className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="leading-relaxed">
                      No navegador <strong>Safari</strong>, toque no ícone de{' '}
                      <strong className="inline-flex items-center gap-1 text-slate-900">
                        Compartilhar <Share className="w-3.5 h-3.5 text-sky-600 inline" />
                      </strong>{' '}
                      na barra inferior da tela.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div className="leading-relaxed">
                      Role para baixo e toque em{' '}
                      <strong className="inline-flex items-center gap-1 text-slate-900">
                        <PlusSquare className="w-3.5 h-3.5 text-sky-600 inline" /> Adicionar à Tela de Início
                      </strong>{' '}
                      e depois em <strong>Adicionar</strong>.
                    </div>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-3">
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="leading-relaxed">
                      No navegador <strong>Chrome</strong>, toque nos{' '}
                      <strong className="inline-flex items-center gap-0.5 text-slate-900">
                        3 pontinhos <MoreVertical className="w-3.5 h-3.5 text-sky-600 inline" />
                      </strong>{' '}
                      no canto superior direito.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-sky-100 text-sky-800 font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div className="leading-relaxed">
                      Toque em <strong>&ldquo;Instalar aplicativo&rdquo;</strong> ou{' '}
                      <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong> e confirme.
                    </div>
                  </li>
                </ol>
              )}

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-[11px] text-emerald-900 leading-relaxed">
                <strong>Para ficar sempre logado:</strong> após criar o atalho, abra o sistema pelo
                ícone na tela inicial e faça login <strong>1 única vez</strong>. A sua sessão ficará
                salva automaticamente.
              </div>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
