'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AuthShell } from '@/components/ui/AuthShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { Lock, Mail, Eye, EyeOff, ArrowRight, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [brand, setBrand] = useState<{
    id?: string;
    name: string;
    logoUrl: string | null;
    primaryColor: string;
  } | null>(null);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const slug = (params.get('empresa') || params.get('tenant') || '').trim();
      if (!slug) return;
      fetch(`/api/organization?slug=${encodeURIComponent(slug)}`)
        .then((r) => r.json())
        .then((d) => {
          if (d?.company_name) {
            setBrand({
              id: d.id || undefined,
              name: d.company_name,
              logoUrl: d.logo_url || null,
              primaryColor: d.primary_color || '#0F172A',
            });
          }
        })
        .catch(() => {});
    } catch {}
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setErrorMsg('E-mail ou senha inválidos. Verifique suas credenciais.');
        setLoading(false);
        return;
      }

      // Se entrou pelo link próprio da empresa (?empresa=slug), fixa o ambiente dela na sessão
      if (brand?.id) {
        await fetch('/api/tenants/switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantId: brand.id }),
        }).catch(() => {});
      }

      router.push('/dashboard');
      router.refresh();
    } catch {
      setErrorMsg('Erro de conexão ao entrar. Tente novamente.');
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={brand?.name || 'SF Solution'}
      subtitle="Entre com seu e-mail para acessar sua plataforma"
      logoUrl={brand?.logoUrl || '/logo-sf-solution.svg'}
      primaryColor={brand?.primaryColor}
      footerText={
        brand?.name
          ? `${brand.name} • Tecnologia SF Solution`
          : 'SF Solution • Acesso restrito a usuários autorizados'
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {errorMsg && (
          <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
            {errorMsg}
          </InlineAlert>
        )}

        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1.5">
            E-mail corporativo
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seuemail@empresa.com.br"
              className="w-full h-10 pl-9 pr-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
              Senha
            </label>
            <Link
              href="/recuperar-senha"
              className="text-xs font-medium text-sky-700 hover:text-sky-800 hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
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

        <button
          type="submit"
          disabled={loading}
          className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-medium text-sm rounded-lg transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Entrando...</span>
            </>
          ) : (
            <>
              <span>Entrar</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
      <div className="mt-4 pt-4 border-t border-slate-100">
        <InstallAppButton variant="login" />
      </div>
    </AuthShell>
  );
}
