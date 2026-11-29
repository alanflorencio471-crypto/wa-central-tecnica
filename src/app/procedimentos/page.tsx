'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import {
  Wrench,
  Search,
  CheckSquare,
  Square,
  ShieldAlert,
  Clock,
  ChevronDown,
  ChevronUp,
  Bot,
  Loader2,
} from 'lucide-react';

export default function ProcedimentosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [procedures, setProcedures] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
        if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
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
    setCheckedSteps((prev) => ({ ...prev, [stepKey]: !prev[stepKey] }));
  }

  const filtered = procedures.filter((p) => {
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
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Procedimentos Técnicos & Checklists</h1>
          <p className="text-xs text-slate-500">
            Roteiros passo a passo para instalação, vácuo, carga de fluido, higienização e testes de placa.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar procedimento (ex: vácuo R-32, retirada de turbina, teste IPM, brasagem)..."
              className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando procedimentos...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <Wrench className="w-9 h-9 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">
              Nenhum procedimento publicado para este filtro
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Solicite um roteiro passo a passo diretamente à IA Técnica enquanto a biblioteca é alimentada.
            </p>
            <Link
              href={`/assistente?q=${encodeURIComponent(
                `Monte um checklist técnico passo a passo com ferramentas e cuidados de segurança para: ${searchTerm || 'instalação e vácuo de split inverter'}`
              )}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold"
            >
              <Bot className="w-4 h-4 text-sky-400" /> Gerar Roteiro na IA Técnica
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((proc) => {
              const isOpen = expandedId === proc.id;
              const steps = Array.isArray(proc.procedure_steps)
                ? [...proc.procedure_steps].sort((a, b) => a.step_number - b.step_number)
                : [];

              return (
                <div
                  key={proc.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {proc.manufacturers?.name && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#091E3A] text-white text-[11px] font-bold">
                            {proc.manufacturers.name}
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold">
                          {proc.category}
                        </span>
                        {proc.estimated_minutes && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                            <Clock className="w-3 h-3" /> {proc.estimated_minutes} min
                          </span>
                        )}
                      </div>
                      <h2 className="text-sm font-bold text-slate-900">{proc.title}</h2>
                      <p className="text-xs text-slate-600">{proc.description}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : proc.id)}
                      className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      {isOpen ? (
                        <>
                          Fechar Passos <ChevronUp className="w-3.5 h-3.5" />
                        </>
                      ) : (
                        <>
                          Abrir Checklist ({steps.length}) <ChevronDown className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>

                  {isOpen && (
                    <div className="pt-3 border-t border-slate-100 space-y-4">
                      {proc.safety_alerts && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2 text-xs text-amber-900">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{proc.safety_alerts}</span>
                        </div>
                      )}

                      {Array.isArray(proc.required_tools) && proc.required_tools.length > 0 && (
                        <div className="text-xs">
                          <strong className="text-slate-700">Ferramentas:</strong>{' '}
                          <span className="text-slate-600">{proc.required_tools.join(', ')}</span>
                        </div>
                      )}

                      <div className="space-y-2">
                        {steps.map((st: any) => {
                          const key = `${proc.id}-${st.id}`;
                          const done = !!checkedSteps[key];
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => toggleStep(key)}
                              className={`w-full text-left p-3 rounded-xl border flex items-start gap-3 transition ${
                                done
                                  ? 'bg-emerald-50/70 border-emerald-300 text-slate-500'
                                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-sky-300'
                              }`}
                            >
                              {done ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                              )}
                              <div className="text-xs space-y-1">
                                <p className={`font-bold ${done ? 'line-through' : ''}`}>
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
