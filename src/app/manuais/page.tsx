import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { BookOpen, Search, FileText, Download, ExternalLink } from 'lucide-react';

export default async function ManuaisPage({
  searchParams,
}: {
  searchParams: { marca?: string; q?: string; doc?: string; page?: string };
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
    .from('documents')
    .select('id, name, document_type, file_name, storage_path, allow_download, created_at, related_models_text, description, manufacturers(name, slug)')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (searchParams.marca) {
    const selectedMfg = (manufacturers || []).find((m) => m.slug === searchParams.marca);
    if (selectedMfg) {
      query = query.eq('manufacturer_id', selectedMfg.id);
    }
  }

  const rawQ = (searchParams.q || '').trim();
  let documents: any[] = [];

  if (rawQ) {
    // Normalizações para capturar códigos complexos (ex: AS-09CR2SYDDK00_ODU -> AS-09CR2SYDDK00 e variações)
    const baseCode = rawQ.replace(/(_ODU|_IDU)$/i, '').trim();
    const cleanAlnum = rawQ.replace(/[^a-zA-Z0-9]/g, '');

    // 1. Busca abrangente no cadastro de documentos (título, modelos relacionados, nome do arquivo e descrição)
    const orFilters = [
      `name.ilike.%${rawQ}%`,
      `related_models_text.ilike.%${rawQ}%`,
      `file_name.ilike.%${rawQ}%`,
      `description.ilike.%${rawQ}%`,
    ];
    if (baseCode && baseCode !== rawQ) {
      orFilters.push(`name.ilike.%${baseCode}%`);
      orFilters.push(`related_models_text.ilike.%${baseCode}%`);
      orFilters.push(`file_name.ilike.%${baseCode}%`);
    }

    let searchQuery = query.or(orFilters.join(','));
    const { data: directResults } = await searchQuery;

    if (directResults && directResults.length > 0) {
      documents = directResults;
    } else {
      // 2. Se não achou diretamente, busca em equipment_models para descobrir o fabricante ou linha
      const { data: eqMatches } = await supabase
        .from('equipment_models')
        .select('id, manufacturer_id, line_name, model_code, manufacturers(name, slug)')
        .or(`model_code.ilike.%${rawQ}%,indoor_unit_code.ilike.%${rawQ}%,outdoor_unit_code.ilike.%${rawQ}%,model_code.ilike.%${baseCode}%`)
        .limit(5);

      if (eqMatches && eqMatches.length > 0) {
        const mfgIds = Array.from(new Set(eqMatches.map((e) => e.manufacturer_id).filter(Boolean)));
        const { data: mfgDocs } = await supabase
          .from('documents')
          .select('id, name, document_type, file_name, storage_path, allow_download, created_at, related_models_text, description, manufacturers(name, slug)')
          .eq('is_active', true)
          .in('manufacturer_id', mfgIds)
          .order('created_at', { ascending: false });

        documents = mfgDocs || [];
      } else {
        // 3. Busca nas páginas técnicas (manual_pages)
        const { data: pageMatches } = await supabase
          .from('manual_pages')
          .select('document_id')
          .or(`raw_text.ilike.%${rawQ}%,raw_text.ilike.%${baseCode}%`)
          .limit(10);

        if (pageMatches && pageMatches.length > 0) {
          const docIds = Array.from(new Set(pageMatches.map((p) => p.document_id)));
          const { data: pDocs } = await supabase
            .from('documents')
            .select('id, name, document_type, file_name, storage_path, allow_download, created_at, related_models_text, description, manufacturers(name, slug)')
            .eq('is_active', true)
            .in('id', docIds);

          documents = pDocs || [];
        }
      }
    }
  } else {
    const { data: allDocs } = await query;
    documents = allDocs || [];
  }

  const activeDoc =
    (documents || []).find((d) => d.id === searchParams.doc) || (documents && documents[0]) || null;

  let signedUrl: string | null = null;
  let storageError: string | null = null;

  if (activeDoc?.storage_path) {
    const { data: signed, error } = await supabase.storage
      .from('technical-manuals')
      .createSignedUrl(activeDoc.storage_path, 3600);

    if (error) {
      storageError = error.message;
    } else {
      signedUrl = signed?.signedUrl || null;
    }
  }

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Manuais Técnicos & Diagramas
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Consulte manuais de serviço, instalação, diagramas elétricos e vistas explodidas.
          </p>
        </div>

        <form method="GET" className="bg-white rounded-xl border border-slate-200 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="q"
              defaultValue={searchParams.q || ''}
              placeholder="Buscar por modelo, linha ou nome do manual..."
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
            />
          </div>
          <div className="flex gap-2">
            <select
              name="marca"
              defaultValue={searchParams.marca || ''}
              className="flex-1 h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-900 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="">Todas as marcas</option>
              {(manufacturers || []).map((m) => (
                <option key={m.id} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition"
            >
              Filtrar
            </button>
            {(searchParams.q || searchParams.marca) && (
              <Link
                href="/manuais"
                className="h-9 px-3 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-medium transition"
              >
                Limpar
              </Link>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* LISTA DE DOCUMENTOS */}
          <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2 max-h-[300px] lg:max-h-[650px] overflow-y-auto">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Documentos Disponíveis ({documents?.length || 0})
            </h2>

            {documents && documents.length > 0 ? (
              documents.map((doc: any) => {
                const isSelected = activeDoc?.id === doc.id;
                const params = new URLSearchParams();
                if (searchParams.marca) params.set('marca', searchParams.marca);
                if (searchParams.q) params.set('q', searchParams.q);
                params.set('doc', doc.id);

                return (
                  <Link
                    key={doc.id}
                    href={`/manuais?${params.toString()}`}
                    className={`block p-3 rounded-xl border transition ${
                      isSelected
                        ? 'bg-sky-50 border-sky-400 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-sky-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <FileText className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-sky-600' : 'text-slate-400'}`} />
                      <div className="min-w-0">
                        <p className="text-xs font-bold line-clamp-2">{doc.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {doc.manufacturers?.name} • {doc.document_type}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">
                Nenhum manual encontrado. Envie PDFs pelo Painel Admin.
              </p>
            )}
          </div>

          {/* VISUALIZADOR DE PDF / IMAGEM */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col">
            {activeDoc && signedUrl ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 mb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{activeDoc.name}</h3>
                    <p className="text-xs text-slate-500">
                      {(activeDoc as any).manufacturers?.name} • {activeDoc.document_type}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Abrir Tela Cheia
                    </a>
                    {(activeDoc.allow_download || role === 'admin') && (
                      <a
                        href={signedUrl}
                        download={activeDoc.file_name}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition"
                      >
                        <Download className="w-3.5 h-3.5" /> Baixar
                      </a>
                    )}
                  </div>
                </div>

                <object
                  data={`${signedUrl}#page=${searchParams.page || 1}&toolbar=1&view=FitH`}
                  type="application/pdf"
                  className="w-full h-[450px] sm:h-[600px] rounded-xl border border-slate-200 bg-slate-50"
                >
                  <iframe
                    src={`${signedUrl}#page=${searchParams.page || 1}`}
                    title={activeDoc.name}
                    className="w-full h-[450px] sm:h-[600px] rounded-xl border border-slate-200 bg-slate-50"
                  />
                </object>
              </>
            ) : activeDoc && storageError ? (
              <div className="h-80 flex flex-col items-center justify-center text-center p-4 gap-2">
                <p className="text-xs font-bold text-red-600">Erro ao carregar PDF: {storageError}</p>
                <p className="text-[11px] text-slate-500">
                  Verifique se a política SELECT no bucket technical-manuals está ativa no Supabase.
                </p>
              </div>
            ) : (
              <div className="h-80 flex items-center justify-center text-xs text-slate-500">
                Selecione um manual na lista ao lado para visualizar.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
