'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { FavoriteButton } from '@/components/FavoriteButton';
import {
  BookOpen,
  Eye,
  Download,
  Search,
  FileText,
  X,
  Loader2,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';

function ManuaisContent() {
  const searchParams = useSearchParams();
  const initialDocId = searchParams.get('doc') || '';

  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [manufacturers, setManufacturers] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedMfg, setSelectedMfg] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const [activeDoc, setActiveDoc] = useState<any | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [viewerError, setViewerError] = useState<string | null>(null);
  const [loadingViewer, setLoadingViewer] = useState(false);

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: prof } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
        const { data: r } = await supabase.from('user_roles').select('role').eq('user_id', user.id).single();
        if (prof?.full_name) setUserName(prof.full_name);
        if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
      }

      const [{ data: mfgs }, { data: docs }] = await Promise.all([
        supabase.from('manufacturers').select('id, name, slug').eq('active', true).order('name'),
        supabase
          .from('documents')
          .select('*, manufacturers(name), equipment_models(model_code)')
          .eq('is_active', true)
          .order('created_at', { ascending: false }),
      ]);

      setManufacturers(mfgs || []);
      setDocuments(docs || []);
      setLoading(false);

      if (initialDocId && docs) {
        const target = docs.find((d: any) => d.id === initialDocId);
        if (target) openDocument(target, false);
      }
    }
    loadData();
  }, [initialDocId]);

  async function openDocument(doc: any, forceDownload = false) {
    if (!forceDownload) {
      setActiveDoc(doc);
      setSignedUrl(null);
      setViewerError(null);
      setLoadingViewer(true);
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.storage
        .from('technical-manuals')
        .createSignedUrl(doc.storage_path, 3600, {
          download: forceDownload ? doc.file_name || true : false,
        });

      if (error || !data?.signedUrl) {
        const msg = error?.message || 'Não foi possível gerar o link de acesso ao PDF.';
        if (forceDownload) {
          alert(msg);
        } else {
          setViewerError(msg);
          setLoadingViewer(false);
        }
        return;
      }

      if (forceDownload) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
      } else {
        setSignedUrl(data.signedUrl);
        setLoadingViewer(false);
      }
    } catch (err: any) {
      const msg = err?.message || 'Erro de rede ao carregar o manual.';
      if (forceDownload) {
        alert(msg);
      } else {
        setViewerError(msg);
        setLoadingViewer(false);
      }
    }
  }

  const filteredDocs = documents.filter((d) => {
    if (selectedMfg && d.manufacturer_id !== selectedMfg) return false;
    if (selectedType && d.document_type !== selectedType) return false;
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      const matchName = (d.name || '').toLowerCase().includes(s);
      const matchModels = (d.related_models_text || '').toLowerCase().includes(s);
      const matchMfg = (d.manufacturers?.name || '').toLowerCase().includes(s);
      if (!matchName && !matchModels && !matchMfg) return false;
    }
    return true;
  });

  return (
    <AppShell userName={userName} role={role}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Central de Manuais & Documentos Técnicos</h1>
            <p className="text-xs text-slate-500">
              Manuais de instalação, serviço, diagramas elétricos/eletrônicos, vistas explodidas e boletins técnicos.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl self-start">
            <ShieldCheck className="w-4 h-4" /> Armazenamento Privado Protegido
          </div>
        </div>

        {/* Visualizador de Documento Integrado */}
        {activeDoc && (
          <div className="bg-white rounded-2xl border-2 border-sky-500 shadow-xl overflow-hidden">
            <div className="bg-[#091E3A] text-white px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-sky-300 font-semibold">
                  {activeDoc.manufacturers?.name} • {activeDoc.document_type}{' '}
                  {activeDoc.version ? `• v${activeDoc.version}` : ''}
                </p>
                <h2 className="text-sm font-bold truncate">{activeDoc.name}</h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {signedUrl && (
                  <a
                    href={signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Abrir Nova Aba
                  </a>
                )}
                {(activeDoc.allow_download || role === 'admin') && (
                  <button
                    type="button"
                    onClick={() => openDocument(activeDoc, true)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Baixar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveDoc(null);
                    setSignedUrl(null);
                    setViewerError(null);
                  }}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                  aria-label="Fechar visualizador"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-slate-50 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200">
              <span>
                <strong>Origem:</strong> {activeDoc.origin_source}
              </span>
              <span>
                <strong>Modelos relacionados:</strong>{' '}
                {activeDoc.related_models_text || activeDoc.equipment_models?.model_code || 'Conforme manual'}
              </span>
            </div>

            <div className="h-[75vh] bg-slate-900 flex items-center justify-center">
              {loadingViewer ? (
                <div className="text-white text-xs flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-sky-400" /> Gerando acesso seguro ao documento...
                </div>
              ) : viewerError ? (
                <div className="text-center p-6 max-w-md space-y-2">
                  <p className="text-red-400 text-xs font-bold">Falha ao abrir o PDF</p>
                  <p className="text-slate-300 text-xs">{viewerError}</p>
                </div>
              ) : signedUrl ? (
                <object
                  data={`${signedUrl}#toolbar=1&view=FitH`}
                  type="application/pdf"
                  className="w-full h-full bg-white"
                >
                  <iframe
                    src={signedUrl}
                    title={activeDoc.name}
                    className="w-full h-full border-0 bg-white"
                  />
                </object>
              ) : (
                <p className="text-slate-300 text-xs">Selecione um documento para visualizar.</p>
              )}
            </div>
          </div>
        )}

        {/* Filtros */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Fabricante</label>
            <select
              value={selectedMfg}
              onChange={(e) => setSelectedMfg(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Todos</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Tipo de Documento</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Todos os tipos</option>
              <option value="Manual de instalação">Manual de instalação</option>
              <option value="Manual de serviço">Manual de serviço</option>
              <option value="Manual do usuário">Manual do usuário</option>
              <option value="Catálogo técnico">Catálogo técnico</option>
              <option value="Diagrama elétrico">Diagrama elétrico</option>
              <option value="Diagrama eletrônico">Diagrama eletrônico</option>
              <option value="Diagrama explodido">Diagrama explodido</option>
              <option value="Lista de peças">Lista de peças</option>
              <option value="Boletim técnico">Boletim técnico</option>
              <option value="Procedimentos de manutenção">Procedimentos de manutenção</option>
              <option value="Documentação de placas eletrônicas">Documentação de placas eletrônicas</option>
              <option value="Esquemas frigoríficos">Esquemas frigoríficos</option>
              <option value="Documentação de equipamentos comerciais">Documentação de equipamentos comerciais</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Buscar por título ou modelo</label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ex: diagrama elétrico, inverter, 12000 BTUs..."
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>
          </div>
        </div>

        {/* Lista de Documentos */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" /> Carregando documentos técnicos...
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">Nenhum documento encontrado</p>
            <p className="text-xs text-slate-500 mt-1">
              O administrador pode enviar PDFs e diagramas pelo Painel Administrativo.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#091E3A] text-white text-[11px] font-bold">
                      {doc.manufacturers?.name}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold">
                      {doc.document_type}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 flex items-start gap-2">
                    <FileText className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                    <span>{doc.name}</span>
                  </h3>

                  {doc.description && (
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{doc.description}</p>
                  )}

                  <div className="mt-3 text-[11px] text-slate-500 space-y-0.5">
                    <div>
                      <strong>Modelos:</strong>{' '}
                      {doc.related_models_text || doc.equipment_models?.model_code || 'Geral / Linha'}
                    </div>
                    <div>
                      <strong>Origem:</strong> {doc.origin_source} {doc.version ? `• v${doc.version}` : ''}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <FavoriteButton itemType="document" itemId={doc.id} label={doc.name} />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openDocument(doc, false)}
                      className="px-3 py-1.5 rounded-lg bg-[#091E3A] hover:bg-[#102F59] text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Visualizar
                    </button>
                    {(doc.allow_download || role === 'admin') && (
                      <button
                        type="button"
                        onClick={() => openDocument(doc, true)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                        title="Baixar arquivo"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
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

export default function ManuaisPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Carregando...</div>}>
      <ManuaisContent />
    </Suspense>
  );
}
