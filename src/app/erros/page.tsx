'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import {
  AlertTriangle,
  Search,
  Bot,
  Wrench,
  ShieldAlert,
  Loader2,
  BookOpen,
} from 'lucide-react';

export default function ErrosPage() {
  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [manufacturers, setManufacturers] = useState<{ id: string; name: string }[]>([]);
  const [errorCodes, setErrorCodes] = useState<any[]>([]);
  const [selectedMfg, setSelectedMfg] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
        if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
      }

      const [{ data: mfgs }, { data: codes }] = await Promise.all([
        supabase.from('manufacturers').select('id, name').eq('active', true).order('name'),
        supabase
          .from('error_codes')
          .select('*, manufacturers(name)')
          .order('code', { ascending: true }),
      ]);

      setManufacturers(mfgs || []);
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

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Códigos de Erro & Diagnóstico</h1>
          <p className="text-xs text-slate-500">
            Consulte falhas por código do display/LED, causas prováveis, testes recomendados e soluções.
          </p>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Fabricante</label>
            <select
              value={selectedMfg}
              onChange={(e) => setSelectedMfg(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Todas as marcas</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              Buscar código ou sintoma
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Ex: CH05, E1, E6, comunicação, sensor degelo, IPM..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Resultados */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando códigos de erro...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <AlertTriangle className="w-9 h-9 text-amber-500 mx-auto" />
            <p className="text-sm font-bold text-slate-800">
              Nenhum código encontrado no catálogo para este filtro
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Você pode consultar a IA Técnica diretamente informando o fabricante e o código exibido no display.
            </p>
            <Link
              href={`/assistente?q=${encodeURIComponent(
                `Qual o significado e procedimento de diagnóstico do código de erro ${searchCode || ''}?`
              )}${selectedMfg ? `&mfg=${selectedMfg}` : ''}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold"
            >
              <Bot className="w-4 h-4 text-sky-400" /> Diagnosticar com IA Técnica
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((err) => (
              <div
                key={err.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-lg bg-red-600 text-white text-xs font-extrabold tracking-wide">
                      {err.code}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#091E3A] text-white text-[11px] font-bold">
                      {err.manufacturers?.name}
                    </span>
                    {err.compatible_line && (
                      <span className="text-xs text-slate-500 font-medium">{err.compatible_line}</span>
                    )}
                  </div>

                  <Link
                    href={`/assistente?q=${encodeURIComponent(
                      `Detalhe o diagnóstico do erro ${err.code} (${err.title}) da marca ${err.manufacturers?.name || ''}`
                    )}&mfg=${err.manufacturer_id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-bold"
                  >
                    <Bot className="w-3.5 h-3.5 text-sky-600" /> Aprofundar na IA
                  </Link>
                </div>

                <div>
                  <h2 className="text-sm font-bold text-slate-900">{err.title}</h2>
                  <p className="text-xs text-slate-600 mt-1">{err.description}</p>
                </div>

                {err.safety_warning && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 flex items-start gap-2 text-[11px] text-amber-900">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>{err.safety_warning}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                    <p className="font-bold text-slate-800 flex items-center gap-1.5 mb-1">
                      <Wrench className="w-3.5 h-3.5 text-sky-600" /> Procedimento & Testes
                    </p>
                    <p className="text-slate-600 whitespace-pre-line">
                      {err.diagnostic_procedure || err.recommended_tests || 'Conforme manual de serviço.'}
                    </p>
                  </div>

                  <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-200/70">
                    <p className="font-bold text-emerald-900 flex items-center gap-1.5 mb-1">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" /> Soluções Possíveis
                    </p>
                    <p className="text-slate-700 whitespace-pre-line">
                      {err.possible_solutions || 'Verificar componentes descritos no diagnóstico.'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
