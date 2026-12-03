import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import {
  Search,
  BookOpen,
  AlertTriangle,
  AirVent,
  Wrench,
  Bot,
  ArrowRight,
} from 'lucide-react';

export default async function BuscaPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, supabase } = ctx;
  const term = (searchParams.q || '').trim();

  let docs: any[] = [];
  let errors: any[] = [];
  let models: any[] = [];
  let procedures: any[] = [];

  if (term) {
    const [resDocs, resErrors, resModels, resProcs] = await Promise.all([
      supabase
        .from('documents')
        .select('id, name, document_type, manufacturers(name)')
        .eq('is_active', true)
        .or(`name.ilike.%${term}%,related_models_text.ilike.%${term}%,file_name.ilike.%${term}%,description.ilike.%${term}%`)
        .limit(10),
      supabase
        .from('error_codes')
        .select('id, code, title, compatible_line, manufacturers(name)')
        .or(`code.ilike.%${term}%,title.ilike.%${term}%,description.ilike.%${term}%`)
        .limit(10),
      supabase
        .from('equipment_models')
        .select('id, model_code, capacity_btu, technology, manufacturers(name)')
        .eq('active', true)
        .or(`model_code.ilike.%${term}%,indoor_unit_code.ilike.%${term}%,outdoor_unit_code.ilike.%${term}%,line_name.ilike.%${term}%`)
        .limit(10),
      supabase
        .from('technical_procedures')
        .select('id, title, category, manufacturers(name)')
        .eq('is_published', true)
        .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
        .limit(10),
    ]);

    docs = resDocs.data || [];
    errors = resErrors.data || [];
    models = resModels.data || [];
    procedures = resProcs.data || [];
  }

  const totalResults = docs.length + errors.length + models.length + procedures.length;

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Busca Técnica Unificada
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pesquise simultaneamente em manuais, códigos de erro, modelos e procedimentos.
          </p>
        </div>

        <form method="GET" className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={term}
              placeholder="Digite modelo, código de erro (ex: CH05, E6), marca ou sintoma..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 sm:flex-none h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition"
            >
              Pesquisar
            </button>
            {term && (
              <Link
                href="/busca"
                className="h-9 px-3 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition"
              >
                Limpar
              </Link>
            )}
          </div>
        </form>

        {!term ? (
          <div className="bg-white rounded-xl border border-slate-200 px-6 py-10 text-center space-y-2">
            <Search className="w-6 h-6 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">Digite um termo para pesquisar</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Busque por código de erro (CH05, E1), modelo de aparelho, marca ou procedimento de campo.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {totalResults} resultado(s) encontrado(s) para <strong>&ldquo;{term}&rdquo;</strong>
              </span>
              <Link
                href={`/assistente?q=${encodeURIComponent(term)}`}
                className="inline-flex items-center gap-1.5 text-sky-700 font-medium hover:underline"
              >
                <Bot className="w-3.5 h-3.5" /> Perguntar para a IA Técnica <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* MANUAIS */}
          <section className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-sky-600" /> Manuais ({docs.length})
            </h2>
            {docs.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {docs.map((d: any) => (
                  <li key={d.id} className="py-2">
                    <Link href={`/manuais?doc=${d.id}`} className="font-bold text-slate-800 hover:text-sky-600 block">
                      {d.name}
                    </Link>
                    <span className="text-[11px] text-slate-500">
                      {d.manufacturers?.name} • {d.document_type}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 py-3">Nenhum manual encontrado.</p>
            )}
          </section>

          {/* CÓDIGOS DE ERRO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> Códigos de Erro ({errors.length})
            </h2>
            {errors.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {errors.map((e: any) => (
                  <li key={e.id} className="py-2">
                    <Link href={`/erros?q=${encodeURIComponent(e.code)}`} className="font-bold text-slate-800 hover:text-sky-600 block">
                      [{e.code}] {e.title}
                    </Link>
                    <span className="text-[11px] text-slate-500">
                      {e.manufacturers?.name} • {e.compatible_line}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 py-3">Nenhum código de erro encontrado.</p>
            )}
          </section>

          {/* EQUIPAMENTOS */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <AirVent className="w-4 h-4 text-emerald-600" /> Equipamentos ({models.length})
            </h2>
            {models.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {models.map((m: any) => (
                  <li key={m.id} className="py-2">
                    <Link href={`/equipamentos?q=${encodeURIComponent(m.model_code)}`} className="font-bold text-slate-800 hover:text-sky-600 block">
                      {m.model_code}
                    </Link>
                    <span className="text-[11px] text-slate-500">
                      {m.manufacturers?.name} • {m.technology} {m.capacity_btu ? `• ${m.capacity_btu} BTUs` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 py-3">Nenhum equipamento encontrado.</p>
            )}
          </section>

          {/* PROCEDIMENTOS */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-indigo-600" /> Procedimentos ({procedures.length})
            </h2>
            {procedures.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {procedures.map((p: any) => (
                  <li key={p.id} className="py-2">
                    <Link href={`/procedimentos?q=${encodeURIComponent(p.title)}`} className="font-bold text-slate-800 hover:text-sky-600 block">
                      {p.title}
                    </Link>
                    <span className="text-[11px] text-slate-500">
                      {p.category} {p.manufacturers?.name ? `• ${p.manufacturers.name}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400 py-3">Nenhum procedimento encontrado.</p>
            )}
          </section>
        </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
