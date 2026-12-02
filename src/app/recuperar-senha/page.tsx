'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Snowflake, Mail, AlertCircle, CheckCircle2, ArrowLeft, Send } from 'lucide-react';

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
        setErrorMsg(error.message || 'Não foi possível enviar o e-mail de recuperação.');
        setLoading(false);
        return;
      }

      setSent(true);
    } catch {
      setErrorMsg('Erro de conexão ao solicitar recuperação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#091E3A] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#0284C725,transparent_60%)] pointer-events-none" />

      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10">
        <div className="bg-gradient-to-r from-[#091E3A] to-[#102F59] px-7 py-7 text-center text-white">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center">
            <Snowflake className="w-7 h-7 text-sky-400" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">Recuperar Senha</h1>
          <p className="text-xs text-sky-200 mt-1">
            Enviaremos um link seguro para redefinir sua senha
          </p>
        </div>

        <div className="p-7 space-y-5">
          {sent ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Link enviado com sucesso!</p>
                  <p>
                    Verifique a caixa de entrada (ou spam) de <strong>{email}</strong> e clique no link para criar uma nova senha.
                  </p>
                </div>
              </div>
              <Link
                href="/login"
                className="w-full py-2.5 px-4 bg-[#091E3A] hover:bg-[#102F59] text-white font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" /> Voltar para o Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  E-mail Cadastrado
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@waarcondicionado.com.br"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-[#091E3A] hover:bg-[#102F59] disabled:opacity-60 text-white font-semibold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {loading ? 'Enviando link...' : 'Enviar Link de Recuperação'}
              </button>

              <Link
                href="/login"
                className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center justify-center gap-1.5 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Voltar para o Login
              </Link>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
