import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { AirVent, Search, Cpu, Snowflake, FileText, Bot } from 'lucide-react';

export default async function EquipamentosPage({
  searchParams,
}: {
  searchParams: { marca?: string; q?: string; tech?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, supabase } = ctx;

  const { data: manufacturers } = await supabase
    .from('manufacturers')
    .select('id, name, slug')
    .eq('active', true)
    .order('name');

  let query = supabase
    .from('equipment_models')
    .select(
      'id, model_code, line_name, capacity_btu, technology, refrigerant_type, voltage, category, manufacturers(name, slug), equipment_types(name)'
    )
    .eq('active', true)
    .order('model_code', { ascending: true });

  if (searchParams.marca) {
    const selectedMfg = (manufacturers || []).find((m) => m.slug === searchParams.marca);
    if (selectedMfg) {
      query = query.eq('manufacturer_id', selectedMfg.id);
    }
  }

  if (searchParams.tech) {
    query = query.eq('technology', searchParams.tech);
  }

  if (searchParams.q) {
    const term = searchParams.q.trim();
    query = query.or(`model_code.ilike.%${term}%,line_name.ilike.%${term}%`);
  }

  const { data: models } = await query;

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        <div className="bg-[#091E3A] text-white rounded-2xl p-6 shadow-md">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider mb-1">
            <AirVent className="w-4 h-4" /> Biblioteca de Modelos
          </div>
          <h1 className="text-2xl font-bold">Catálogo de Equipamentos</h1>
          <p className="text-xs text-sky-100/80 mt-1">
            Consulte especificações técnicas, capacidade em BTUs, tecnologia e fluido refrigerante por modelo.
          </p>

          <form method="GET" className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                name="q"
                defaultValue={searchParams.q || ''}
                placeholder="Buscar código do modelo (ex: S4-Q12JA31A)..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium"
              />
            </div>
            <select
              name="marca"
              defaultValue={searchParams.marca || ''}
              className="px-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium"
            >
              <option value="">Todas as marcas</option>
              {(manufacturers || []).map((m) => (
                <option key={m.id} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                name="tech"
                defaultValue={searchParams.tech || ''}
                className="flex-1 px-3 py-2.5 rounded-xl bg-white text-slate-900 text-xs font-medium"
              >
                <option value="">Tecnologia</option>
                <option value="Inverter">Inverter</option>
                <option value="Convencional On/Off">On/Off</option>
                <option value="VRF/VRV">VRF/VRV</option>
                <option value="Chiller">Chiller</option>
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

        {models && models.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {models.map((item: any) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sky-700 uppercase">
                      {item.manufacturers?.name}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                      {item.equipment_types?.name}
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-slate-900">{item.model_code}</h2>
                  {item.line_name && (
                    <p className="text-xs text-slate-500">Linha: {item.line_name}</p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Capacidade</span>
                      <span className="font-bold text-slate-800">
                        {item.capacity_btu ? `${item.capacity_btu.toLocaleString('pt-BR')} BTUs` : 'Não inf.'}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Tecnologia</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-sky-600" /> {item.technology}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Fluido / Gás</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Snowflake className="w-3 h-3 text-cyan-600" /> {item.refrigerant_type || 'Consultar manual'}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-lg border border-slate-100">
                      <span className="text-[10px] text-slate-400 block">Tensão</span>
                      <span className="font-bold text-slate-800">{item.voltage || '220V'}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                  <Link
                    href={`/manuais?marca=${item.manufacturers?.slug || ''}&q=${encodeURIComponent(item.model_code)}`}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <FileText className="w-3.5 h-3.5" /> Manuais
                  </Link>
                  <Link
                    href="/assistente"
                    className="flex-1 py-2 px-3 rounded-xl bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  >
                    <Bot className="w-3.5 h-3.5 text-sky-400" /> Perguntar IA
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Nenhum modelo cadastrado para este filtro. Cadastre novos modelos no Painel Admin.
          </div>
        )}
      </div>
    </AppShell>
  );
}
