'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  Search,
  Edit2,
  Sparkles,
  Trash2,
  Loader2,
  X,
  Check,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';
import { updateDocumentAction, deleteDocumentAction } from '@/app/admin/manual-actions';

interface Manufacturer {
  id: string;
  name: string;
}

export interface PublishedDocItem {
  id: string;
  name: string;
  document_type: string;
  file_name?: string;
  storage_path?: string | null;
  manufacturer_id?: string | null;
  related_models_text?: string | null;
  created_at?: string;
  manufacturers?: { id?: string; name: string } | null;
}

const DOCUMENT_TYPES = [
  'Manual de instalação',
  'Manual de serviço',
  'Manual do usuário',
  'Catálogo técnico',
  'Diagrama elétrico',
  'Diagrama eletrônico',
  'Diagrama explodido',
  'Lista de peças',
  'Boletim técnico',
  'Procedimentos de manutenção',
  'Documentação de placas eletrônicas',
  'Esquemas frigoríficos',
  'Documentação de equipamentos comerciais',
];

export function PublishedManualsManager({
  initialDocuments,
  manufacturers,
}: {
  initialDocuments: PublishedDocItem[];
  manufacturers: Manufacturer[];
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<PublishedDocItem[]>(initialDocuments);
  useEffect(() => {
    setDocs(initialDocuments);
  }, [initialDocuments]);
  const [search, setSearch] = useState('');
  const [mfgFilter, setMfgFilter] = useState('');

  // Estados de ações
  const [editingDoc, setEditingDoc] = useState<PublishedDocItem | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    manufacturerId: '',
    documentType: '',
    relatedModelsText: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [reprocessingId, setReprocessingId] = useState<string | null>(null);
  const [deletingDoc, setDeletingDoc] = useState<PublishedDocItem | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  function showMsg(text: string, type: 'ok' | 'err' = 'ok') {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  }

  // Filtro em tempo real
  const filtered = docs.filter((d) => {
    const q = search.toLowerCase().trim();
    const matchesSearch =
      !q ||
      d.name.toLowerCase().includes(q) ||
      (d.file_name && d.file_name.toLowerCase().includes(q)) ||
      (d.manufacturers?.name && d.manufacturers.name.toLowerCase().includes(q)) ||
      (d.related_models_text && d.related_models_text.toLowerCase().includes(q)) ||
      d.document_type.toLowerCase().includes(q);

    const matchesMfg = !mfgFilter || d.manufacturer_id === mfgFilter;
    return matchesSearch && matchesMfg;
  });

  // 1. Abrir edição
  function handleOpenEdit(doc: PublishedDocItem) {
    setEditingDoc(doc);
    setEditForm({
      name: doc.name,
      manufacturerId: doc.manufacturer_id || '',
      documentType: doc.document_type || 'Manual de serviço',
      relatedModelsText: doc.related_models_text || '',
    });
  }

  // Salvar edição
  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingDoc) return;
    setSavingEdit(true);

    try {
      const res = await updateDocumentAction({
        documentId: editingDoc.id,
        name: editForm.name,
        manufacturerId: editForm.manufacturerId || null,
        documentType: editForm.documentType,
        relatedModelsText: editForm.relatedModelsText || null,
      });

      if (!res.ok) {
        showMsg(res.error || 'Erro ao salvar alterações.', 'err');
      } else {
        const mfgName = manufacturers.find((m) => m.id === editForm.manufacturerId)?.name || 'Geral';
        setDocs((prev) =>
          prev.map((d) =>
            d.id === editingDoc.id
              ? {
                  ...d,
                  name: editForm.name,
                  manufacturer_id: editForm.manufacturerId || null,
                  document_type: editForm.documentType,
                  related_models_text: editForm.relatedModelsText || null,
                  manufacturers: { name: mfgName },
                }
              : d
          )
        );
        showMsg('Manual atualizado com sucesso!');
        setEditingDoc(null);
        router.refresh();
      }
    } catch (err: any) {
      showMsg(err.message || 'Erro inesperado.', 'err');
    } finally {
      setSavingEdit(false);
    }
  }

  // 2. Reprocessar IA
  async function handleReprocess(doc: PublishedDocItem) {
    if (reprocessingId) return;
    setReprocessingId(doc.id);

    try {
      const res = await fetch('/manual/api/documents/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId: doc.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        showMsg(`Falha ao reprocessar: ${data.error || 'Erro interno'}`, 'err');
      } else {
        showMsg(`Manual "${doc.name}" reprocessado com sucesso pela IA!`);
        router.refresh();
      }
    } catch {
      showMsg('Erro de conexão ao acionar o processamento de IA.', 'err');
    } finally {
      setReprocessingId(null);
    }
  }

  // 3. Confirmar e Excluir
  async function handleConfirmDelete() {
    if (!deletingDoc) return;
    setDeletingLoading(true);

    try {
      const res = await deleteDocumentAction({
        documentId: deletingDoc.id,
        storagePath: deletingDoc.storage_path,
      });

      if (!res.ok) {
        showMsg(res.error || 'Erro ao excluir documento.', 'err');
      } else {
        setDocs((prev) => prev.filter((d) => d.id !== deletingDoc.id));
        showMsg(`Manual "${deletingDoc.name}" excluído do sistema e do storage.`);
        setDeletingDoc(null);
        router.refresh();
      }
    } catch (err: any) {
      showMsg(err.message || 'Erro ao excluir.', 'err');
    } finally {
      setDeletingLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-sky-600" /> Manuais Publicados ({docs.length})
          </h2>
          <p className="text-[11px] text-slate-500">
            Gerencie, edite metadados, reprocesse na IA ou exclua arquivos da biblioteca.
          </p>
        </div>

        {feedback && (
          <div
            className={`text-xs px-3 py-1.5 rounded-lg border font-medium ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Barra de busca rápida e filtro */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="sm:col-span-2 relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, marca, modelo ou tipo..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-500"
          />
        </div>
        <div>
          <select
            value={mfgFilter}
            onChange={(e) => setMfgFilter(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
          >
            <option value="">Todas as Marcas</option>
            {manufacturers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista de Manuais */}
      {filtered.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-100">
          Nenhum manual encontrado para o filtro aplicado.
        </div>
      ) : (
        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white shadow-sm">
          {filtered.map((d) => {
            const isReprocessing = reprocessingId === d.id;
            return (
              <div
                key={d.id}
                className="p-3 hover:bg-slate-50/70 transition flex flex-col md:flex-row md:items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 break-words leading-tight">
                      {d.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                      {d.manufacturers?.name || 'Marca não informada'}
                    </span>
                    <span>•</span>
                    <span className="text-slate-600">{d.document_type}</span>
                    {d.related_models_text && (
                      <>
                        <span>•</span>
                        <span className="text-slate-500 truncate max-w-xs" title={d.related_models_text}>
                          Modelos: {d.related_models_text}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* 3 Botões de Ação */}
                <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(d)}
                    title="Editar título e metadados"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-medium text-[11px] shadow-sm transition"
                  >
                    <Edit2 className="w-3 h-3 text-sky-600" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    disabled={isReprocessing}
                    onClick={() => handleReprocess(d)}
                    title="Reprocessar na IA Gemini"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-700 font-medium text-[11px] transition disabled:opacity-50"
                  >
                    {isReprocessing ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-purple-600" />
                        <span>IA...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3 text-purple-600" />
                        <span>Reprocessar IA</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingDoc(d)}
                    title="Excluir manual do sistema"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-medium text-[11px] transition"
                  >
                    <Trash2 className="w-3 h-3 text-red-600" />
                    <span>Excluir</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Edição */}
      {editingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-sky-600" /> Editar Manual Publicado
              </h3>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Título do Documento *</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="Ex: LG | Split Hi-Wall Dual Inverter | 9.000 a 12.000 BTUs | Manual de instalação"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fabricante</label>
                  <select
                    value={editForm.manufacturerId}
                    onChange={(e) => setEditForm({ ...editForm, manufacturerId: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="">Geral / Sem Fabricante</option>
                    {manufacturers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tipo de Documento</label>
                  <select
                    value={editForm.documentType}
                    onChange={(e) => setEditForm({ ...editForm, documentType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    {DOCUMENT_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Modelos Relacionados (separados por vírgula)
                </label>
                <input
                  type="text"
                  value={editForm.relatedModelsText}
                  onChange={(e) => setEditForm({ ...editForm, relatedModelsText: e.target.value })}
                  placeholder="Ex: S4-Q09WA51A, S4-Q12JA31A"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="px-3.5 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 font-medium text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-4 py-2 bg-[#091E3A] hover:bg-[#102F59] text-white font-bold rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Salvando...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Salvar Alterações
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {deletingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl border border-red-200 max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-sm font-bold text-slate-900">Excluir Manual Definitivamente?</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tem certeza de que deseja remover o documento{' '}
                <span className="font-semibold text-slate-800">
                  &ldquo;{deletingDoc.name}&rdquo;
                </span>
                ?
              </p>
              <p className="text-[11px] text-red-600 font-medium pt-1">
                Esta ação apagará o PDF do storage e todas as páginas indexadas da IA.
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={deletingLoading}
                onClick={() => setDeletingDoc(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl hover:bg-slate-50 font-medium text-xs text-slate-700"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingLoading}
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition disabled:opacity-50"
              >
                {deletingLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Excluindo...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" /> Sim, Excluir Manual
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
