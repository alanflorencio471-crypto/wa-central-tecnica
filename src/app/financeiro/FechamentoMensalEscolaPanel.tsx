'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  Paperclip,
  Upload,
} from 'lucide-react';
import type { FinancialEntry } from '@/lib/financial';

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dateBr(iso?: string | null) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}`;
}

function fullDateBr(iso?: string | null) {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthShortLabel(ym: string): string {
  const names = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${names[m - 1]}/${String(y).slice(2)}`;
}

export function FechamentoMensalEscolaPanel({
  month,
  onChangeMonth,
  unitLabel = 'aula',
  onOpenChargeOrNfse,
  onEntriesChanged,
}: {
  month: string;
  onChangeMonth: (m: string) => void;
  unitLabel?: 'aula' | 'sessão';
  onOpenChargeOrNfse: (entry: FinancialEntry, mode: 'charge' | 'nfse') => void;
  onEntriesChanged: () => void;
}) {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);
  const [company, setCompany] = useState<{
    name: string;
    pixKey: string;
    pixReceiver: string;
    pixKeyType: string;
  }>({ name: '', pixKey: '', pixReceiver: '', pixKeyType: 'PIX' });
  const [statusFilter, setStatusFilter] = useState<'todos' | 'pendente' | 'atrasado' | 'pago'>('todos');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Ajustes locais por aluno (qtd aulas, valor unitário, incluir resumo opcional)
  const [overrides, setOverrides] = useState<
    Record<string, { count?: number; price?: number; includeSummary?: boolean; dueDate?: string }>
  >({});

  async function loadClosing(targetMonth = month) {
    setLoading(true);
    try {
      const res = await fetch(`/api/financial/monthly-closing?month=${encodeURIComponent(targetMonth)}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (res.ok) {
        setRows(json.rows || []);
        if (json.company) setCompany(json.company);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadClosing(month);
  }, [month]);

  const today = new Date().toISOString().slice(0, 10);

  const enriched = useMemo(() => {
    return rows.map((r) => {
      const ov = overrides[r.customerId] || {};
      const autoCount =
        r.completedDates.length > 0
          ? r.completedDates.length
          : r.scheduledDates.length > 0
          ? r.scheduledDates.length
          : 0;
      const count = ov.count !== undefined ? ov.count : autoCount;
      const price = ov.price !== undefined ? ov.price : Number(r.lessonPrice) || 80;
      const dueDate = ov.dueDate || r.entry?.due_date || r.computedDueDate;
      const includeSummary = Boolean(ov.includeSummary);
      const total = r.entry && ov.count === undefined && ov.price === undefined
        ? Number(r.entry.amount) || Number((count * price).toFixed(2))
        : Number((count * price).toFixed(2));

      const isPaid = r.entry?.status === 'pago';
      const isOverdue = !isPaid && total > 0 && dueDate < today;
      const effStatus: 'pago' | 'atrasado' | 'pendente' = isPaid
        ? 'pago'
        : isOverdue
        ? 'atrasado'
        : 'pendente';

      return {
        ...r,
        effCount: count,
        effPrice: price,
        effTotal: total,
        effDueDate: dueDate,
        includeSummary,
        effStatus,
      };
    });
  }, [rows, overrides, today]);

  const kpis = useMemo(() => {
    let totalMes = 0;
    let totalPago = 0;
    let totalPendente = 0;
    let totalAtrasado = 0;
    for (const r of enriched) {
      totalMes += r.effTotal;
      if (r.effStatus === 'pago') totalPago += r.effTotal;
      else if (r.effStatus === 'atrasado') totalAtrasado += r.effTotal;
      else totalPendente += r.effTotal;
    }
    return { totalMes, totalPago, totalPendente, totalAtrasado };
  }, [enriched]);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'todos') return enriched;
    return enriched.filter((r) => r.effStatus === statusFilter);
  }, [enriched, statusFilter]);

  async function saveClosingEntry(r: any, action: 'generate_entry' | 'confirm_payment', proofUrl?: string) {
    setBusyId(r.customerId);
    setFeedback(null);
    try {
      const allDates = [...r.completedDates, ...r.scheduledDates].map(dateBr);
      const res = await fetch('/api/financial/monthly-closing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          month,
          customerId: r.customerId,
          lessonCount: r.effCount,
          lessonPrice: r.effPrice,
          dueDate: r.effDueDate,
          modality: r.modality,
          dates: allDates,
          proofUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar fechamento.');
      setRows((prev) =>
        prev.map((item) => (item.customerId === r.customerId ? { ...item, entry: json.entry } : item))
      );
      onEntriesChanged();
      return json.entry as FinancialEntry;
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao processar fechamento.');
      return null;
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendWhatsAppStatement(r: any) {
    const saved = await saveClosingEntry(r, 'generate_entry');
    if (!saved) return;

    const allDates = (r.completedDates.length > 0 ? r.completedDates : r.scheduledDates).map(dateBr);
    const lines: string[] = [
      `Olá${r.guardianName ? `, ${r.guardianName}` : ''}! Tudo bem?`,
      `Segue o fechamento das ${unitLabel}s de *${r.name}* (${r.modality}) referente a *${month}*:`,
      '',
      allDates.length > 0
        ? `📅 *Dias realizados (${r.effCount}):* ${allDates.join(', ')}`
        : `📅 *Quantidade:* ${r.effCount} ${unitLabel}(s)`,
      `💰 *Valor por ${unitLabel}:* ${brl(r.effPrice)}`,
      `✅ *Total a acertar:* *${brl(r.effTotal)}*`,
      `🗓️ *Vencimento combinado:* ${fullDateBr(r.effDueDate)} (${r.dueBusinessDay}º dia útil)`,
    ];

    if (company.pixKey) {
      lines.push('', `🔑 *Chave PIX (${company.pixKeyType}):* ${company.pixKey}`);
      if (company.pixReceiver) lines.push(`Titular: ${company.pixReceiver}`);
    }

    if (r.includeSummary && Array.isArray(r.pedagogicalHighlights) && r.pedagogicalHighlights.length > 0) {
      lines.push(
        '',
        `📖 *Resumo do que trabalhamos neste mês:*`,
        ...r.pedagogicalHighlights.slice(0, 6).map((h: any) => `• ${dateBr(h.date)}: ${h.title}`)
      );
      if (r.shareToken && typeof window !== 'undefined') {
        lines.push(`Acompanhe com fotos: ${window.location.origin}/evolucao?token=${r.shareToken}`);
      }
    }

    const msg = lines.join('\n');
    const digits = String(r.phone || '').replace(/\D/g, '');
    if (digits.length >= 10) {
      const waPhone = digits.startsWith('55') ? digits : `55${digits}`;
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      navigator.clipboard?.writeText(msg).catch(() => {});
      setFeedback(`Relação + PIX de ${r.name} copiados! Cole no WhatsApp do responsável.`);
    }
  }

  async function handleUploadProof(r: any, file: File) {
    setUploadingId(r.customerId);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const upRes = await fetch('/api/financial/proof-upload', {
        method: 'POST',
        body: fd,
      });
      const upJson = await upRes.json();
      if (!upRes.ok) throw new Error(upJson.error || 'Erro ao enviar comprovante.');
      await saveClosingEntry(r, 'confirm_payment', upJson.proofUrl);
      setFeedback(`Pagamento de ${r.name} concluído com comprovante anexado!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao anexar comprovante.');
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Filtro de mês + KPIs */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Fechamento Mensal por {unitLabel === 'aula' ? 'Aulas Realizadas' : 'Sessões Realizadas'} &amp; PIX
          </h2>
          <p className="text-[11px] text-slate-500">
            Calcula automaticamente os dias realizados × valor da {unitLabel}, envia a relação com PIX (e resumo opcional) no WhatsApp e anexa comprovantes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
            {['2026-12', '2027-01', '2027-02', '2027-03'].map((ym) => (
              <button
                key={ym}
                type="button"
                onClick={() => onChangeMonth(ym)}
                className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition ${
                  month === ym
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {monthShortLabel(ym)}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(month, -1))}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600"
              title="Mês anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={month}
              onChange={(e) => e.target.value && onChangeMonth(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
            />
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonth(month, 1))}
              className="h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600"
              title="Próximo mês"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 min-w-0">
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 min-w-0">
          <span className="text-[11px] text-slate-500 block truncate">
            {month > new Date().toISOString().slice(0, 7) ? `Previsão do mês (${monthShortLabel(month)})` : `Total apurado (${monthShortLabel(month)})`}
          </span>
          <strong className="text-base font-bold text-slate-900 mt-0.5 block">{brl(kpis.totalMes)}</strong>
        </div>
        <div className="bg-white border border-emerald-200 rounded-xl p-3.5 min-w-0">
          <span className="text-[11px] text-emerald-700 font-semibold block truncate">Já recebido</span>
          <strong className="text-base font-bold text-emerald-800 mt-0.5 block">{brl(kpis.totalPago)}</strong>
        </div>
        <div className="bg-white border border-amber-200 rounded-xl p-3.5 min-w-0">
          <span className="text-[11px] text-amber-800 font-semibold block truncate">A receber (5º / 10º dia útil)</span>
          <strong className="text-base font-bold text-amber-900 mt-0.5 block">{brl(kpis.totalPendente)}</strong>
        </div>
        <div className="bg-white border border-rose-200 rounded-xl p-3.5 min-w-0">
          <span className="text-[11px] text-rose-700 font-semibold block truncate">Em atraso</span>
          <strong className="text-base font-bold text-rose-800 mt-0.5 block">{brl(kpis.totalAtrasado)}</strong>
        </div>
      </div>

      {!company.pixKey && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-2.5">
          💡 Cadastre sua <strong>Chave PIX</strong> em <strong>Configurações → Minha Empresa</strong> para ela sair preenchida automaticamente na mensagem aos pais.
        </div>
      )}

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 font-semibold">
          {feedback}
        </div>
      )}

      {/* Pílulas de filtro */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'todos', label: `Todos (${enriched.length})` },
            { id: 'pendente', label: `Pendentes (${enriched.filter((x) => x.effStatus === 'pendente').length})` },
            { id: 'atrasado', label: `Atrasados (${enriched.filter((x) => x.effStatus === 'atrasado').length})` },
            { id: 'pago', label: `Pagos (${enriched.filter((x) => x.effStatus === 'pago').length})` },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`h-8 px-3 rounded-full font-semibold transition ${
              statusFilter === f.id
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Calculando aulas realizadas de {month}...
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          Nenhum aluno encontrado neste filtro.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRows.map((r) => {
            const isBusy = busyId === r.customerId;
            const isUploading = uploadingId === r.customerId;
            const allDates = r.completedDates.length > 0 ? r.completedDates : r.scheduledDates;

            return (
              <div
                key={r.customerId}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm text-slate-900">{r.name}</strong>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold text-[10px]">
                        {r.modality}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                          r.effStatus === 'pago'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : r.effStatus === 'atrasado'
                            ? 'bg-rose-100 text-rose-900 border-rose-300'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}
                      >
                        {r.effStatus === 'pago'
                          ? `✓ Pago${r.entry?.paid_at ? ` em ${fullDateBr(r.entry.paid_at)}` : ''}`
                          : r.effStatus === 'atrasado'
                          ? `Atrasado (venc. ${fullDateBr(r.effDueDate)})`
                          : `Vence ${fullDateBr(r.effDueDate)} (${r.dueBusinessDay}º dia útil)`}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {r.guardianName ? `Responsável: ${r.guardianName} · ` : ''}
                      {r.billingMode === 'por_aula_no_dia'
                        ? 'Paga ao final de cada aula'
                        : r.billingMode === 'esporadico'
                        ? 'Aluno esporádico / prova'
                        : `Recorrente · Fechamento mensal`}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Total do Mês</span>
                    <strong className="text-base font-extrabold text-slate-900">{brl(r.effTotal)}</strong>
                  </div>
                </div>

                {/* Dias realizados + ajuste rápido de qtd e valor */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-700 block">
                      Dias contabilizados em {month}:{' '}
                      {allDates.length > 0 ? (
                        <span className="font-mono text-slate-900">{allDates.map(dateBr).join(', ')}</span>
                      ) : (
                        <span className="text-slate-400">nenhuma data marcada ainda (você pode informar a qtd ao lado)</span>
                      )}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={r.includeSummary}
                        onChange={(e) =>
                          setOverrides((prev) => ({
                            ...prev,
                            [r.customerId]: { ...(prev[r.customerId] || {}), includeSummary: e.target.checked },
                          }))
                        }
                        className="rounded border-slate-300"
                      />
                      Incluir pequeno resumo do que foi trabalhado no mês (opcional — {r.pedagogicalHighlights.length} registros)
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
                      <span className="text-[10px] text-slate-500">Qtd:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setOverrides((prev) => ({
                            ...prev,
                            [r.customerId]: {
                              ...(prev[r.customerId] || {}),
                              count: Math.max(0, r.effCount - 1),
                            },
                          }))
                        }
                        className="w-5 h-5 rounded bg-slate-100 font-bold"
                      >
                        −
                      </button>
                      <span className="font-bold px-1.5">{r.effCount}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setOverrides((prev) => ({
                            ...prev,
                            [r.customerId]: {
                              ...(prev[r.customerId] || {}),
                              count: r.effCount + 1,
                            },
                          }))
                        }
                        className="w-5 h-5 rounded bg-slate-100 font-bold"
                      >
                        +
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-lg px-2 py-1">
                      <span className="text-[10px] text-slate-500">R$/{unitLabel}:</span>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={r.effPrice}
                        onChange={(e) =>
                          setOverrides((prev) => ({
                            ...prev,
                            [r.customerId]: {
                              ...(prev[r.customerId] || {}),
                              price: Math.max(0, Number(e.target.value) || 0),
                            },
                          }))
                        }
                        className="w-16 text-right font-bold focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Ações: Enviar PIX WhatsApp · Concluir Pagamento · Subir Comprovante · Cartão/NFS-e */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy || r.effCount === 0}
                      onClick={() => handleSendWhatsAppStatement(r)}
                      className="h-8 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Enviar Relação + PIX no WhatsApp
                    </button>

                    {r.effStatus !== 'pago' && (
                      <button
                        type="button"
                        disabled={isBusy || r.effTotal <= 0}
                        onClick={() => saveClosingEntry(r, 'confirm_payment')}
                        className="h-8 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Concluir Pagamento
                      </button>
                    )}

                    <label className="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      {isUploading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Enviando...
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 text-sky-700" /> Subir Comprovante
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          e.target.value = '';
                          if (f) handleUploadProof(r, f);
                        }}
                        className="hidden"
                      />
                    </label>

                    {r.entry?.proofUrl && (
                      <a
                        href={r.entry.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-900 font-semibold inline-flex items-center gap-1"
                      >
                        <Paperclip className="w-3 h-3" /> Ver Comprovante <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy || r.effTotal <= 0}
                      onClick={async () => {
                        const entry = r.entry || (await saveClosingEntry(r, 'generate_entry'));
                        if (entry) onOpenChargeOrNfse(entry, 'charge');
                      }}
                      className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      title="Gerar link de Cartão, Boleto ou PIX automático (Asaas)"
                    >
                      <CreditCard className="w-3.5 h-3.5" /> Cartão / Link
                    </button>
                    <button
                      type="button"
                      disabled={isBusy || r.effTotal <= 0}
                      onClick={async () => {
                        const entry = r.entry || (await saveClosingEntry(r, 'generate_entry'));
                        if (entry) onOpenChargeOrNfse(entry, 'nfse');
                      }}
                      className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                      title="Emitir Nota Fiscal de Serviço (NFS-e)"
                    >
                      <FileText className="w-3.5 h-3.5" /> NFS-e
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
