'use client';

import { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Loader2,
  BookOpen,
  MessageSquare,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
} from 'lucide-react';
import { waLinkToCustomer } from '@/lib/agenda';

interface CustomerRecord {
  id: string;
  record_date: string;
  record_type: string;
  title: string;
  summary?: string | null;
  next_steps?: string | null;
  status_tag: 'excelente' | 'evolucao' | 'atencao';
  visible_to_client: boolean;
}

interface Props {
  customer: {
    id: string;
    name: string;
    phone?: string;
    city?: string;
    cpf_cnpj?: string;
    notes?: string;
    share_token?: string | null;
  };
  segment?: string;
  onClose: () => void;
}

const STATUS_BADGE = {
  excelente: { label: 'Excelente', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  evolucao: { label: 'Em Evolução', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  atencao: { label: 'Ponto de Atenção', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export function CustomerDossierDrawer({ customer, segment, onClose }: Props) {
  const isEdu = segment === 'educacao';
  const isHealth = segment === 'saude_estetica';

  const typeOptions = isEdu
    ? ['Reforço Escolar', 'Aula Particular', 'Simulado / Prova', 'Avaliação Diagnóstica', 'Mentoria']
    : isHealth
    ? ['Sessão Presencial', 'Sessão Online', 'Avaliação Inicial', 'Devolutiva / Laudo']
    : ['Atendimento / Visita', 'Manutenção / Revisão', 'Laudo / Parecer', 'Entrega'];

  const [records, setRecords] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    record_date: new Date().toISOString().slice(0, 10),
    record_type: typeOptions[0],
    title: '',
    summary: '',
    next_steps: '',
    status_tag: 'evolucao' as 'excelente' | 'evolucao' | 'atencao',
    visible_to_client: true,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/manual/api/customers/records?customerId=${encodeURIComponent(customer.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setRecords(d.records || []);
        setMigrationPending(Boolean(d.migrationPending));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer.id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/manual/api/customers/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer.id, ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao salvar registro.');
      } else if (data.record) {
        setRecords((prev) => [data.record, ...prev]);
        setForm({
          record_date: new Date().toISOString().slice(0, 10),
          record_type: typeOptions[0],
          title: '',
          summary: '',
          next_steps: '',
          status_tag: 'evolucao',
          visible_to_client: true,
        });
        setShowForm(false);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir este registro do dossiê?')) return;
    const res = await fetch(`/manual/api/customers/records?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const publicUrl = customer.share_token
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://waarcondicionado.com.br'}/manual/evolucao?token=${customer.share_token}`
    : null;

  const waShareUrl =
    publicUrl && customer.phone
      ? waLinkToCustomer(
          customer.phone,
          isEdu
            ? `Olá! Segue o link atualizado com o relatório de aulas, lições aprendidas e evolução de ${customer.name}:\n\n${publicUrl}`
            : `Olá ${customer.name}! Segue o link do seu histórico de atendimentos e relatórios atualizados:\n\n${publicUrl}`
        )
      : publicUrl
      ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
          `Segue o relatório atualizado de ${customer.name}:\n\n${publicUrl}`
        )}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 truncate">{customer.name}</h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {isEdu
                ? 'Dossiê Pedagógico · Aulas, Lições Aprendidas & Evolução'
                : isHealth
                ? 'Prontuário & Histórico de Sessões'
                : 'Dossiê de Atendimentos, Laudos & Histórico'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs flex-1">
          {customer.notes && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">
              <strong className="block text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                Perfil / Observações
              </strong>
              {customer.notes}
            </div>
          )}

          {/* Barra de ações: Novo Registro + Compartilhar com Pais/Cliente */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              {isEdu ? 'Registrar Aula / Evolução' : isHealth ? 'Registrar Sessão' : 'Novo Registro / Laudo'}
            </button>

            {waShareUrl && (
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {isEdu ? 'Enviar Relatório aos Pais (WhatsApp)' : 'Compartilhar no WhatsApp'}
              </a>
            )}

            {publicUrl && (
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
                title="Visualizar página pública de transparência"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Ver link
              </a>
            )}
          </div>

          {migrationPending && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900">
              Rode a migration <code className="font-mono">20261208_03_customer_dossier_records.sql</code> no Supabase para ativar o histórico de aulas e relatórios.
            </div>
          )}

          {/* Formulário Novo Registro */}
          {showForm && (
            <form onSubmit={handleSave} className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Data</label>
                  <input
                    type="date"
                    value={form.record_date}
                    onChange={(e) => setForm({ ...form, record_date: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {isEdu ? 'Tipo da Aula' : isHealth ? 'Tipo da Sessão' : 'Tipo do Registro'}
                  </label>
                  <select
                    value={form.record_type}
                    onChange={(e) => setForm({ ...form, record_type: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    {typeOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Tema / Matéria trabalhada *' : 'Título do registro *'}
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={
                    isEdu
                      ? 'Ex: Frações e Equações de 1º Grau — Preparação para prova'
                      : 'Ex: Sessão #4 — Manejo de ansiedade'
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Lições aprendidas & Evolução do aluno' : 'Resumo / Evolução / Laudo'}
                </label>
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder={
                    isEdu
                      ? 'O que o aluno dominou hoje, onde teve facilidade e o que precisa reforçar...'
                      : 'Resumo do atendimento e evolução observada...'
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Tarefa de casa / Próxima aula' : 'Próximos passos / Recomendações'}
                </label>
                <input
                  value={form.next_steps}
                  onChange={(e) => setForm({ ...form, next_steps: e.target.value })}
                  placeholder={isEdu ? 'Ex: Lista de 5 exercícios da pág. 42' : 'Ex: Retorno na próxima terça'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-center">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Desempenho / Status</label>
                  <select
                    value={form.status_tag}
                    onChange={(e) => setForm({ ...form, status_tag: e.target.value as any })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="excelente">Excelente</option>
                    <option value="evolucao">Em Evolução</option>
                    <option value="atencao">Ponto de Atenção</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-4 cursor-pointer text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={form.visible_to_client}
                    onChange={(e) => setForm({ ...form, visible_to_client: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  {isEdu ? 'Visível para os Pais' : 'Visível no link público'}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 px-4 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar Registro
                </button>
              </div>
            </form>
          )}

          {/* Lista de Registros */}
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando histórico...
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-1.5">
              <Sparkles className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-700">Nenhum registro ainda</p>
              <p className="text-slate-500">
                Clique no botão acima para registrar a primeira aula/sessão e gerar o relatório de transparência.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => {
                const badge = STATUS_BADGE[rec.status_tag] || STATUS_BADGE.evolucao;
                return (
                  <div key={rec.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-slate-500">{rec.record_date}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {rec.record_type}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs mt-1">{rec.title}</h4>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          title={rec.visible_to_client ? 'Visível no link compartilhado' : 'Privado (só equipe vê)'}
                          className="p-1 text-slate-400"
                        >
                          {rec.visible_to_client ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDelete(rec.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {rec.summary && (
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">{rec.summary}</p>
                    )}

                    {rec.next_steps && (
                      <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[11px] text-slate-600">
                        <strong>{isEdu ? 'Tarefa / Próxima aula:' : 'Próximos passos:'}</strong> {rec.next_steps}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
