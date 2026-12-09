'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AuthShell } from '@/components/ui/AuthShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { Mail, ArrowLeft, Send, Loader2 } from 'lucide-react';

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const supabase = createClient();
      const redirectTo = `${window.location.origin}/manual/redefinir-senha`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      });

      if (error) {
        setErrorMsg(error.message || 'NÃ£o foi possÃ­vel enviar o e-mail de recuperaÃ§Ã£o.');
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg('Erro de conexÃ£o ao solicitar recuperaÃ§Ã£o. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Recuperar Senha"
      subtitle="Enviaremos um link seguro para redefinir sua senha"
    >
      {sent ? (
        <div className="space-y-4">
          <InlineAlert variant="success" title="Link enviado com sucesso">
            Verifique a caixa de entrada (ou spam) de <strong>{email}</strong> e clique no link para criar uma nova senha.
          </InlineAlert>
          <Link
            href="/login"
            className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-sm rounded-lg transition flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para o Login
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
            <label htmlFor="rec-email" className="block text-xs font-medium text-slate-700 mb-1.5">
              E-mail cadastrado
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="rec-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@empresa.com.br"
                className="w-full h-10 pl-9 pr-3 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-medium text-sm rounded-lg transition flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{loading ? 'Enviando link...' : 'Enviar link de recuperaÃ§Ã£o'}</span>
          </button>

          <Link
            href="/login"
            className="w-full py-2 text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Voltar para o Login
          </Link>
        </form>
      )}
    </AuthShell>
  );
}
