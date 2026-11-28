'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Camera, ArrowLeft, Loader2, Sparkles, BookOpen, AlertTriangle } from 'lucide-react';

export default function ScannerPage() {
  const [preview, setPreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setMimeType(file.type || 'image/jpeg');
    setResult(null);
    setError(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleAnalyze() {
    if (!preview || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/manual/api/ai/scan-label', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: preview, mimeType }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data.analysis);
      }
    } catch {
      setError('Falha de conexão ao enviar imagem. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <header className="bg-[#091E3A] text-white px-4 py-3.5 flex items-center gap-3 shadow-md">
        <Link href="/dashboard" className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-sky-400" />
          <div>
            <h1 className="text-sm font-bold leading-tight">Scanner de Etiqueta IA</h1>
            <p className="text-[11px] text-sky-300">Identificação rápida por foto em campo</p>
          </div>
        </div>
      </header>

      <main className="max-w-2xl w-full mx-auto p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <p className="text-xs text-slate-600">
            Tire uma foto nítida da etiqueta lateral da evaporadora ou condensadora para extrair modelo, BTUs, fluido refrigerante e dados elétricos.
          </p>

          <label className="block w-full cursor-pointer border-2 border-dashed border-sky-300 hover:border-sky-500 bg-sky-50/50 rounded-2xl p-6 text-center transition">
            <Camera className="w-8 h-8 text-sky-600 mx-auto mb-2" />
            <span className="text-xs font-bold text-sky-900 block">
              Tirar Foto ou Escolher Imagem da Etiqueta
            </span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Abre a câmera no celular ou galeria
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {preview && (
            <div className="space-y-3">
              <img
                src={preview}
                alt="Prévia da etiqueta"
                className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-slate-900"
              />
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="w-full py-3 bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Lendo etiqueta com IA...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Identificar Equipamento Agora
                  </>
                )}
              </button>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs font-semibold p-3 rounded-xl">
              {error}
            </div>
          )}
        </div>

        {result && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Dados Identificados na Etiqueta:</h2>
            <div className="text-xs text-slate-800 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
              {result}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/manuais"
                className="py-2.5 px-3 rounded-xl bg-[#091E3A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5 text-sky-400" /> Buscar Manual
              </Link>
              <Link
                href="/erros"
                className="py-2.5 px-3 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-700" /> Códigos de Erro
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
