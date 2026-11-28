'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Upload, CheckCircle2, Loader2, FileText } from 'lucide-react';

interface ManufacturerOption {
  id: string;
  name: string;
}

export function BatchManualUploader({
  manufacturers,
  userId,
}: {
  manufacturers: ManufacturerOption[];
  userId: string;
}) {
  const router = useRouter();
  const [manufacturerId, setManufacturerId] = useState('');
  const [documentType, setDocumentType] = useState('Manual de instalação');
  const [customTitle, setCustomTitle] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [successCount, setSuccessCount] = useState(0);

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
      setError('Selecione o fabricante e pelo menos 1 arquivo PDF.');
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

        const docTitle =
          files.length === 1 && customTitle.trim()
            ? customTitle.trim()
            : formatTitleFromFileName(file.name);

        const { error: dbErr } = await supabase.from('documents').insert({
          manufacturer_id: manufacturerId,
          name: docTitle,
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
      setCustomTitle('');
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
            <option value="">Selecione...</option>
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

      {files.length <= 1 && (
        <div>
          <label className="font-semibold text-slate-700 block mb-1">
            Título (opcional — se vazio, usa o nome do arquivo)
          </label>
          <input
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Ex: Manual de Instalação LG Dual Inverter R32"
            className="w-full px-3 py-2 border border-slate-300 rounded-lg"
          />
        </div>
      )}

      <div>
        <label className="font-semibold text-slate-700 block mb-1">
          Selecionar 1 ou Vários Arquivos PDF (até 50MB cada) *
        </label>
        <input
          type="file"
          accept=".pdf,image/*"
          multiple
          required
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
          className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50"
        />
        {files.length > 0 && (
          <p className="text-[11px] text-sky-700 font-semibold mt-1.5 flex items-center gap-1">
            <FileText className="w-3.5 h-3.5" /> {files.length} arquivo(s) selecionado(s) para envio automático.
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={uploading}
        className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition"
      >
        {uploading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" /> {progressText || 'Enviando...'}
          </>
        ) : (
          <>
            <Upload className="w-4 h-4" /> Enviar e Publicar {files.length > 1 ? `(${files.length} Manuais)` : 'Manual'}
          </>
        )}
      </button>
    </form>
  );
}
