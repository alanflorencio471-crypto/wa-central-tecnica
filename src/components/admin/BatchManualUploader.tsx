'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  Upload,
  CheckCircle2,
  Loader2,
  FileText,
  X,
  Sparkles,
  AlertCircle,
  Square,
  RefreshCw,
} from 'lucide-react';

interface ManufacturerOption {
  id: string;
  name: string;
}

interface QueuedFile {
  file: File;
  manufacturerId: string;
  documentType: string;
}

interface ProcessLogItem {
  id: string;
  status: 'ok' | 'error';
  message: string;
}

export function BatchManualUploader({
  manufacturers: initialManufacturers,
  userId,
}: {
  manufacturers: ManufacturerOption[];
  userId: string;
}) {
  const router = useRouter();
  const stopRef = useRef(false);

  const [manufacturers, setManufacturers] = useState<ManufacturerOption[]>(initialManufacturers);
  const [defaultManufacturerId, setDefaultManufacturerId] = useState('');
  const [defaultDocumentType, setDefaultDocumentType] = useState('Manual de instalação');
  const [queue, setQueue] = useState<QueuedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [indexingExisting, setIndexingExisting] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [logs, setLogs] = useState<ProcessLogItem[]>([]);
  const [stats, setStats] = useState<{ total: number; pending: number } | null>(null);
  const [economyMode, setEconomyMode] = useState(true);

  async function refreshIndexStats() {
    const supabase = createClient();
    const [{ data: docs }, { data: pages }] = await Promise.all([
      supabase.from('documents').select('id').eq('is_active', true).limit(500),
      supabase.from('manual_pages').select('document_id').limit(5000),
    ]);

    const indexedIds = new Set((pages || []).map((p: any) => p.document_id));
    const total = docs?.length || 0;
    const pending = (docs || []).filter((d: any) => !indexedIds.has(d.id)).length;
    setStats({ total, pending });
  }

  useEffect(() => {
    refreshIndexStats();
  }, []);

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

  function pushLog(status: 'ok' | 'error', message: string) {
    setLogs((prev) => [{ id: `${Date.now()}-${Math.random()}`, status, message }, ...prev].slice(0, 40));
  }

  async function triggerAiProcessing(documentId: string, originalLabel: string) {
    try {
      const res = await fetch('/manual/api/documents/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ documentId, discardPdfAfterExtract: economyMode }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data?.error || `Erro HTTP ${res.status}`;
        pushLog('error', `${originalLabel}: ${msg}`);
        return { ok: false, error: msg };
      }

      pushLog(
        'ok',
        `${data.newName} (${data.sectionsSaved || 1} seções extraídas)`
      );
      return { ok: true, newName: data.newName };
    } catch (err: any) {
      const msg = err?.message || 'Erro de conexão';
      pushLog('error', `${originalLabel}: ${msg}`);
      return { ok: false, error: msg };
    }
  }

  async function handleIndexDocuments(onlyPending: boolean) {
    setError('');
    setSuccessMsg('');
    setIndexingExisting(true);
    stopRef.current = false;

    try {
      const supabase = createClient();
      const [{ data: docs, error: fetchErr }, { data: pages }] = await Promise.all([
        supabase
          .from('documents')
          .select('id, name, file_name')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(500),
        supabase.from('manual_pages').select('document_id').limit(5000),
      ]);

      if (fetchErr) throw new Error(fetchErr.message);

      const indexedIds = new Set((pages || []).map((p: any) => p.document_id));
      const targets = onlyPending
        ? (docs || []).filter((d: any) => !indexedIds.has(d.id))
        : docs || [];

      if (targets.length === 0) {
        setSuccessMsg('Todos os manuais já estão lidos, indexados e padronizados na taxonomia!');
        await refreshIndexStats();
        return;
      }

      let okCount = 0;
      let errCount = 0;

      for (let i = 0; i < targets.length; i++) {
        if (stopRef.current) break;

        const doc = targets[i];
        setProgressText(`IA lendo e renomeando ${i + 1} de ${targets.length}: ${doc.name}`);
        const result = await triggerAiProcessing(doc.id, doc.name);
        if (result.ok) okCount++;
        else errCount++;
      }

      await refreshIndexStats();
      router.refresh();

      if (stopRef.current) {
        setSuccessMsg(
          `Pausado pelo administrador. Processados: ${okCount} OK, ${errCount} erro(s). Clique novamente para continuar de onde parou.`
        );
      } else {
        setSuccessMsg(
          `Concluído! ${okCount} manual(is) renomeado(s) na taxonomia e indexado(s) na IA${
            errCount > 0 ? ` (${errCount} falharam — veja o log abaixo).` : '.'
          }`
        );
      }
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

    const fallbackBrandId = defaultManufacturerId || manufacturers[0]?.id || '';
    const missingBrand = queue.find((item) => !item.manufacturerId && !fallbackBrandId);
    if (missingBrand) {
      setError(`Selecione uma marca inicial para o arquivo "${missingBrand.file.name}".`);
      return;
    }

    setUploading(true);
    stopRef.current = false;
    const supabase = createClient();
    let uploaded = 0;
    let renamed = 0;

    try {
      for (let i = 0; i < queue.length; i++) {
        if (stopRef.current) break;

        const { file, manufacturerId, documentType } = queue[i];
        const mfgId = manufacturerId || fallbackBrandId;
        setProgressText(`Enviando, conferindo e renomeando (${i + 1}/${queue.length}): ${file.name}`);

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${mfgId}/${Date.now()}_${i}_${safeName}`;

        const { error: uploadErr } = await supabase.storage
          .from('technical-manuals')
          .upload(storagePath, file, {
            contentType: file.type || 'application/pdf',
            upsert: false,
          });

        if (uploadErr) {
          pushLog('error', `${file.name}: ${uploadErr.message}`);
          continue;
        }

        const { data: insertedDoc, error: dbErr } = await supabase
          .from('documents')
          .insert({
            manufacturer_id: mfgId,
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
          pushLog('error', `${file.name}: ${dbErr?.message || 'Erro ao gravar registro'}`);
          continue;
        }

        uploaded++;
        const aiRes = await triggerAiProcessing(insertedDoc.id, file.name);
        if (aiRes.ok) renamed++;
      }

      setSuccessMsg(
        `${uploaded} manual(is) enviado(s) • ${renamed} conferido(s), renomeado(s) na taxonomia e indexado(s) na IA!`
      );
      setQueue([]);
      await refreshIndexStats();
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
      {/* PAINEL DE INDEXAÇÃO E RENOMEAÇÃO AUTOMÁTICA */}
      <div className="bg-sky-50/90 border border-sky-200 rounded-xl p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-slate-700">
            <strong className="text-slate-900">Auditoria & Taxonomia IA:</strong>{' '}
            {stats ? (
              <span>
                <strong>{stats.pending}</strong> de <strong>{stats.total}</strong> manuais pendentes de leitura e renomeação.
              </span>
            ) : (
              <span>Verificando manuais cadastrados...</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {indexingExisting ? (
              <button
                type="button"
                onClick={() => {
                  stopRef.current = true;
                }}
                className="px-2.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Square className="w-3 h-3"/> Parar
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleIndexDocuments(true)}
                  disabled={uploading}
                  className="px-2.5 py-1.5 rounded-lg bg-[#091E3A] hover:bg-[#102F59] disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300"/>
                  Indexar & Renomear Pendentes
                </button>
                <button
                  type="button"
                  onClick={() => handleIndexDocuments(false)}
                  disabled={uploading}
                  title="Relê e renomeia todos os documentos novamente"
                  className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3"/> Todos
                </button>
              </>
            )}
          </div>
        </div>
        <p className="text-[10px] text-slate-500">
          Padrão aplicado automaticamente: <strong>MARCA | Equipamento / Modelo | Potência | Tipo</strong>
        </p>
        <label className="mt-2 flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={economyMode}
            onChange={(e) => setEconomyMode(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>
            <strong>Modo Econômico (0 MB no Storage):</strong> extrair todo o texto e códigos para a IA e remover o PDF pesado do armazenamento após indexar.
          </span>
        </label>
      </div>

      <form onSubmit={handleBatchUpload} className="space-y-3">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0"/> {error}
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Marca Inicial (a IA confere e corrige após ler o PDF)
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
            <label className="font-semibold text-slate-700 block mb-1">Tipo Inicial</label>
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
            <Upload className="w-6 h-6 text-sky-600 mx-auto mb-1"/>
            <span className="font-bold text-slate-800 block">
              Clique aqui ou arraste vários PDFs (mesmo de marcas diferentes)
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              A IA lê o PDF, confere marca/equipamento/potência, renomeia e indexa automaticamente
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
              Fila de envio ({queue.length} arquivo(s)):
            </p>
            {queue.map((item, idx) => (
              <div
                key={item.file.name}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white px-2.5 py-2 rounded-lg border border-slate-200/80"
              >
                <span className="truncate flex items-center gap-1.5 text-slate-700 font-medium min-w-0 flex-1">
                  <FileText className="w-3.5 h-3.5 text-sky-600 shrink-0"/>
                  <span className="truncate">{item.file.name}</span>
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={item.manufacturerId}
                    onChange={(e) => updateQueueItem(idx, { manufacturerId: e.target.value })}
                    className="px-2 py-1 text-[11px] border border-slate-300 rounded-md bg-white"
                  >
                    <option value="">IA define...</option>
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
                    <X className="w-3.5 h-3.5"/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {(uploading || indexingExisting) && progressText && (
          <div className="text-[11px] font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2 flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0"/>
            <span className="truncate">{progressText}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || indexingExisting || queue.length === 0}
          className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin"/> Enviando e renomeando...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4"/> Enviar, Renomear na Taxonomia e Indexar{' '}
              {queue.length > 0 ? `(${queue.length})` : ''}
            </>
          )}
        </button>
      </form>

      {/* LOG EM TEMPO REAL DE AUDITORIA / RENOMEAÇÃO */}
      {logs.length > 0 && (
        <div className="bg-slate-900 text-slate-100 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1 font-mono text-[10px]">
          <p className="text-sky-300 font-bold mb-1">Log de Auditoria & Renomeação IA:</p>
          {logs.map((log) => (
            <div
              key={log.id}
              className={log.status === 'ok' ? 'text-emerald-300' : 'text-red-300'}
            >
              {log.status === 'ok' ? '✓ ' : '✗ '}
              {log.message}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
