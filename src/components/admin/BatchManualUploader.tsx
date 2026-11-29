'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Upload, CheckCircle2, Loader2, FileText, X, Sparkles } from 'lucide-react';

interface ManufacturerOption {
  id: string;
  name: string;
}

interface QueuedFile {
  file: File;
  manufacturerId: string;
  documentType: string;
}

export function BatchManualUploader({
  manufacturers: initialManufacturers,
  userId,
}: {
  manufacturers: ManufacturerOption[];
  userId: string;
}) {
  const router = useRouter();
  const [manufacturers, setManufacturers] = useState<ManufacturerOption[]>(initialManufacturers);
  const [defaultManufacturerId, setDefaultManufacturerId] = useState('');
  const [defaultDocumentType, setDefaultDocumentType] = useState('Manual de instalação');
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [indexingExisting, setIndexingExisting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (initialManufacturers.length > 0) {
      setManufacturers(initialManufacturers);
      return;
    }

    async function loadManufacturersClientSide() {
      const supabase = createClient();
      const { data } = await supabase
        .from('manufacturers')
        .select('id, name')
        .eq('active', true)
        .order('name');
      if (data && data.length > 0) {
        setManufacturers(data);
      }
    }

    loadManufacturersClientSide();
  }, [initialManufacturers]);

  function detectManufacturerFromName(fileName: string): string {
    const normalized = fileName.toLowerCase();
    const match = manufacturers.find((m) => {
      const brand = m.name.toLowerCase();
      return new RegExp(`(^|[^a-z0-9])${brand}([^a-z0-9]|$)`, 'i').test(normalized);
    });
    return match ? match.id : defaultManufacturerId;
  }

  function detectDocTypeFromName(fileName: string): string {
    const n = fileName.toLowerCase();
    if (n.includes('service') || n.includes('serviço') || n.includes('servico')) return 'Manual de serviço';
    if (n.includes('diagram') || n.includes('esquema') || n.includes('eletric')) return 'Diagrama elétrico';
    if (n.includes('explod') || n.includes('peças') || n.includes('parts')) return 'Diagrama explodido';
    if (n.includes('catalog') || n.includes('catálogo')) return 'Catálogo técnico';
    if (n.includes('boletim') || n.includes('bulletin')) return 'Boletim técnico';
    return defaultDocumentType;
  }

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const incomingArr = Array.from(incoming);
    setQueue((prev) => {
      const existingNames = new Set(prev.map((item) => item.file.name));
      const newItems: QueuedFile[] = incomingArr
        .filter((f) => !existingNames.has(f.name))
        .map((file) => ({
          file,
          manufacturerId: detectManufacturerFromName(file.name),
          documentType: detectDocTypeFromName(file.name),
        }));
      return [...prev, ...newItems];
    });
  }

  function updateQueueItem(index: number, patch: Partial<QueuedFile>) {
    setQueue((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function removeFile(index: number) {
    setQueue((prev) => prev.filter((_, i) => i !== index));
  }

  function formatTitleFromFileName(fileName: string) {
    return fileName
      .replace(/\.pdf$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function triggerAiProcessing(documentId: string) {
    try {
      await fetch('/manual/api/documents/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId }),
      });
    } catch {
      // Falha silenciosa não bloqueia a publicação do arquivo
    }
  }

  async function handleIndexExistingDocuments() {
    setError('');
    setSuccessMsg('');
    setIndexingExisting(true);

    try {
      const supabase = createClient();
      const { data: docs, error: fetchErr } = await supabase
        .from('documents')
        .select('id, name')
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(30);

      if (fetchErr) throw new Error(fetchErr.message);
      if (!docs || docs.length === 0) {
        setSuccessMsg('Nenhum manual encontrado para indexar.');
        return;
      }

      for (let i = 0; i < docs.length; i++) {
        setProgressText(`IA lendo manual ${i + 1} de ${docs.length}: ${docs[i].name}`);
        await triggerAiProcessing(docs[i].id);
      }

      setSuccessMsg(`${docs.length} manual(is) lido(s) e indexado(s) na IA Técnica!`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Erro ao indexar manuais existentes.');
    } finally {
      setIndexingExisting(false);
      setProgressText('');
    }
  }

  async function handleBatchUpload(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (queue.length === 0) {
      setError('Adicione pelo menos 1 arquivo PDF na fila.');
      return;
    }

    const missingBrand = queue.find((item) => !item.manufacturerId);
    if (missingBrand) {
      setError(`Selecione o fabricante para o arquivo "${missingBrand.file.name}".`);
      return;
    }

    setUploading(true);
    const supabase = createClient();
    let uploaded = 0;

    try {
      for (let i = 0; i < queue.length; i++) {
        const { file, manufacturerId, documentType } = queue[i];
        setProgressText(`Enviando e lendo (${i + 1}/${queue.length}): ${file.name}`);

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${manufacturerId}/${Date.now()}_${i}_${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from('technical-manuals')
          .upload(storagePath, file, {
            contentType: file.type || 'application/pdf',
            upsert: false,
          });

        if (uploadErr) {
          throw new Error(`Falha em "${file.name}": ${uploadErr.message}`);
        }

        const { data: insertedDoc, error: dbErr } = await supabase
          .from('documents')
          .insert({
            manufacturer_id: manufacturerId,
            name: formatTitleFromFileName(file.name),
            document_type: documentType,
            origin_source: 'Fabricante Oficial',
            storage_path: storagePath,
            file_name: file.name,
            file_size_bytes: file.size,
            mime_type: file.type || 'application/pdf',
            processing_status: 'pending',
            is_active: true,
            uploaded_by: userId,
          })
          .select('id')
          .single();

        if (dbErr || !insertedDoc) {
          throw new Error(`Erro ao registrar "${file.name}": ${dbErr?.message}`);
        }

        await triggerAiProcessing(insertedDoc.id);
        uploaded++;
      }

      setSuccessMsg(`${uploaded} manual(is) enviado(s), organizado(s) e indexado(s) na IA!`);
      setQueue([]);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Erro durante o envio em lote.');
    } finally {
      setUploading(false);
      setProgressText('');
    }
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2 bg-sky-50/80 border border-sky-200 rounded-xl p-2.5">
        <span className="text-[11px] text-slate-700">
          Já subiu manuais antes? Clique ao lado para a IA ler todos:
        </span>
        <button
          type="button"
          onClick={handleIndexExistingDocuments}
          disabled={indexingExisting || uploading}
          className="px-2.5 py-1.5 rounded-lg bg-[#091E3A] hover:bg-[#102F59] disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0"
        >
          {indexingExisting ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Lendo...
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-sky-300" /> Indexar na IA
            </>
          )}
        </button>
      </div>

      <form onSubmit={handleBatchUpload} className="space-y-3">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg font-semibold">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Fabricante Padrão (opcional se vier no nome)
            </label>
            <select
              value={defaultManufacturerId}
              onChange={(e) => {
                const val = e.target.value;
                setDefaultManufacturerId(val);
                if (val) {
                  setQueue((prev) =>
                    prev.map((item) => (item.manufacturerId ? item : { ...item, manufacturerId: val }))
                  );
                }
              }}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Auto-detectar ({manufacturers.length} marcas)...</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Tipo Padrão</label>
            <select
              value={defaultDocumentType}
              onChange={(e) => setDefaultDocumentType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
            >
              <option value="Manual de instalação">Manual de instalação</option>
              <option value="Manual de serviço">Manual de serviço</option>
              <option value="Diagrama elétrico">Diagrama elétrico</option>
              <option value="Diagrama explodido">Diagrama explodido</option>
              <option value="Catálogo técnico">Catálogo técnico</option>
              <option value="Boletim técnico">Boletim técnico</option>
            </select>
          </div>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            addFiles(e.dataTransfer.files);
          }}
        >
          <label className="block cursor-pointer border-2 border-dashed border-sky-300 hover:border-sky-500 bg-sky-50/50 rounded-xl p-4 text-center transition">
            <Upload className="w-6 h-6 text-sky-600 mx-auto mb-1" />
            <span className="font-bold text-slate-800 block">
              Clique aqui ou arraste vários PDFs (mesmo de marcas diferentes)
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              A marca e o tipo são identificados automaticamente pelo nome do arquivo
            </span>
            <input
              type="file"
              accept=".pdf,image/*"
              multiple
              onChange={(e) => addFiles(e.target.files)}
              className="hidden"
            />
          </label>
        </div>

        {queue.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 max-h-56 overflow-y-auto space-y-1.5">
            <p className="text-[11px] font-bold text-sky-800 mb-1">
              Fila de envio ({queue.length} arquivo(s) — revise a marca antes de enviar):
            </p>
            {queue.map((item, idx) => (
              <div
                key={item.file.name}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200/80"
              >
                <span className="truncate flex items-center gap-1.5 text-slate-700 font-medium min-w-0 flex-1">
                  <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                  <span className="truncate">{item.file.name}</span>
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={item.manufacturerId}
                    onChange={(e) => updateQueueItem(idx, { manufacturerId: e.target.value })}
                    className={`px-2 py-1 text-[11px] border rounded-md bg-white ${
                      !item.manufacturerId ? 'border-amber-400 bg-amber-50' : 'border-slate-300'
                    }`}
                  >
                    <option value="">Marca...</option>
                    {manufacturers.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(uploading || indexingExisting) && progressText && (
          <div className="text-[11px] font-semibold text-sky-700 flex items-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> {progressText}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || indexingExisting || queue.length === 0}
          className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Processando lote...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4" /> Enviar, Organizar e Indexar {queue.length > 0 ? `(${queue.length})` : ''}
            </>
          )}
        </button>
      </form>
    </div>
  );
}
