'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  UserCheck,
  ArrowRightLeft,
  CalendarClock,
  CheckCircle2,
  MessageSquare,
  Plus,
  Calendar,
  X,
} from 'lucide-react';
import { waLinkToCustomer } from '@/lib/agenda';
import { CrmFollowupData, getFollowupSegmentCopy } from '@/lib/crm-followup';

export interface FollowupQueueItem {
  id: string;
  quote_number: string;
  customer_id?: string | null;
  customer_name: string;
  customer_phone: string;
  service_type?: string | null;
  quote_status: string;
  total?: number;
  created_at: string;
  followup: CrmFollowupData;
}

interface TeamMember {
  id: string;
  full_name: string;
  role?: string;
}

export function FollowupQueueCard({
  segment,
  initialItems,
  team,
  currentUserId,
  currentUserName,
}: {
  segment?: string | null;
  initialItems: FollowupQueueItem[];
  team: TeamMember[];
  currentUserId: string;
  currentUserName: string;
}) {
  const copy = getFollowupSegmentCopy(segment);
  const [items, setItems] = useState<FollowupQueueItem[]>(initialItems);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Novo retorno / pedido de vaga / 1ª consulta
  const [showNew, setShowNew] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [preferredSchedule, setPreferredSchedule] = useState('');
  const [agreedNote, setAgreedNote] = useState('');
  const [nextReturnAt, setNextReturnAt] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [creating, setCreating] = useState(false);

  // Ação inline (remarcar / transferir)
  const [editing, setEditing] = useState<{ id: string; mode: 'reschedule' | 'transfer' } | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editOwnerId, setEditOwnerId] = useState('');

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      const res = await fetch('/api/crm/followups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          guardianName: guardianName || undefined,
          preferredSchedule: preferredSchedule || undefined,
          agreedNote,
          nextReturnAt: nextReturnAt || undefined,
          ownerId: currentUserId,
          ownerName: currentUserName,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao registrar.');
      setItems((prev) => [json.item, ...prev]);
      setShowNew(false);
      setCustomerName('');
      setCustomerPhone('');
      setGuardianName('');
      setPreferredSchedule('');
      setAgreedNote('');
      setNotice('Retorno registrado na fila.');
    } catch (err: any) {
      setNotice(err?.message || 'Erro ao registrar retorno.');
    } finally {
      setCreating(false);
    }
  }

  async function runAction(
    quoteId: string,
    action: 'assume' | 'reschedule' | 'transfer' | 'complete' | 'convert' | 'whatsapp_opened',
    extra: Record<string, any> = {}
  ) {
    setBusyId(quoteId);
    setNotice(null);
    try {
      const res = await fetch('/api/crm/followups', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, action, ...extra }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao atualizar.');

      if (action === 'complete' || action === 'convert') {
        setItems((prev) => prev.filter((i) => i.id !== quoteId));
        setNotice(action === 'complete' ? 'Retorno concluído e movido para o histórico.' : 'Pedido convertido e retirado das pendências.');
      } else {
        setItems((prev) =>
          prev.map((i) => (i.id === quoteId ? { ...i, followup: json.followup } : i))
        );
        if (action === 'assume') setNotice(`Você assumiu o retorno (combinado anterior preservado).`);
        if (action === 'reschedule') setNotice('Retorno remarcado com histórico preservado.');
        if (action === 'transfer') setNotice(`Retorno transferido para ${json.followup.owner_name}.`);
      }
      setEditing(null);
      setEditNote('');
    } catch (err: any) {
      setNotice(err?.message || 'Erro ao atualizar.');
    } finally {
      setBusyId(null);
    }
  }

  function formatWhen(iso?: string | null) {
    if (!iso) return 'Sem data definida';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-600" />
            {copy.sectionTitle} ({items.length})
          </h2>
          <p className="text-[11px] text-slate-500">{copy.sectionSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew((v) => !v)}
          className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" /> {copy.newButton.replace(/^\+\s*/, '')}
        </button>
      </div>

      {notice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-3 py-2 text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showNew && (
        <form onSubmit={handleCreate} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={`${copy.nameLabel} *`}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white"
            />
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="WhatsApp / Telefone"
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white"
            />
            <input
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder={copy.guardianLabel}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white"
            />
            <input
              value={preferredSchedule}
              onChange={(e) => setPreferredSchedule(e.target.value)}
              placeholder={copy.schedulePlaceholder}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              required
              value={agreedNote}
              onChange={(e) => setAgreedNote(e.target.value)}
              placeholder="O que foi combinado? *"
              className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-200 bg-white"
            />
            <input
              type="datetime-local"
              value={nextReturnAt}
              onChange={(e) => setNextReturnAt(e.target.value)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowNew(false)} className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-700">
              Cancelar
            </button>
            <button type="submit" disabled={creating} className="h-8 px-3.5 rounded-lg bg-emerald-600 text-white font-semibold disabled:opacity-50">
              {creating ? 'Salvando...' : 'Salvar na fila'}
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="text-xs text-slate-500 py-2">{copy.emptyText}</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {items.map((item) => {
            const f = item.followup;
            const waUrl = item.customer_phone
              ? waLinkToCustomer(item.customer_phone, `Olá ${item.customer_name}! Retornando conforme combinamos.`)
              : null;
            const isEditingThis = editing?.id === item.id;

            return (
              <div key={item.id} className="py-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900">{item.customer_name}</span>
                      {f.guardian_name && (
                        <span className="text-[11px] text-slate-500">· Resp.: {f.guardian_name}</span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">{item.quote_number}</span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-line">{f.agreed_note}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span>
                        Responsável: <strong className="text-slate-800">{f.owner_name || 'Sem responsável'}</strong>
                      </span>
                      <span>
                        Para: <strong className="text-amber-800">{formatWhen(f.next_return_at)}</strong>
                      </span>
                      {f.preferred_schedule && <span>Preferência: {f.preferred_schedule}</span>}
                      {f.whatsapp_opened_at && (
                        <span className="text-sky-700">WhatsApp aberto (ainda pendente)</span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {f.owner_id !== currentUserId && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => runAction(item.id, 'assume')}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium inline-flex items-center gap-1"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Assumir
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => {
                        setEditing({ id: item.id, mode: 'reschedule' });
                        setEditDate(f.next_return_at ? f.next_return_at.slice(0, 16) : '');
                      }}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium inline-flex items-center gap-1"
                    >
                      <CalendarClock className="w-3.5 h-3.5" /> Remarcar
                    </button>
                    {team.length > 1 && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          setEditing({ id: item.id, mode: 'transfer' });
                          setEditOwnerId(team.find((t) => t.id !== f.owner_id)?.id || team[0]?.id || '');
                        }}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-medium inline-flex items-center gap-1"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" /> Transferir
                      </button>
                    )}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => runAction(item.id, 'whatsapp_opened')}
                        title="Abrir WhatsApp não conclui o retorno"
                        className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-medium inline-flex items-center gap-1"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                    <Link
                      href={
                        copy.convertHref === '/agenda'
                          ? `/agenda?bookName=${encodeURIComponent(item.customer_name)}&bookPhone=${encodeURIComponent(item.customer_phone || '')}&bookGuardian=${encodeURIComponent(f.guardian_name || '')}&followupId=${encodeURIComponent(item.id)}`
                          : copy.convertHref
                      }
                      className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1"
                    >
                      <Calendar className="w-3.5 h-3.5" /> {copy.convertLabel}
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => runAction(item.id, 'complete')}
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium inline-flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Concluir
                    </button>
                  </div>
                </div>

                {isEditingThis && (
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-wrap items-center gap-2">
                    {editing.mode === 'reschedule' ? (
                      <>
                        <input
                          type="datetime-local"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="h-8 px-2 rounded border border-slate-200 bg-white"
                        />
                        <input
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Novo combinado (opcional, preserva o anterior)"
                          className="flex-1 min-w-[180px] h-8 px-2.5 rounded border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => runAction(item.id, 'reschedule', { nextReturnAt: editDate, note: editNote })}
                          className="h-8 px-3 rounded bg-slate-900 text-white font-semibold"
                        >
                          Salvar
                        </button>
                      </>
                    ) : (
                      <>
                        <select
                          value={editOwnerId}
                          onChange={(e) => setEditOwnerId(e.target.value)}
                          className="h-8 px-2 rounded border border-slate-200 bg-white"
                        >
                          {team.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.full_name}
                            </option>
                          ))}
                        </select>
                        <input
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Observação para o colega (opcional)"
                          className="flex-1 min-w-[160px] h-8 px-2.5 rounded border border-slate-200 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const target = team.find((t) => t.id === editOwnerId);
                            runAction(item.id, 'transfer', { ownerId: editOwnerId, ownerName: target?.full_name });
                          }}
                          className="h-8 px-3 rounded bg-slate-900 text-white font-semibold"
                        >
                          Transferir
                        </button>
                      </>
                    )}
                    <button type="button" onClick={() => setEditing(null)} className="h-8 px-2 text-slate-500">
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
