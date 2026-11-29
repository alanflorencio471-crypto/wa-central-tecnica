'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Upload, CheckCircle2, Loader2, FileText, X } from 'lucide-react';

interface ManufacturerOption {
  id: string;
  name: string;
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
  const [manufacturerId, setManufacturerId] = useState('');
  const [documentType, setDocumentType] = useState('Manual de instalação');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [successCount, setSuccessCount] = useState(0);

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

  function addFiles(incoming: FileList | null) {
    if (!incoming) return;
    const newFiles = Array.from(incoming);
    setFiles((prev) => {
      const existingNames = new Set(prev.map((f) => f.name));
      const unique = newFiles.filter((f) => !existingNames.has(f.name));
      return [...prev, ...unique];
    });
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  function formatTitleFromFileName(fileName: string) {
    return fileName
      .replace(/\.pdf$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function handleBatchUpload(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccessCount(0);

    if (!manufacturerId || files.length === 0) {
      setError('Selecione o fabricante e adicione pelo menos 1 arquivo PDF.');
      return;
    }

    setUploading(true);
    const supabase = createClient();
    let uploaded = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setProgressText(`Enviando ${i + 1} de ${files.length}: ${file.name}`);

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

        const { error: dbErr } = await supabase.from('documents').insert({
          manufacturer_id: manufacturerId,
          name: formatTitleFromFileName(file.name),
          document_type: documentType,
          origin_source: 'Fabricante Oficial',
          storage_path: storagePath,
          file_name: file.name,
          file_size_bytes: file.size,
          mime_type: file.type || 'application/pdf',
          processing_status: 'completed',
          is_active: true,
          uploaded_by: userId,
        });

        if (dbErr) {
          throw new Error(`Erro ao registrar "${file.name}": ${dbErr.message}`);
        }

        uploaded++;
      }

      setSuccessCount(uploaded);
      setFiles([]);
      setProgressText('');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Erro durante o envio em lote.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleBatchUpload} className="space-y-3 text-xs">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg font-semibold">
          {error}
        </div>
      )}

      {successCount > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {successCount} manual(is) enviado(s) e publicado(s) com sucesso!
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="font-semibold text-slate-700 block mb-1">Fabricante *</label>
          <select
            value={manufacturerId}
            onChange={(e) => setManufacturerId(e.target.value)}
            required
            className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Selecione ({manufacturers.length} disponíveis)...</option>
            {manufacturers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-semibold text-slate-700 block mb-1">Tipo de Documento</label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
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
            Clique aqui ou arraste vários PDFs para esta caixa
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            Segure Ctrl ou Shift para marcar vários arquivos de uma vez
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

      {files.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 max-h-40 overflow-y-auto space-y-1">
          <p className="text-[11px] font-bold text-sky-800 mb-1">
            Fila de envio ({files.length} arquivo(s)):
          </p>
          {files.map((f, idx) => (
            <div key={f.name} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80">
              <span className="truncate flex items-center gap-1.5 text-slate-700">
                <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0" /> {f.name}
              </span>
              <button
                type="button"
                onClick={() => removeFile(idx)}
                className="text-slate-400 hover:text-red-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="submit"
        disabled={uploading || files.length === 0}
        className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition"
      >
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> {progressText || 'Enviando...'}
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" /> Enviar e Publicar {files.length > 0 ? `(${files.length} Manuais)` : ''}
          </>
        )}
      </button>
    </form>
  );
}
