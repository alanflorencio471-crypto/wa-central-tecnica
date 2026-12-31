'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
} from 'lucide-react';

interface Props {
  token: string;
  contractNumber: string;
  clientName: string;
  companyName: string;
  logoUrl?: string | null;
  phone?: string | null;
  initialContactName?: string;
  initialContactPhone?: string;
  alreadySubmittedAt?: string | null;
}

export function PmocLevantamentoClient({
  token,
  contractNumber,
  clientName,
  companyName,
  logoUrl,
  phone,
  initialContactName = '',
  initialContactPhone = '',
  alreadySubmittedAt,
}: Props) {
  const [contactName, setContactName] = useState(initialContactName);
  const [contactPhone, setContactPhone] = useState(initialContactPhone);
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preferWalkthrough, setPreferWalkthrough] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('token', token);
      fd.append(
        'data',
        JSON.stringify({
          contactName,
          contactPhone,
          preferWalkthrough,
          preferredVisitDate: visitDate,
          notes,
        })
      );
      if (file) fd.append('file', file);

      const res = await fetch('/api/public/pmoc-intake', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao enviar informações.');
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Erro de conexão. Tente novamente.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h1 className="text-xl font-black text-slate-900">
            Recebido com Sucesso!
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Obrigado! Nossa equipe técnica da <strong>{companyName}</strong> já registrou suas informações no rascunho{' '}
            <strong>{contractNumber}</strong> ({clientName} · 36 meses) e retornará com a proposta técnica recomendada.
          </p>
          {phone && (
            <p className="text-xs text-slate-500">
              Contato direto: <strong>{phone}</strong>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Cabeçalho Oficial */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-3.5 border-b border-slate-100 pb-5">
            {logoUrl && (
              <div className="h-14 w-14 rounded-2xl border border-slate-200 bg-white flex items-center justify-center p-1.5 shrink-0">
                <img src={logoUrl} alt={companyName} className="max-h-full max-w-full object-contain" />
              </div>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                {contractNumber} · 36 meses · ~450 equipamentos
              </p>
              <h1 className="text-lg sm:text-xl font-black text-slate-900">
                Proposta PMOC — {clientName}
              </h1>
              <p className="text-xs text-slate-500">
                Envie apenas o que você já tiver em mãos — nós cuidamos de toda a recomendação técnica.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <QrCode className="w-4 h-4 text-sky-600 shrink-0" />
              <span>QR Code por máquina</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Checklist &amp; fotos digitais</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Relatório PMOC online</span>
            </div>
          </div>

          {alreadySubmittedAt && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
              Já recebemos um envio em {new Date(alreadySubmittedAt).toLocaleDateString('pt-BR')}. Você pode reenviar se quiser atualizar algum dado.
            </div>
          )}
        </div>

        {/* Formulário ultra-simples (30 segundos) */}
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
              {error}
            </div>
          )}

          {/* 1. Contato rápido */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Quem está enviando
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Seu nome"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
              <input
                type="text"
                placeholder="WhatsApp ou e-mail"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* 2. Planilha do inventário (ou alinhar na vistoria) */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              2. Lista de equipamentos (se já tiver)
            </h2>
            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/50 hover:bg-sky-50 cursor-pointer transition">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-6 h-6 text-sky-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-800">
                    {file ? file.name : 'Anexar planilha Excel, CSV, PDF ou foto'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Qualquer formato que você já tenha pronto (até 15 MB)
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-sky-200 text-sky-800 font-semibold shrink-0">
                <Upload className="w-3.5 h-3.5" /> Anexar
              </span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  if (e.target.files?.[0]) setPreferWalkthrough(false);
                }}
              />
            </label>

            <label className="flex items-center gap-2 text-slate-600 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={preferWalkthrough}
                onChange={(e) => setPreferWalkthrough(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Não tenho a lista agora — prefiro que a W.A. faça o levantamento na vistoria</span>
            </label>
          </div>

          {/* 3. Melhor dia para vistoria + recado rápido */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 block">
                Melhor dia p/ vistoria (opcional)
              </span>
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-semibold text-slate-600 block">
                Alguma restrição de horário, prédio ou recado? (opcional)
              </span>
              <input
                type="text"
                placeholder="Ex.: atendimento preferencial após 18h, setor hospitalar..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </label>
          </div>

          {/* Compromisso técnico da W.A. */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-slate-800 block mb-0.5">
              Nossa equipe cuida da parte técnica para você:
            </strong>
            Com base nesse envio ou na vistoria, apresentaremos a proposta completa já com{' '}
            <strong>periodicidade recomendada (Lei 13.589/2018 — PMOC)</strong>,{' '}
            <strong>ART/TRT</strong>, documentação SST (NR-01 a NR-35), opções de escopo (preventiva / corretiva) e cronograma digital de 36 meses.
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full h-12 rounded-2xl bg-[#0B2545] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Enviando...
              </>
            ) : (
              'Enviar & Avançar com a Proposta PMOC'
            )}
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-400">
          {companyName} · Portal Digital de Gestão PMOC
        </p>
      </div>
    </div>
  );
}
