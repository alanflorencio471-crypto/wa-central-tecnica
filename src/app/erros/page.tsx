'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { UserRole } from '@/modules/iam/types';
import {
  AlertTriangle,
  Search,
  Bot,
  Wrench,
  ShieldAlert,
  Loader2,
  BookOpen,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

export default function ErrosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<UserRole>('technician');
  const [manufacturers, setManufacturers] = useState<{ id: string; name: string; slug?: string }[]>([]);
  const [errorCodes, setErrorCodes] = useState<any[]>([]);
  const [selectedMfg, setSelectedMfg] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q') || '';
    const marcaParam = params.get('marca') || '';
    if (qParam) setSearchCode(qParam);

    async function loadErrors() {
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
        const resolvedRole = (metaRole === 'commercial' ? 'commercial' : r?.role || 'technician') as UserRole;
        setRole(resolvedRole);
      }

      const [{ data: mfgs }, { data: codes }] = await Promise.all([
        supabase.from('manufacturers').select('id, name, slug').eq('active', true).order('name'),
        supabase
          .from('error_codes')
          .select('*, manufacturers(name, slug)')
          .order('code', { ascending: true }),
      ]);

      const mfgList = mfgs || [];
      setManufacturers(mfgList);
      if (marcaParam) {
        const found = mfgList.find(
          (m: any) =>
            m.id === marcaParam ||
            (m.slug || '').toLowerCase() === marcaParam.toLowerCase() ||
            (m.name || '').toLowerCase() === marcaParam.toLowerCase()
        );
        if (found) setSelectedMfg(found.id);
      }
      setErrorCodes(codes || []);
      setLoading(false);
    }
    loadErrors();
  }, []);

  const filtered = errorCodes.filter((item) => {
    if (selectedMfg && item.manufacturer_id !== selectedMfg) return false;
    if (searchCode.trim()) {
      const q = searchCode.toLowerCase();
      const matchCode = (item.code || '').toLowerCase().includes(q);
      const matchTitle = (item.title || '').toLowerCase().includes(q);
      const matchLine = (item.compatible_line || '').toLowerCase().includes(q);
      const matchDesc = (item.description || '').toLowerCase().includes(q);
      if (!matchCode && !matchTitle && !matchLine && !matchDesc) return false;
    }
    return true;
  });

  const hasFilter = Boolean(selectedMfg || searchCode.trim());

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-4">
        <PageHeader
          title="Códigos de Erro & Diagnóstico"
          description="Consulte falhas por código do display/LED, causas prováveis e testes recomendados."
          metrics={
            !loading ? (
              <span className="text-xs text-slate-500 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                {filtered.length} {filtered.length === 1 ? 'código' : 'códigos'}
              </span>
            ) : null
          }
        />

        {/* Filtros */}
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label htmlFor="err-mfg" className="block text-[11px] font-medium text-slate-600 mb-1">
              Fabricante
            </label>
            <select
              id="err-mfg"
              value={selectedMfg}
              onChange={(e) => setSelectedMfg(e.target.value)}
              className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-sky-500"
            >
              <option value="">Todas as marcas</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex gap-2 items-end">
            <div className="flex-1">
              <label htmlFor="err-search" className="block text-[11px] font-medium text-slate-600 mb-1">
                Buscar código ou sintoma
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="err-search"
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  placeholder="Ex: CH05, E1, E6, comunicação, sensor degelo, IPM..."
                  className="w-full h-9 pl-8 pr-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
                />
              </div>
            </div>
            {hasFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedMfg('');
                  setSearchCode('');
                }}
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium shrink-0 transition"
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* Resultados em lista compacta expansível */}
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando códigos de erro...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<AlertTriangle className="w-5 h-5" />}
            title="Nenhum código encontrado para este filtro"
            description="Você pode consultar a IA Técnica informando o fabricante e o código exibido no display."
            action={
              <Link
                href={`/assistente?q=${encodeURIComponent(
                  `Qual o significado e procedimento de diagnóstico do código de erro ${searchCode || ''}?`
                )}${selectedMfg ? `&mfg=${selectedMfg}` : ''}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
              >
                <Bot className="w-3.5 h-3.5" /> Diagnosticar com IA Técnica
              </Link>
            }
          />
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
            {filtered.map((err) => {
              const isOpen = expandedId === err.id || filtered.length === 1;
              return (
                <div key={err.id} className="border-l-4 border-l-rose-500 transition">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : err.id)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-bold tracking-wide shrink-0">
                        {err.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium shrink-0">
                        {err.manufacturers?.name || 'Geral'}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{err.title}</p>
                        {err.compatible_line && (
                          <p className="text-[11px] text-slate-500 truncate">{err.compatible_line}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-slate-400 shrink-0">
                      {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 bg-slate-50/50 border-t border-slate-100 space-y-3 text-xs">
                      <p className="text-slate-600 leading-relaxed">{err.description}</p>

                      {err.safety_warning && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-start gap-2 text-[11px] text-amber-900">
                          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{err.safety_warning}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-white rounded-lg p-3 border border-slate-200">
                          <p className="font-semibold text-slate-800 flex items-center gap-1.5 mb-1">
                            <Wrench className="w-3.5 h-3.5 text-slate-500" /> Procedimento & Testes
                          </p>
                          <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                            {err.diagnostic_procedure || 'Consulte o manual de serviço do fabricante.'}
                          </p>
                        </div>

                        <div className="bg-white rounded-lg p-3 border border-slate-200">
                          <p className="font-semibold text-slate-800 flex items-center gap-1.5 mb-1">
                            <BookOpen className="w-3.5 h-3.5 text-slate-500" /> Soluções Possíveis
                          </p>
                          <p className="text-slate-600 whitespace-pre-line leading-relaxed">
                            {err.possible_solutions || 'Verifique conexões, placa e sensores conforme teste.'}
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Link
                          href={`/assistente?q=${encodeURIComponent(
                            `Detalhe o diagnóstico do erro ${err.code} (${err.title}) da marca ${err.manufacturers?.name || ''}`
                          )}&mfg=${err.manufacturer_id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                        >
                          <Bot className="w-3.5 h-3.5" /> Aprofundar na IA
                        </Link>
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
