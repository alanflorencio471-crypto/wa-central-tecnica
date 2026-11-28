import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import {
  Wrench,
  Search,
  ShieldAlert,
  Clock,
  CheckCircle2,
  Hammer,
  Bot,
} from 'lucide-react';

const CATEGORIES = [
  'Instalação',
  'Desmontagem',
  'Higienização',
  'Manutenção preventiva',
  'Manutenção corretiva',
  'Diagnóstico',
  'Testes elétricos',
  'Testes frigoríficos',
  'Comissionamento',
];

export default async function ProcedimentosPage({
  searchParams,
}: {
  searchParams: { cat?: string; q?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, supabase } = ctx;

  let query = supabase
    .from('technical_procedures')
    .select(
      `
      id,
      title,
      category,
      description,
      compatible_equipments,
      required_tools,
      ppe_required,
      difficulty,
      estimated_minutes,
      safety_alerts,
      final_tests,
      technical_references,
      manufacturers(name),
      procedure_steps(step_number, title, instruction, warning_note)
      `
    )
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  if (searchParams.cat) {
    query = query.eq('category', searchParams.cat);
  }

  if (searchParams.q) {
    const term = searchParams.q.trim();
    query = query.or(
      `title.ilike.%${term}%,description.ilike.%${term}%,compatible_equipments.ilike.%${term}%`
    );
  }

  const { data: procedures } = await query;

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        <div className="bg-[#091E3A] text-white rounded-2xl p-6 shadow-md">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider mb-1">
            <Wrench className="w-4 h-4" /> Guias Práticos de Campo
          </div>
          <h1 className="text-2xl font-bold">Procedimentos Técnicos HVAC</h1>
          <p className="text-xs text-sky-100/80 mt-1">
            Sequências padronizadas de desmontagem, vácuo, testes elétricos, higienização e comissionamento.
          </p>

          <form method="GET" className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                name="q"
                defaultValue={searchParams.q || ''}
                placeholder="Ex: desmontagem turbina, vácuo R32, teste compressor, limpeza..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium"
              />
            </div>
            <div className="flex gap-2">
              <select
                name="cat"
                defaultValue={searchParams.cat || ''}
                className="flex-1 px-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium"
              >
                <option value="">Todas categorias</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs rounded-xl transition"
              >
                Filtrar
              </button>
            </div>
          </form>
        </div>

        {procedures && procedures.length > 0 ? (
          <div className="space-y-4">
            {procedures.map((proc: any) => {
              const sortedSteps = [...(proc.procedure_steps || [])].sort(
                (a, b) => a.step_number - b.step_number
              );

              return (
                <article
                  key={proc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[11px] font-bold">
                          {proc.category}
                        </span>
                        {proc.manufacturers?.name && (
                          <span className="text-xs font-bold text-slate-600">
                            {proc.manufacturers.name}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500 capitalize">
                          • Nível: {proc.difficulty}
                        </span>
                        {proc.estimated_minutes && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="w-3 h-3" /> ~{proc.estimated_minutes} min
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-extrabold text-slate-900">{proc.title}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Aplicação: {proc.compatible_equipments}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{proc.description}</p>

                  {proc.safety_alerts && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-950">
                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Alerta de Segurança: </span>
                        {proc.safety_alerts}
                      </div>
                    </div>
                  )}

                  {proc.required_tools && proc.required_tools.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="font-bold text-slate-700 inline-flex items-center gap-1 mr-1">
                        <Hammer className="w-3.5 h-3.5 text-sky-600" /> Ferramentas:
                      </span>
                      {proc.required_tools.map((tool: string, idx: number) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  )}

                  {sortedSteps.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Sequência de Execução
                      </h3>
                      <ol className="space-y-2">
                        {sortedSteps.map((step: any) => (
                          <li
                            key={step.step_number}
                            className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs space-y-1"
                          >
                            <p className="font-bold text-slate-900">
                              {step.step_number}. {step.title}
                            </p>
                            <p className="text-slate-700 whitespace-pre-line">{step.instruction}</p>
                            {step.warning_note && (
                              <p className="text-[11px] font-semibold text-amber-800 pt-1">
                                Atenção: {step.warning_note}
                              </p>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {proc.final_tests && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Verificação Final: </span>
                        {proc.final_tests}
                      </div>
                    </div>
                  )}

                  <p className="text-[10px] text-slate-400">
                    Referência: {proc.technical_references}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <p className="text-xs text-slate-600">
              Nenhum procedimento cadastrado para este filtro ainda. Você pode pedir o passo a passo detalhado direto para a IA Técnica em tempo real.
            </p>
            <Link
              href="/assistente"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold transition"
            >
              <Bot className="w-4 h-4 text-sky-400" /> Consultar Passo a Passo na IA Técnica
            </Link>
          </div>
        )}
      </div>
    </AppShell>
  );
}
