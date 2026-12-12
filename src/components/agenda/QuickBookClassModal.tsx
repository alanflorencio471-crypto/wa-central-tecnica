'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Clock, Loader2, Package, Plus, Repeat, UserPlus, Users } from 'lucide-react';
import { ModalShell } from '@/components/ui/ModalShell';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EXACT_TIME_SLOTS, PERIODS, PeriodId, todayIso } from '@/lib/agenda';

interface CustomerOption {
  id: string;
  name: string;
  phone?: string;
  metadata?: {
    active_package?: {
      name: string;
      total_sessions: number;
      used_sessions: number;
    };
  };
}

interface QuickBookClassModalProps {
  open: boolean;
  onClose: () => void;
  segment?: string | null;
  initialDate?: string;
  initialTime?: string;
  initialNewCustomer?: {
    name?: string;
    phone?: string;
    guardianName?: string;
    followupId?: string;
  } | null;
  onBooked?: (workOrders: any[]) => void;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function formatBrShort(isoDate: string): string {
  const [, m, d] = isoDate.split('-');
  return `${d}/${m}`;
}

export function QuickBookClassModal({
  open,
  onClose,
  segment,
  initialDate,
  initialTime,
  initialNewCustomer = null,
  onBooked,
}: QuickBookClassModalProps) {
  const isEdu = segment === 'educacao';
  const isHealth = segment === 'saude_estetica';
  const isExactTime = isEdu || isHealth;

  const entityLabel = isEdu ? 'Aluno' : isHealth ? 'Paciente' : 'Cliente';
  const unitLabel = isEdu ? 'aulas' : 'sessões';
  const actionTitle = isEdu ? 'Agendar Aula' : isHealth ? 'Agendar Sessão' : 'Agendar Atendimento';

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [mode, setMode] = useState<'existing' | 'new'>('new');
  const [customerId, setCustomerId] = useState('');
  const [newName, setNewName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [subject, setSubject] = useState(
    isEdu ? 'Reforço Escolar' : isHealth ? 'Sessão de Psicoterapia' : 'Atendimento Técnico'
  );
  const [date, setDate] = useState(initialDate || todayIso());
  const [exactTime, setExactTime] = useState(initialTime || '09:00');
  const [period, setPeriod] = useState<PeriodId>('manha');
  const [isWeeklySeries, setIsWeeklySeries] = useState(false);
  const [weeksCount, setWeeksCount] = useState(4);
  const [excludedDates, setExcludedDates] = useState<string[]>([]);
  const [conflicts, setConflicts] = useState<Array<{ date: string; reason: string }>>([]);
  const [checkingConflicts, setCheckingConflicts] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  const generatedDates = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
    const count = isWeeklySeries ? Math.min(12, Math.max(2, weeksCount)) : 1;
    const all = Array.from({ length: count }, (_, i) => addDaysIso(date, i * 7));
    return isWeeklySeries ? all.filter((d) => !excludedDates.includes(d)) : all;
  }, [date, isWeeklySeries, weeksCount, excludedDates]);

  useEffect(() => {
    setExcludedDates([]);
  }, [date, weeksCount, isWeeklySeries]);

  useEffect(() => {
    if (!open) return;
    if (initialDate) setDate(initialDate);
    if (initialTime) setExactTime(initialTime);
    if (initialNewCustomer?.name) {
      setNewName(initialNewCustomer.name);
      setNewPhone(initialNewCustomer.phone || '');
      setGuardianName(initialNewCustomer.guardianName || '');
    }
    setError(null);
    setConflicts([]);
    let active = true;
    setLoadingCustomers(true);
    fetch('/api/customers')
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const list: CustomerOption[] = Array.isArray(d?.customers) ? d.customers : [];
        setCustomers(list);
        if (initialNewCustomer?.name) {
          setMode('new');
        } else if (list.length > 0) {
          setMode('existing');
          setCustomerId(list[0].id);
        } else {
          setMode('new');
        }
      })
      .catch(() => {
        if (active) setMode('new');
      })
      .finally(() => {
        if (active) setLoadingCustomers(false);
      });
    return () => {
      active = false;
    };
  }, [open, initialDate, initialTime, initialNewCustomer]);

  // Pré-checagem automática de conflitos antes de confirmar (especialmente para série semanal)
  useEffect(() => {
    if (!open || generatedDates.length === 0) return;
    let active = true;
    setCheckingConflicts(true);
    fetch('/api/agenda/book-class', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dryRun: true,
        dates: generatedDates,
        exactTime: isExactTime ? exactTime : undefined,
        period: isExactTime ? undefined : period,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setConflicts(Array.isArray(d?.conflicts) ? d.conflicts : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingConflicts(false);
      });
    return () => {
      active = false;
    };
  }, [open, generatedDates, exactTime, period, isExactTime]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        dates: generatedDates,
        exactTime: isExactTime ? exactTime : undefined,
        period: isExactTime ? undefined : period,
        subject: subject.trim(),
        notes: notes.trim(),
      };
      if (mode === 'existing' && customerId) {
        payload.customerId = customerId;
      } else {
        if (!newName.trim()) {
          setError(`Informe o nome do ${entityLabel.toLowerCase()}.`);
          setSaving(false);
          return;
        }
        payload.newCustomer = {
          name: newName.trim(),
          guardianName: guardianName.trim() || undefined,
          phone: newPhone.trim() || undefined,
        };
      }

      const res = await fetch('/api/agenda/book-class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error || 'Não foi possível confirmar o agendamento.');
        return;
      }
      if (initialNewCustomer?.followupId) {
        await fetch('/api/crm/followups', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quoteId: initialNewCustomer.followupId, action: 'convert' }),
        }).catch(() => {});
      }
      setNewName('');
      setGuardianName('');
      setNewPhone('');
      setNotes('');
      onBooked?.(Array.isArray(json.workOrders) ? json.workOrders : [json.workOrder]);
      onClose();
    } catch {
      setError('Erro de conexão ao salvar agendamento.');
    } finally {
      setSaving(false);
    }
  }

  const pkg = selectedCustomer?.metadata?.active_package;
  const pkgRemaining =
    pkg && typeof pkg.total_sessions === 'number'
      ? Math.max(0, pkg.total_sessions - (Number(pkg.used_sessions) || 0))
      : null;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={actionTitle}
      subtitle={
        isEdu
          ? 'Selecione um aluno ou cadastre rapidamente e escolha aula única ou série semanal.'
          : isHealth
          ? 'Selecione um paciente ou cadastre rapidamente para confirmar a sessão.'
          : 'Agende um atendimento diretamente na escala.'
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert variant="error">{error}</InlineAlert>}

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            disabled={customers.length === 0}
            onClick={() => setMode('existing')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'existing'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 disabled:opacity-45'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            {entityLabel} Cadastrado ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
              mode === 'new' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Novo {entityLabel}
          </button>
        </div>

        {loadingCustomers ? (
          <div className="flex items-center gap-2 text-xs text-slate-500 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" /> Carregando cadastros...
          </div>
        ) : mode === 'existing' ? (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Selecionar {entityLabel} *
            </label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              required
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.phone ? `· ${c.phone}` : ''}
                </option>
              ))}
            </select>
            {pkg && pkgRemaining !== null && (
              <div className="flex items-center justify-between gap-2 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-1.5 text-[11px] text-indigo-900">
                <span className="inline-flex items-center gap-1.5 font-medium truncate">
                  <Package className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  {pkg.name}
                </span>
                <span className="font-bold shrink-0">
                  Restam {pkgRemaining} de {pkg.total_sessions} {unitLabel}
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nome do {entityLabel} *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={isEdu ? 'Ex: Lucas Oliveira (7º ano)' : 'Nome completo'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(isEdu || isHealth) && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Responsável / Pagador
                  </label>
                  <input
                    type="text"
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="Ex: Patrícia (Mãe)"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  WhatsApp de Contato
                </label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              <Calendar className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
              {isWeeklySeries ? 'Data Inicial *' : 'Data *'}
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              <Clock className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
              {isExactTime ? 'Horário *' : 'Período *'}
            </label>
            {isExactTime ? (
              <select
                value={exactTime}
                onChange={(e) => setExactTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              >
                {EXACT_TIME_SLOTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as PeriodId)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
              >
                {PERIODS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.hours})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Reserva Semanal (Educação / Saúde) */}
        {isExactTime && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isWeeklySeries}
                  onChange={(e) => setIsWeeklySeries(e.target.checked)}
                  className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <Repeat className="w-3.5 h-3.5 text-sky-600" />
                Repetir semanalmente (reserva de série)
              </label>
              {isWeeklySeries && (
                <select
                  aria-label="Quantidade de semanas"
                  value={weeksCount}
                  onChange={(e) => setWeeksCount(Number(e.target.value))}
                  className="h-7 px-2 text-xs border border-slate-300 rounded-lg bg-white font-medium text-slate-700"
                >
                  {[2, 4, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {n} semanas
                    </option>
                  ))}
                </select>
              )}
            </div>

            {isWeeklySeries && generatedDates.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-1.5">
                  {generatedDates.map((d) => {
                    const hasConflict = conflicts.some((c) => c.date === d);
                    return (
                      <span
                        key={d}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          hasConflict
                            ? 'bg-rose-50 text-rose-700 border-rose-300'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {formatBrShort(d)} · {exactTime}
                        {hasConflict ? ' (Conflito)' : ''}
                      </span>
                    );
                  })}
                </div>
                {excludedDates.length > 0 && (
                  <div className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-[11px] text-sky-900 space-y-0.5">
                    <p className="font-bold">
                      {generatedDates.length} {generatedDates.length === 1 ? 'aula será agendada' : 'aulas serão agendadas'}
                    </p>
                    <p>
                      Falta marcar separadamente: {excludedDates.map(formatBrShort).join(', ')}. Reservar horários não desconta aulas do pacote até a conclusão.
                    </p>
                  </div>
                )}
              </div>
            )}

            {checkingConflicts ? (
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <Loader2 className="w-3 h-3 animate-spin" /> Verificando disponibilidade...
              </p>
            ) : conflicts.length > 0 ? (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-[11px] text-rose-800 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Conflito detectado antes de confirmar:
                </p>
                {conflicts.map((c) => (
                  <p key={c.date}>• {c.reason}</p>
                ))}
                {isWeeklySeries && generatedDates.length > conflicts.length && (
                  <button
                    type="button"
                    onClick={() => setExcludedDates((prev) => [...prev, ...conflicts.map((c) => c.date)])}
                    className="mt-1.5 px-2.5 py-1 rounded-md bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-semibold transition"
                  >
                    Remover datas com conflito ({generatedDates.length - conflicts.length} livres)
                  </button>
                )}
              </div>
            ) : null}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {isEdu ? 'Matéria / Objetivo da Aula' : isHealth ? 'Tipo de Sessão' : 'Descrição do Serviço'}
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={isEdu ? 'Ex: Matemática — Frações' : 'Descrição breve'}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-sky-500"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || conflicts.length > 0}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            {isWeeklySeries
              ? `Confirmar ${generatedDates.length} Aulas`
              : 'Confirmar Agendamento'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
