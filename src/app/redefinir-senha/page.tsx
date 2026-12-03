'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AuthShell } from '@/components/ui/AuthShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { Lock, ArrowLeft, Eye, EyeOff, Loader2, Check } from 'lucide-react';

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function init() {
      try {
        const url = new URL(window.location.href);
        const code = url.searchParams.get('code');
        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        }
        const { data } = await supabase.auth.getSession();
        setHasSession(Boolean(data.session));
      } catch {
        setHasSession(false);
      } finally {
        setChecking(false);
      }
    }

    init();

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true);
        setChecking(false);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg('A nova senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('As senhas digitadas não conferem.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message || 'Erro ao atualizar a senha.');
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1500);
    } catch {
      setErrorMsg('Erro de conexão ao salvar nova senha.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Redefinir Senha"
      subtitle="Defina sua nova senha de acesso à Central W.A."
    >
      {checking ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
          <span>Validando sessão de segurança...</span>
        </div>
      ) : success ? (
        <div className="space-y-4">
          <InlineAlert variant="success" title="Senha atualizada com sucesso">
            Redirecionando para o painel...
          </InlineAlert>
          <Link
            href="/dashboard"
            className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-lg transition flex items-center justify-center"
          >
            Ir para o Painel
          </Link>
        </div>
      ) : !hasSession ? (
        <div className="space-y-4">
          <InlineAlert variant="warning">
            Link expirado ou sessão não identificada. Solicite um novo link de recuperação ou faça login novamente.
          </InlineAlert>
          <Link
            href="/recuperar-senha"
            className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-lg transition flex items-center justify-center"
          >
            Solicitar Novo Link
          </Link>
          <Link
            href="/login"
            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar para o Login
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
              {errorMsg}
            </InlineAlert>
          )}

          <div>
            <label htmlFor="new-pass" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nova senha (mínimo 6 caracteres)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="new-pass"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 pl-9 pr-10 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-pass" className="block text-xs font-medium text-slate-700 mb-1.5">
              Confirmar nova senha
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="confirm-pass"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-10 pl-9 pr-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-medium text-sm rounded-lg transition flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>{loading ? 'Salvando...' : 'Salvar Nova Senha'}</span>
          </button>

          <Link
            href="/dashboard"
            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar
          </Link>
        </form>
      )}
    </AuthShell>
  );
}
