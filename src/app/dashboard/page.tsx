import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import {
  Search,
  Bot,
  Camera,
  AirVent,
  BookOpen,
  AlertTriangle,
  Wrench,
  Star,
  Clock,
  FileText,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';

export default async function DashboardPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, supabase, user } = ctx;

  const [
    { data: manufacturers },
    { data: recentDocs },
    { data: recentModels },
    { data: favorites },
    { data: recentSearches },
  ] = await Promise.all([
    supabase.from('manufacturers').select('id, name, slug').eq('active', true).order('name'),
    supabase
      .from('documents')
      .select('id, name, document_type, created_at, manufacturers(name)')
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('equipment_models')
      .select('id, model_code, capacity_btu, technology, manufacturers(name), equipment_types(name)')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(5),
    supabase
      .from('favorites')
      .select('id, item_type, item_id, label, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(6),
    supabase
      .from('search_history')
      .select('id, query_text, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  const quickActions = [
    {
      href: '/assistente',
      title: 'Consultar com IA Técnica',
      desc: 'Pergunte sobre desmontagem, testes e manuais',
      icon: Bot,
      style: 'bg-sky-600 text-white border-sky-600 hover:bg-sky-700',
      iconStyle: 'bg-white/20 text-white',
    },
    {
      href: '/scanner',
      title: 'Identificar por Foto',
      desc: 'Fotografe a etiqueta da evaporadora/condensadora',
      icon: Camera,
      style: 'bg-[#091E3A] text-white border-[#091E3A] hover:bg-[#102F59]',
      iconStyle: 'bg-sky-400/20 text-sky-300',
    },
    {
      href: '/equipamentos',
      title: 'Equipamentos',
      desc: 'Catálogo por marca, BTU e tecnologia',
      icon: AirVent,
      style: 'bg-white text-slate-900 border-slate-200 hover:border-sky-400',
      iconStyle: 'bg-sky-50 text-sky-600',
    },
    {
      href: '/manuais',
      title: 'Manuais & Diagramas',
      desc: 'PDFs oficiais, esquemas elétricos e explodidos',
      icon: BookOpen,
      style: 'bg-white text-slate-900 border-slate-200 hover:border-sky-400',
      iconStyle: 'bg-sky-50 text-sky-600',
    },
    {
      href: '/erros',
      title: 'Códigos de Erro',
      desc: 'Diagnóstico por código, linha e fabricante',
      icon: AlertTriangle,
      style: 'bg-white text-slate-900 border-slate-200 hover:border-sky-400',
      iconStyle: 'bg-amber-50 text-amber-600',
    },
    {
      href: '/procedimentos',
      title: 'Procedimentos',
      desc: 'Passo a passo de desmontagem, vácuo e testes',
      icon: Wrench,
      style: 'bg-white text-slate-900 border-slate-200 hover:border-sky-400',
      iconStyle: 'bg-emerald-50 text-emerald-600',
    },
  ];

  function getFavoriteHref(itemType: string, itemId: string) {
    if (itemType === 'equipment') return `/equipamentos/${itemId}`;
    if (itemType === 'document') return `/manuais?doc=${itemId}`;
    if (itemType === 'error_code') return `/erros?id=${itemId}`;
    if (itemType === 'procedure') return `/procedimentos/${itemId}`;
    return '/assistente';
  }

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        <section className="bg-gradient-to-br from-[#091E3A] via-[#0F2C54] to-[#133B70] rounded-2xl p-6 sm:p-8 text-white shadow-lg">
          <div className="max-w-3xl">
            <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-sky-300 bg-white/10 px-3 py-1 rounded-full mb-3">
              W.A. Ar-Condicionado • Operação de Campo
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Olá, {profile.full_name.split(' ')[0]}. O que você precisa consultar?
            </h1>
            <p className="text-sm text-sky-100/80 mt-1">
              Pesquise por modelo, código de erro, componente ou descreva o defeito encontrado.
            </p>

            <form action="/manual/busca" method="GET" className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  name="q"
                  required
                  placeholder="Ex: Erro E6 Midea, retirar turbina LG, diagrama Daikin..."
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm rounded-xl transition shrink-0"
              >
                Pesquisar Agora
              </button>
            </form>

            {recentSearches && recentSearches.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-sky-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> Recentes:
                </span>
                {recentSearches.map((s) => (
                  <Link
                    key={s.id}
                    href={`/busca?q=${encodeURIComponent(s.query_text)}`}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
                  >
                    {s.query_text}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3">
            Acesso Rápido
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.href}
                  href={act.href}
                  className={`p-4 rounded-2xl border shadow-sm transition flex items-start gap-3.5 ${act.style}`}
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${act.iconStyle}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm flex items-center justify-between gap-1">
                      <span>{act.title}</span>
                      <ArrowRight className="w-4 h-4 opacity-60 shrink-0" />
                    </div>
                    <p className="text-xs opacity-80 mt-0.5 leading-relaxed">{act.desc}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-slate-800">Fabricantes Cadastrados</h2>
            <Link href="/equipamentos" className="text-xs font-semibold text-sky-600 hover:underline">
              Ver biblioteca completa →
            </Link>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {(manufacturers || []).map((m) => (
              <Link
                key={m.id}
                href={`/equipamentos?marca=${m.slug}`}
                className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-center text-xs font-bold text-slate-800 transition"
              >
                {m.name}
              </Link>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-600" /> Documentos Recentes
              </h2>
              <Link href="/manuais" className="text-xs font-semibold text-sky-600">
                Todos
              </Link>
            </div>
            {recentDocs && recentDocs.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {recentDocs.map((doc: any) => (
                  <li key={doc.id} className="py-2.5">
                    <Link href={`/manuais?doc=${doc.id}`} className="block group">
                      <p className="text-xs font-semibold text-slate-800 group-hover:text-sky-600 line-clamp-1">
                        {doc.name}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {doc.manufacturers?.name} • {doc.document_type}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 py-4">
                Nenhum manual publicado ainda. O administrador pode enviar PDFs em Painel Admin.
              </p>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <AirVent className="w-4 h-4 text-sky-600" /> Equipamentos Recentes
              </h2>
              <Link href="/equipamentos" className="text-xs font-semibold text-sky-600">
                Todos
              </Link>
            </div>
            {recentModels && recentModels.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {recentModels.map((eq: any) => (
                  <li key={eq.id} className="py-2.5">
                    <Link href={`/equipamentos/${eq.id}`} className="block group">
                      <p className="text-xs font-bold text-slate-800 group-hover:text-sky-600">
                        {eq.manufacturers?.name} — {eq.model_code}
                      </p>
                      <span className="text-[11px] text-slate-500">
                        {eq.equipment_types?.name} • {eq.capacity_btu ? `${eq.capacity_btu.toLocaleString('pt-BR')} BTUs` : eq.technology}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 py-4">
                Nenhum modelo cadastrado ainda na biblioteca.
              </p>
            )}
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500" /> Meus Favoritos
              </h2>
              <Link href="/favoritos" className="text-xs font-semibold text-sky-600">
                Gerenciar
              </Link>
            </div>
            {favorites && favorites.length > 0 ? (
              <ul className="divide-y divide-slate-100">
                {favorites.map((fav) => (
                  <li key={fav.id} className="py-2.5">
                    <Link
                      href={getFavoriteHref(fav.item_type, fav.item_id)}
                      className="text-xs font-semibold text-slate-800 hover:text-sky-600 line-clamp-1 block"
                    >
                      ★ {fav.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 py-4">
                Salve manuais, códigos de erro ou procedimentos para acesso rápido sem procurar novamente.
              </p>
            )}
          </section>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Segurança Operacional HVAC:</strong> Antes de qualquer intervenção elétrica ou desmontagem de placas inverter, realize a desenergização total, bloqueio e verificação de ausência de tensão (aguarde a descarga dos capacitores do barramento DC). Utilize sempre os EPIs adequados e siga a documentação oficial do fabricante.
          </div>
        </div>
      </div>
    </AppShell>
  );
}
