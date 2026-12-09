'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

interface ContractAccessGateProps {
  token: string;
  contractNumber: string;
  partnerName: string;
  companyName: string;
  companyEmail?: string;
  companyPhone?: string;
  hasRegisteredDocument: boolean;
}

export function ContractAccessGate({
  token,
  contractNumber,
  partnerName,
  companyName,
  companyEmail,
  companyPhone,
  hasRegisteredDocument,
}: ContractAccessGateProps) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handlePinChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 3);
    setPin(digits);
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasRegisteredDocument) return;

    if (pin.length !== 3) {
      setError('Digite os 3 primeiros números do CNPJ da contratante.');
      inputRef.current?.focus();
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/manual/api/contracts/verify-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, pin }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(
          data?.error ||
            'Código incorreto. Informe os 3 primeiros números do CNPJ da contratante.'
        );
        setLoading(false);
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      // Cookie HttpOnly validado no servidor — recarrega o Server Component para exibir o contrato
      router.refresh();
    } catch {
      setError('Erro de conexão ao validar o acesso. Tente novamente.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Cabeçalho institucional */}
        <div className="bg-[#0B2545] text-white px-7 py-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center font-bold tracking-tight text-sm">
                Central Operacional
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-sky-300 font-semibold">
                  Acesso Restrito ao Documento
                </p>
                <h1 className="text-base font-bold leading-snug">{companyName}</h1>
              </div>
            </div>
            <Lock className="w-5 h-5 text-sky-300 shrink-0" />
          </div>
        </div>

        {/* Corpo */}
        <div className="px-7 py-6 space-y-5">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
              Documento Contratual
            </p>
            <p className="text-sm font-bold text-slate-900">{contractNumber}</p>
            <p className="text-xs text-slate-600">
              Contratante: <strong className="text-slate-800">{partnerName}</strong>
            </p>
          </div>

          {!hasRegisteredDocument ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-900">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Acesso externo pendente de cadastro</p>
                <p className="text-xs leading-relaxed text-amber-800">
                  O CNPJ da contratante ainda não foi preenchido neste contrato. Entre em contato
                  com a {companyName} para liberar a visualização.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="contract-cnpj-pin"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Senha de acesso (3 primeiros dígitos do CNPJ)
                </label>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Para proteger as condições comerciais e jurídicas deste contrato, digite os{' '}
                  <strong className="text-slate-700">3 primeiros números do CNPJ</strong> da
                  contratante (somente números).
                </p>
                <input
                  ref={inputRef}
                  id="contract-cnpj-pin"
                  name="pin"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  autoFocus
                  maxLength={3}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  placeholder="000"
                  disabled={loading}
                  className="w-full text-center text-3xl font-mono font-bold tracking-[0.55em] pl-[0.55em] py-3.5 rounded-xl border-2 border-slate-300 focus:border-[#0B2545] focus:ring-4 focus:ring-[#0B2545]/10 outline-none transition text-slate-900 placeholder:text-slate-300"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-700"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || pin.length !== 3}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133563] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm transition shadow-sm"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Validando acesso...
                  </>
                ) : (
                  <>
                    Acessar Contrato
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Validação segura sem necessidade de cadastro ou login.
              {(companyPhone || companyEmail) && (
                <>
                  {' '}
                  Em caso de dúvida, fale com a {companyName}
                  {companyPhone ? ` (${companyPhone})` : ''}
                  {companyEmail ? ` • ${companyEmail}` : ''}.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
