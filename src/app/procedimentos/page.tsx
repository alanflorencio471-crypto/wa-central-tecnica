'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserRole } from '@/modules/iam/types';
import {
  Wrench,
  Search,
  CheckSquare,
  Square,
  ShieldAlert,
  Clock,
  ChevronDown,
  ChevronRight,
  Bot,
  Loader2,
  RotateCcw,
} from 'lucide-react';

const STORAGE_KEY = 'wa_procedure_checks_v1';

export default function ProcedimentosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<UserRole>('technician');
  const [procedures, setProcedures] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q') || '';
    if (qParam) setSearchTerm(qParam);

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setCheckedSteps(JSON.parse(raw));
    } catch {}

    async function loadProcedures() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const [{ data: prof }, { data: r }] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', user.id).single(),
          supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
        ]);
        if (prof?.full_name) setUserName(prof.full_name);
        const metaRole = user.app_metadata?.role;
        setRole((metaRole === 'commercial' ? 'commercial' : r?.role || 'technician') as UserRole);
      }

      const { data: procs } = await supabase
        .from('technical_procedures')
        .select('*, manufacturers(name), procedure_steps(*)')
        .eq('is_published', true)
        .order('title', { ascending: true });

      setProcedures(procs || []);
      setLoading(false);
    }
    loadProcedures();
  }, []);

  function toggleStep(stepKey: string) {
    setCheckedSteps((prev) => {
      const next = { ...prev, [stepKey]: !prev[stepKey] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  function clearProcedureChecks(procId: string) {
    setCheckedSteps((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (k.startsWith(`${procId}-`)) delete next[k];
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }

  const categories = useMemo(
    () => Array.from(new Set(procedures.map((p) => p.category).filter(Boolean))).sort(),
    [procedures]
  );

  const filtered = procedures.filter((p) => {
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      (p.title || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.compatible_equipments || '').toLowerCase().includes(q) ||
      (p.manufacturers?.name || '').toLowerCase().includes(q)
    );
  });

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-4">
        <PageHeader
          title="Procedimentos & Checklists"
          description="Roteiros passo a passo para instalação, vácuo, carga de fluido, higienização e testes."
        />

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar procedimento (ex: vácuo R-32, turbina, teste IPM, brasagem)..."
                className="w-full h-9 pl-9 pr-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>

            {categories.length > 0 && (
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filtrar por categoria"
                className="h-9 px-3 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-medium focus:outline-none focus:border-sky-500"
              >
                <option value="all">Todas as categorias</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando procedimentos...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Wrench className="w-5 h-5" />}
            title="Nenhum procedimento encontrado"
            description="Solicite um roteiro passo a passo diretamente à IA Técnica."
            action={
              <Link
                href={`/assistente?q=${encodeURIComponent(
                  `Monte um checklist técnico passo a passo com ferramentas e cuidados de segurança para: ${searchTerm || 'instalação e vácuo de split inverter'}`
                )}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
              >
                <Bot className="w-3.5 h-3.5" /> Gerar Roteiro na IA Técnica
              </Link>
            }
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {filtered.map((proc) => {
              const isOpen = expandedId === proc.id;
              const steps = Array.isArray(proc.procedure_steps)
                ? [...proc.procedure_steps].sort((a, b) => a.step_number - b.step_number)
                : [];
              const doneCount = steps.filter((st: any) => checkedSteps[`${proc.id}-${st.id}`]).length;

              const accentCls =
                steps.length > 0 && doneCount === steps.length
                  ? 'border-l-4 border-l-emerald-500 bg-emerald-50/20'
                  : doneCount > 0
                  ? 'border-l-4 border-l-amber-500 bg-amber-50/20'
                  : 'border-l-4 border-l-slate-200';

              return (
                <div key={proc.id} className={accentCls}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : proc.id)}
                    className="w-full px-4 py-3.5 flex items-start justify-between gap-3 text-left hover:bg-slate-50/80 transition"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {proc.manufacturers?.name && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-semibold">
                            {proc.manufacturers.name}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium">
                          {proc.category}
                        </span>
                        {proc.estimated_minutes && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="w-3 h-3" /> {proc.estimated_minutes} min
                          </span>
                        )}
                      </div>
                      <h2 className="text-sm font-semibold text-slate-900">{proc.title}</h2>
                      <p className="text-xs text-slate-500">{proc.description}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-0.5">
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                          doneCount > 0 && doneCount === steps.length
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {doneCount}/{steps.length}
                      </span>
                      <span className="text-slate-400">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-3 bg-slate-50/50 border-t border-slate-100 space-y-3">
                      {proc.safety_alerts && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-start gap-2 text-xs text-amber-900">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{proc.safety_alerts}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        {Array.isArray(proc.required_tools) && proc.required_tools.length > 0 ? (
                          <div>
                            <strong className="text-slate-700">Ferramentas:</strong>{' '}
                            <span className="text-slate-600">{proc.required_tools.join(', ')}</span>
                          </div>
                        ) : (
                          <span />
                        )}
                        {doneCount > 0 && (
                          <button
                            type="button"
                            onClick={() => clearProcedureChecks(proc.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                          >
                            <RotateCcw className="w-3 h-3" /> Limpar marcações
                          </button>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        {steps.map((st: any) => {
                          const key = `${proc.id}-${st.id}`;
                          const done = !!checkedSteps[key];
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => toggleStep(key)}
                              className={`w-full text-left p-3 rounded-lg border flex items-start gap-2.5 transition ${
                                done
                                  ? 'bg-emerald-50/70 border-emerald-200 text-slate-500'
                                  : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'
                              }`}
                            >
                              {done ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <div className="text-xs space-y-0.5">
                                <p className={`font-semibold ${done ? 'line-through' : ''}`}>
                                  {st.step_number}. {st.title}
                                </p>
                                <p className="whitespace-pre-line leading-relaxed">{st.instruction}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
