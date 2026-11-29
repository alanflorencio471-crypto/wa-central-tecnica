'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { Star, Trash2, ArrowUpRight, Loader2, BookOpen } from 'lucide-react';

export default function FavoritosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadFavorites() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const [{ data: prof }, { data: r }, { data: favs }] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', user.id).single(),
        supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
        supabase
          .from('favorites')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
      ]);

      if (prof?.full_name) setUserName(prof.full_name);
      if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
      setFavorites(favs || []);
      setLoading(false);
    }
    loadFavorites();
  }, []);

  async function removeFavorite(id: string) {
    const supabase = createClient();
    await supabase.from('favorites').delete().eq('id', id);
    setFavorites((prev) => prev.filter((item) => item.id !== id));
  }

  function resolveLink(item: any): string {
    switch (item.item_type) {
      case 'document':
        return `/manuais?doc=${item.item_id}`;
      case 'equipment':
        return `/equipamentos`;
      case 'error_code':
        return `/erros`;
      case 'procedure':
        return `/procedimentos`;
      case 'chat_message':
        return `/assistente`;
      default:
        return '/dashboard';
    }
  }

  function formatTypeLabel(type: string): string {
    const map: Record<string, string> = {
      document: 'Manual / Documento',
      equipment: 'Equipamento',
      error_code: 'Código de Erro',
      procedure: 'Procedimento',
      chat_message: 'Resposta IA',
    };
    return map[type] || 'Item Salvo';
  }

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Meus Favoritos de Campo</h1>
          <p className="text-xs text-slate-500">
            Acesso rápido aos manuais, códigos de erro e respostas técnicas que você salvou.
          </p>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando favoritos...
          </div>
        ) : favorites.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <Star className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-sm font-bold text-slate-700">Você ainda não salvou nenhum favorito</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Clique em &ldquo;Favoritar&rdquo; dentro da Central de Manuais ou nas respostas da IA Técnica para fixar aqui.
            </p>
            <Link
              href="/manuais"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#091E3A] text-white text-xs font-bold"
            >
              <BookOpen className="w-4 h-4 text-sky-400" /> Explorar Manuais
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {favorites.map((fav) => (
              <div
                key={fav.id}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    {formatTypeLabel(fav.item_type)}
                  </span>
                  <p className="text-xs font-bold text-slate-900 truncate">{fav.label}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={resolveLink(fav)}
                    className="px-3 py-1.5 rounded-lg bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    Abrir <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFavorite(fav.id)}
                    title="Remover favorito"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
