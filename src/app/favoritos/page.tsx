'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { UserRole } from '@/modules/iam/types';
import { Star, Trash2, ArrowUpRight, Loader2, BookOpen } from 'lucide-react';

export default function FavoritosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<UserRole>('technician');
  const [favorites, setFavorites] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      const metaRole = user.user_metadata?.role;
      setRole((metaRole === 'commercial' ? 'commercial' : r?.role || 'technician') as UserRole);
      setFavorites(favs || []);
      setLoading(false);
    }
    loadFavorites();
  }, []);

  async function removeFavorite(id: string) {
    setErrorMsg(null);
    const supabase = createClient();
    const { error } = await supabase.from('favorites').delete().eq('id', id);
    if (error) {
      setErrorMsg('Não foi possível remover o favorito agora.');
      return;
    }
    setFavorites((prev) => prev.filter((item) => item.id !== id));
  }

  function resolveLink(item: any): string {
    const labelParam = item.label ? `?q=${encodeURIComponent(item.label)}` : '';
    switch (item.item_type) {
      case 'document':
        return `/manuais?doc=${item.item_id}`;
      case 'equipment':
        return `/equipamentos${labelParam}`;
      case 'error_code':
        return `/erros${labelParam}`;
      case 'procedure':
        return `/procedimentos${labelParam}`;
      case 'chat_message':
        return `/assistente${labelParam}`;
      default:
        return '/dashboard';
    }
  }

  function formatTypeLabel(type: string): string {
    const map: Record<string, string> = {
      document: 'Manual',
      equipment: 'Equipamento',
      error_code: 'Código de Erro',
      procedure: 'Procedimento',
      chat_message: 'Resposta IA',
    };
    return map[type] || 'Item Salvo';
  }

  const visibleFavorites =
    typeFilter === 'all' ? favorites : favorites.filter((f) => f.item_type === typeFilter);

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-4">
        <PageHeader
          title="Favoritos de Campo"
          description="Acesso rápido aos manuais, códigos de erro e consultas técnicas salvas."
        />

        {errorMsg && (
          <InlineAlert variant="error" onDismiss={() => setErrorMsg(null)}>
            {errorMsg}
          </InlineAlert>
        )}

        {!loading && favorites.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {['all', 'document', 'error_code', 'equipment', 'procedure', 'chat_message'].map((t) => {
              const count = t === 'all' ? favorites.length : favorites.filter((f) => f.item_type === t).length;
              if (t !== 'all' && count === 0) return null;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                    typeFilter === t
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {t === 'all' ? `Todos (${count})` : `${formatTypeLabel(t)} (${count})`}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando favoritos...
          </div>
        ) : visibleFavorites.length === 0 ? (
          <EmptyState
            icon={<Star className="w-5 h-5" />}
            title="Nenhum favorito salvo ainda"
            description="Explore a biblioteca de manuais, códigos de erro e procedimentos para consultar rapidamente em campo."
            action={
              <Link
                href="/manuais"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
              >
                <BookOpen className="w-3.5 h-3.5" /> Explorar Manuais
              </Link>
            }
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {visibleFavorites.map((fav) => (
              <div
                key={fav.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div className="min-w-0 space-y-0.5">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-medium">
                    {formatTypeLabel(fav.item_type)}
                  </span>
                  <p className="text-xs font-semibold text-slate-900 truncate">{fav.label}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={resolveLink(fav)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium inline-flex items-center gap-1 transition"
                  >
                    Abrir <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFavorite(fav.id)}
                    title="Remover favorito"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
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
