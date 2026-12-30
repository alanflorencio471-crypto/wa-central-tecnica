'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  Users,
  Plus,
  Search,
  MessageSquare,
  MapPin,
  Pencil,
  Trash2,
  X,
  Loader2,
  Building2,
  Wrench,
  BookOpen,
  Upload,
  FileSpreadsheet,
  Play,
} from 'lucide-react';
import { waLinkToCustomer } from '@/lib/agenda';
import { CustomerDossierDrawer } from '@/components/clientes/CustomerDossierDrawer';
import { useTenant } from '@/components/tenant/TenantProvider';
import { getBusinessSkill } from '@/lib/business-skills';

export interface CustomerPortfolioItem {
  id: string;
  name: string;
  phone?: string;
  city?: string;
  address?: string;
  cpf_cnpj?: string;
  email?: string;
  notes?: string;
  share_token?: string | null;
  metadata?: Record<string, any>;
  created_at?: string;
  quotesCount: number;
  workOrdersCount: number;
  totalRevenue: number;
}

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function ClientesManager({
  initialCustomers,
  segment,
  currentUserId,
  userRole,
  professionals = [],
}: {
  initialCustomers: CustomerPortfolioItem[];
  segment?: string;
  currentUserId?: string;
  userRole?: string;
  professionals?: Array<{ id: string; full_name: string; role: string }>;
}) {
  const { tenant } = useTenant();
  const skill = getBusinessSkill(segment || tenant?.segment, tenant?.slug);
  const [customers, setCustomers] = useState<CustomerPortfolioItem[]>(initialCustomers);
  const [search, setSearch] = useState('');
  const [portfolioFilter, setPortfolioFilter] = useState<'todos' | 'renovacao' | 'ativos' | 'inativos' | 'com_historico'>('ativos');
  const [profFilter, setProfFilter] = useState<string>('todos');
  const isEduOrHealth = (segment || tenant?.segment) === 'educacao' || (segment || tenant?.segment) === 'saude_estetica';
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importing, setImporting] = useState(false);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [dossierCustomer, setDossierCustomer] = useState<CustomerPortfolioItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    cpf_cnpj: '',
    phone: '',
    email: '',
    city: '',
    address: '',
    notes: '',
    guardian_name: '',
    service_modality: 'Reforço Escolar',
    billing_mode: 'fechamento_mensal' as 'fechamento_mensal' | 'por_aula_no_dia' | 'esporadico' | 'pacote',
    lesson_price: '80',
    due_business_day: 5 as 5 | 10,
    recurring_weekdays: [] as number[],
    recurring_time: '14:00',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (isEduOrHealth && profFilter !== 'todos') {
        const assignedId = c.metadata?.professional_id || c.metadata?.assigned_professional_id || '';
        if (assignedId !== profFilter) return false;
      }

      if (portfolioFilter === 'renovacao') {
        const pkg = c.metadata?.active_package;
        if (!pkg || typeof pkg.total_sessions !== 'number') return false;
        const rem = Math.max(0, pkg.total_sessions - (Number(pkg.used_sessions) || 0));
        if (rem > 2) return false;
      } else if (portfolioFilter === 'ativos') {
        if (isEduOrHealth) {
          if (String(c.metadata?.status || '').toLowerCase() === 'inativo') return false;
        } else if (c.quotesCount <= 0) {
          return false;
        }
      } else if (portfolioFilter === 'inativos') {
        if (String(c.metadata?.status || '').toLowerCase() !== 'inativo') return false;
      } else if (portfolioFilter === 'com_historico') {
        if (c.workOrdersCount <= 0 && c.totalRevenue <= 0) return false;
      }

      if (!q) return true;
      const guardian = String(c.metadata?.guardian_name || '').toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        guardian.includes(q) ||
        (c.notes || '').toLowerCase().includes(q) ||
        (c.cpf_cnpj || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, portfolioFilter, profFilter, isEduOrHealth]);

  const parsedImportRows = useMemo(() => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows: Array<{
      name: string;
      phone: string;
      cpf_cnpj: string;
      city: string;
      notes: string;
    }> = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const sep = line.includes('\t') ? '\t' : line.includes(';') ? ';' : ',';
      const cols = line.split(sep).map((c) => c.trim().replace(/^"|"$/g, ''));
      const first = (cols[0] || '').toLowerCase();
      if (i === 0 && (first === 'nome' || first === 'aluno' || first === 'paciente' || first === 'cliente')) {
        continue;
      }
      if (!cols[0] || cols[0].length < 2) continue;
      rows.push({
        name: cols[0],
        phone: cols[1] || '',
        cpf_cnpj: cols[2] || '',
        city: cols[3] || '',
        notes: cols[4] || '',
        ...(isEduOrHealth
          ? {
              metadata: {
                ...(cols[5] ? { service_modality: cols[5] } : {}),
                ...(cols[6] && !Number.isNaN(Number(cols[6].replace(',', '.')))
                  ? { lesson_price: Number(cols[6].replace(',', '.')) }
                  : {}),
                billing_mode: cols[7] === 'por_aula' ? 'por_aula_no_dia' : 'fechamento_mensal',
                due_business_day: 5,
              },
            }
          : {}),
      } as any);
    }
    return rows;
  }, [importText]);

  async function handleImportSubmit() {
    if (parsedImportRows.length === 0) return;
    setImporting(true);
    setImportFeedback(null);
    try {
      const res = await fetch('/api/customers/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: parsedImportRows }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportFeedback(data?.error || 'Erro ao importar lista.');
      } else {
        const added: CustomerPortfolioItem[] = (data.customers || []).map((c: any) => ({
          ...c,
          quotesCount: 0,
          workOrdersCount: 0,
          totalRevenue: 0,
        }));
        setCustomers((prev) => [...added, ...prev]);
        setImportText('');
        setImportModalOpen(false);
        setImportFeedback(null);
      }
    } finally {
      setImporting(false);
    }
  }

  function handleCsvFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImportText(String(reader.result || ''));
    reader.readAsText(f, 'UTF-8');
  }

  function downloadTemplateCsv() {
    const csv = isEduOrHealth
      ? '\uFEFFNome;Telefone;CPF_Responsavel;Cidade;Observacoes;Modalidade;Valor_Aula;Modelo_Cobranca\r\n' +
        'Pedro Henrique (Mae Mariana);19999998888;;Indaiatuba;Ter e Qui 14h;Alfabetização;80;fechamento_mensal\r\n' +
        'Sofia Mendes;19988887777;123.456.789-00;Indaiatuba;Qua 15h;Inglês;90;por_aula\r\n'
      : '\uFEFFNome;Telefone;CPF_CNPJ;Cidade;Observacoes\r\n' +
        'PGL Logistica Ltda;19999998888;12.345.678/0001-90;Indaiatuba;Manutencao preventiva\r\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modelo-importacao-cadastros.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  const totalPortfolioRevenue = useMemo(
    () => customers.reduce((s, c) => s + (c.totalRevenue || 0), 0),
    [customers]
  );

  function openNew() {
    setEditingId(null);
    setForm({
      name: '',
      cpf_cnpj: '',
      phone: '',
      email: '',
      city: '',
      address: '',
      notes: '',
      guardian_name: '',
      service_modality: (segment || tenant?.segment) === 'saude_estetica' ? 'Psicoterapia Individual' : 'Alfabetização',
      billing_mode: 'fechamento_mensal',
      lesson_price: '80',
      due_business_day: 5,
      recurring_weekdays: [],
      recurring_time: '14:00',
    });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: CustomerPortfolioItem) {
    const meta = (c as any).metadata || {};
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      cpf_cnpj: c.cpf_cnpj || '',
      phone: c.phone || '',
      email: c.email || '',
      city: c.city || '',
      address: c.address || '',
      notes: c.notes || '',
      guardian_name: meta.guardian_name || '',
      service_modality:
        meta.service_modality ||
        ((segment || tenant?.segment) === 'saude_estetica' ? 'Psicoterapia Individual' : 'Alfabetização'),
      billing_mode: meta.billing_mode || 'fechamento_mensal',
      lesson_price: meta.lesson_price !== undefined ? String(meta.lesson_price) : '80',
      due_business_day: meta.due_business_day === 10 ? 10 : 5,
      recurring_weekdays: Array.isArray(meta.recurring_weekdays) ? meta.recurring_weekdays : [],
      recurring_time: meta.recurring_time || '14:00',
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const metadata_patch = isEduOrHealth
        ? {
            guardian_name: form.guardian_name.trim() || undefined,
            service_modality: form.service_modality,
            billing_mode: form.billing_mode,
            lesson_price: Math.max(0, Number(String(form.lesson_price).replace(',', '.')) || 0),
            due_business_day: form.due_business_day,
            recurring_weekdays: form.recurring_weekdays,
            recurring_time: form.recurring_time,
          }
        : undefined;
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingId, ...form, metadata_patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao salvar cliente.');
      } else {
        const saved = data.customer;
        if (editingId) {
          setCustomers((prev) =>
            prev.map((c) => (c.id === editingId ? { ...c, ...saved } : c))
          );
        } else {
          setCustomers((prev) => [
            { ...saved, quotesCount: 0, workOrdersCount: 0, totalRevenue: 0 },
            ...prev,
          ]);
        }
        setModalOpen(false);
      }
    } catch {
      setError('Erro de conexão ao salvar cliente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir este cliente do portfólio?')) return;
    const res = await fetch(`/api/customers?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setCustomers((prev) => prev.filter((c) => c.id !== id));
    }
  }

  return (
    <div className="space-y-4">
      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[11px] font-medium text-slate-500 block">{skill.labels.customers} no Portfólio</span>
          <strong className="text-xl font-bold text-slate-900 mt-0.5 block">{customers.length}</strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <span className="text-[11px] font-medium text-slate-500 block">Com {skill.labels.orders}</span>
          <strong className="text-xl font-bold text-sky-700 mt-0.5 block">
            {customers.filter((c) => c.workOrdersCount > 0).length}
          </strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 col-span-2 sm:col-span-1">
          <span className="text-[11px] font-medium text-slate-500 block">Volume Total</span>
          <strong className="text-xl font-bold text-emerald-700 mt-0.5 block">
            {brl(totalPortfolioRevenue)}
          </strong>
        </div>
      </div>

      {/* Filtros rápidos de portfólio + Profissional (Multi-Profissional) */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(isEduOrHealth
            ? [
                { id: 'ativos', label: `Ativos (${customers.filter((c) => String(c.metadata?.status || '').toLowerCase() !== 'inativo').length})` },
                { id: 'inativos', label: `Inativos (${customers.filter((c) => String(c.metadata?.status || '').toLowerCase() === 'inativo').length})` },
                { id: 'todos', label: `Todos (${customers.length})` },
                { id: 'renovacao', label: 'Pacote acabando (≤2)' },
              ]
            : [
                { id: 'todos', label: `Todos (${customers.length})` },
                { id: 'com_historico', label: 'Com OS / Receita' },
                { id: 'ativos', label: 'Com Orçamentos' },
              ]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setPortfolioFilter(f.id as any)}
              className={`h-8 px-3 rounded-xl font-semibold border transition ${
                portfolioFilter === f.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isEduOrHealth && professionals.length > 1 && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500">Profissional:</span>
            <select
              value={profFilter}
              onChange={(e) => setProfFilter(e.target.value)}
              className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="todos">Todas ({professionals.length})</option>
              {professionals.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Barra de busca + Novo Cliente */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, CPF/CNPJ, telefone ou cidade..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-sky-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportFeedback(null);
              setImportModalOpen(true);
            }}
            className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Importar Lista / Excel
          </button>
          <button
            type="button"
            onClick={openNew}
            className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
          >
            <Plus className="w-4 h-4" /> Novo Cadastro
          </button>
        </div>
      </div>

      {/* Lista do portfólio */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">
            {tenant?.segment === 'educacao'
              ? 'Nenhum aluno encontrado'
              : tenant?.segment === 'saude_estetica'
              ? 'Nenhum paciente encontrado'
              : 'Nenhum cliente encontrado'}
          </p>
          <p className="text-xs text-slate-500">
            {tenant?.segment === 'educacao'
              ? 'Cadastre seus alunos e responsáveis manualmente ou importe sua lista em Excel/CSV.'
              : tenant?.segment === 'saude_estetica'
              ? 'Cadastre seus pacientes manualmente ou importe sua lista em Excel/CSV.'
              : 'Cadastre seus clientes manualmente ou aprove orçamentos para montar o portfólio automaticamente.'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
          {filtered.map((c) => {
            const waUrl = c.phone
              ? waLinkToCustomer(c.phone, `Olá ${c.name}! Tudo bem?`)
              : null;

            return (
              <div
                key={c.id}
                className="px-4 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{c.name}</span>
                    {c.cpf_cnpj && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {c.cpf_cnpj}
                      </span>
                    )}
                    {c.workOrdersCount > 0 && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                        <Wrench className="w-2.5 h-2.5" /> {c.workOrdersCount}{' '}
                        {tenant?.segment === 'educacao'
                          ? 'aulas'
                          : tenant?.segment === 'saude_estetica'
                          ? 'sessões'
                          : 'OS'}
                      </span>
                    )}
                    {(c as any)?.metadata?.service_modality && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {(c as any).metadata.service_modality}
                      </span>
                    )}
                    {typeof (c as any)?.metadata?.lesson_price === 'number' && (c as any).metadata.lesson_price > 0 && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                        {brl((c as any).metadata.lesson_price)}/{tenant?.segment === 'educacao' ? 'aula' : 'sessão'} ·{' '}
                        {(c as any).metadata.billing_mode === 'por_aula_no_dia'
                          ? 'Paga no dia'
                          : (c as any).metadata.billing_mode === 'esporadico'
                          ? 'Esporádico'
                          : (c as any).metadata.billing_mode === 'pacote'
                          ? 'Pacote'
                          : `Fechamento Mensal (${(c as any).metadata.due_business_day || 5}º dia útil)`}
                      </span>
                    )}
                    {Array.isArray((c as any)?.metadata?.recurring_weekdays) &&
                      (c as any).metadata.recurring_weekdays.length > 0 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">
                          {((c as any).metadata.recurring_weekdays as number[])
                            .map((d) => ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][d])
                            .join(', ')}{' '}
                          às {(c as any).metadata.recurring_time || '14:00'}
                        </span>
                      )}
                    {(c as any)?.metadata?.active_package &&
                      typeof (c as any).metadata.active_package.total_sessions === 'number' && (() => {
                        const pkg = (c as any).metadata.active_package;
                        const rem = Math.max(0, pkg.total_sessions - (Number(pkg.used_sessions) || 0));
                        return (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            Restam {rem}/{pkg.total_sessions}{' '}
                            {tenant?.segment === 'educacao' ? 'aulas' : 'sessões'}
                          </span>
                        );
                      })()}
                  </div>
                  <p className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {c.city && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" /> {c.city}
                      </span>
                    )}
                    {c.phone && <span>· {c.phone}</span>}
                    {c.email && <span>· {c.email}</span>}
                    {c.totalRevenue > 0 && (
                      <span className="font-semibold text-emerald-700">· {brl(c.totalRevenue)}</span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {(segment === 'educacao' || segment === 'saude_estetica') && (
                    <Link
                      href={`/trilhas?aluno=${c.id}`}
                      className="h-8 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {segment === 'educacao' ? 'Iniciar Aula / Trilha' : 'Sessão na Trilha'}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setDossierCustomer(c)}
                    className="h-8 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1 transition"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    {segment === 'educacao' ? 'Aulas & Evolução' : segment === 'saude_estetica' ? 'Prontuário' : 'Dossiê'}
                  </button>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium inline-flex items-center gap-1 transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(c)}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(c.id)}
                    className="h-8 px-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    title="Excluir cliente"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Novo / Editar Cliente */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto my-auto">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId
                    ? tenant?.segment === 'educacao'
                      ? 'Editar Aluno'
                      : tenant?.segment === 'saude_estetica'
                      ? 'Editar Paciente'
                      : 'Editar Cliente'
                    : tenant?.segment === 'educacao'
                    ? 'Novo Aluno'
                    : tenant?.segment === 'saude_estetica'
                    ? 'Novo Paciente'
                    : 'Novo Cliente no Portfólio'}
                </h3>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-3 text-xs">
              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">
                  {error}
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {tenant?.segment === 'educacao'
                    ? 'Nome completo do Aluno *'
                    : tenant?.segment === 'saude_estetica'
                    ? 'Nome completo do Paciente *'
                    : 'Nome / Razão Social *'}
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={
                    tenant?.segment === 'educacao'
                      ? 'Ex: Lucas Mendes Silva'
                      : tenant?.segment === 'saude_estetica'
                      ? 'Ex: Mariana Costa Oliveira'
                      : 'Ex: PGL Prime Agenciamento de Carga Ltda'
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tenant?.segment === 'educacao'
                      ? 'CPF do Responsável (para recibo/NF)'
                      : tenant?.segment === 'saude_estetica'
                      ? 'CPF (para recibo / Receita Saúde)'
                      : 'CPF / CNPJ (para NFS-e)'}
                  </label>
                  <input
                    value={form.cpf_cnpj}
                    onChange={(e) => setForm({ ...form, cpf_cnpj: e.target.value })}
                    placeholder={
                      tenant?.segment === 'educacao' || tenant?.segment === 'saude_estetica'
                        ? '000.000.000-00'
                        : '00.000.000/0001-00'
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tenant?.segment === 'educacao' ? 'WhatsApp do Responsável' : 'WhatsApp / Telefone'}
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="(19) 99999-9999"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {tenant?.segment === 'educacao'
                      ? 'E-mail do Responsável'
                      : tenant?.segment === 'saude_estetica'
                      ? 'E-mail do Paciente / Pagador'
                      : 'E-mail (para NF e propostas)'}
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder={
                      tenant?.segment === 'educacao'
                        ? 'responsavel@email.com'
                        : tenant?.segment === 'saude_estetica'
                        ? 'paciente@email.com'
                        : 'financeiro@cliente.com.br'
                    }
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Cidade</label>
                  <input
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Ex: Indaiatuba"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200"
                  />
                </div>
              </div>

              {isEduOrHealth && (
                <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/80 p-3 space-y-2.5">
                  <p className="font-bold text-emerald-950 text-[11px]">
                    Plano Pedagógico / Atendimento, Horário Fixo e Forma de Cobrança
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        {tenant?.segment === 'educacao' ? 'Nome do Responsável (Mãe/Pai)' : 'Responsável / Pagador'}
                      </label>
                      <input
                        value={form.guardian_name}
                        onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                        placeholder="Ex: Mariana Silva"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        {tenant?.segment === 'educacao' ? 'Área / Modalidade' : 'Especialidade'}
                      </label>
                      <select
                        value={form.service_modality}
                        onChange={(e) => setForm({ ...form, service_modality: e.target.value })}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                      >
                        {(tenant?.segment === 'educacao'
                          ? [
                              'Alfabetização',
                              'Inglês',
                              'Reforço Escolar',
                              'Psicopedagogia',
                              'Neuropsicopedagogia',
                              'Preparação para Provas',
                            ]
                          : [
                              'Psicoterapia Individual',
                              'Psicoterapia Infantil',
                              'Avaliação Neuropsicológica',
                              'Psicopedagogia / Neuropsicopedagogia',
                              'Orientação Parental',
                            ]
                        ).map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="sm:col-span-2">
                      <label className="block font-medium text-slate-700 mb-1">Modelo de Cobrança</label>
                      <select
                        value={form.billing_mode}
                        onChange={(e) => setForm({ ...form, billing_mode: e.target.value as any })}
                        className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="fechamento_mensal">
                          Recorrente · Paga no fim do mês (pelas aulas realizadas)
                        </option>
                        <option value="por_aula_no_dia">
                          Recorrente / Avulso · Paga ao final de cada aula
                        </option>
                        <option value="esporadico">
                          Esporádico · Vai só em semana de prova / pontual
                        </option>
                        <option value="pacote">Pacote fechado de aulas</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Valor da {tenant?.segment === 'educacao' ? 'Aula' : 'Sessão'} (R$)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={form.lesson_price}
                        onChange={(e) => setForm({ ...form, lesson_price: e.target.value })}
                        placeholder="80.00"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  </div>

                  {form.billing_mode === 'fechamento_mensal' && (
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Prazo combinado de acerto (mês seguinte)
                      </label>
                      <div className="flex gap-2">
                        {([5, 10] as const).map((bd) => (
                          <button
                            key={bd}
                            type="button"
                            onClick={() => setForm({ ...form, due_business_day: bd })}
                            className={`h-8 px-3 rounded-lg border font-semibold ${
                              form.due_business_day === bd
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            Até o {bd}º dia útil
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block font-medium text-slate-700 mb-1">
                      Dias e horário fixo na agenda (opcional — para alunos recorrentes)
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { d: 1, l: 'Seg' },
                        { d: 2, l: 'Ter' },
                        { d: 3, l: 'Qua' },
                        { d: 4, l: 'Qui' },
                        { d: 5, l: 'Sex' },
                        { d: 6, l: 'Sáb' },
                      ].map(({ d, l }) => {
                        const active = form.recurring_weekdays.includes(d);
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                recurring_weekdays: active
                                  ? prev.recurring_weekdays.filter((x) => x !== d)
                                  : [...prev.recurring_weekdays, d].sort(),
                              }))
                            }
                            className={`h-8 px-2.5 rounded-lg border font-semibold ${
                              active
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            {l}
                          </button>
                        );
                      })}
                      <input
                        type="time"
                        value={form.recurring_time}
                        onChange={(e) => setForm({ ...form, recurring_time: e.target.value })}
                        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">Endereço completo</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Rua, número, bairro..."
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">{skill.labels.notesLabel}</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={skill.labels.notesPlaceholder}
                  className="w-full p-2.5 rounded-lg border border-slate-200"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {saving
                    ? 'Salvando...'
                    : tenant?.segment === 'educacao'
                    ? 'Salvar Aluno'
                    : tenant?.segment === 'saude_estetica'
                    ? 'Salvar Paciente'
                    : 'Salvar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[92dvh] overflow-y-auto p-5 space-y-4 shadow-xl text-xs my-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Importar {skill.labels.customers} em Lote
                </h2>
                <p className="text-[11px] text-slate-500">
                  Suba um arquivo CSV ou cole linhas direto do Excel (Nome; Telefone; CPF; Cidade; Observações).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {importFeedback && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-rose-800">
                {importFeedback}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-sky-600" />
                Escolher arquivo (.csv / .txt)
                <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="hidden" />
              </label>

              <button
                type="button"
                onClick={downloadTemplateCsv}
                className="text-sky-700 hover:underline font-semibold"
              >
                Baixar planilha modelo (.csv)
              </button>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Ou cole aqui as linhas (1 por linha):
              </label>
              <textarea
                rows={6}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={'Maria Silva; 19999998888; ; Indaiatuba; Aula terça e quinta 14h\nJoão Pedro; 19988887777; 123.456.789-00; Campinas;'}
                className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px]"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-slate-600 font-medium">
                {parsedImportRows.length > 0
                  ? `${parsedImportRows.length} cadastro(s) pronto(s) para importar`
                  : 'Nenhum cadastro detectado ainda'}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="h-9 px-3.5 rounded-lg border border-slate-200 text-slate-600 font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={importing || parsedImportRows.length === 0}
                  onClick={handleImportSubmit}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Importar {parsedImportRows.length > 0 ? `(${parsedImportRows.length})` : ''}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {dossierCustomer && (
        <CustomerDossierDrawer
          customer={dossierCustomer}
          segment={segment}
          currentUserId={currentUserId}
          userRole={userRole}
          professionals={professionals}
          onClose={() => setDossierCustomer(null)}
          onProfessionalAssigned={(profId) => {
            setCustomers((prev) =>
              prev.map((item) =>
                item.id === dossierCustomer.id
                  ? { ...item, metadata: { ...(item.metadata || {}), assigned_professional_id: profId } }
                  : item
              )
            );
            setDossierCustomer((prev) =>
              prev
                ? { ...prev, metadata: { ...(prev.metadata || {}), assigned_professional_id: profId } }
                : prev
            );
          }}
          onPackageUpdated={(pkg) => {
            setCustomers((prev) =>
              prev.map((item) =>
                item.id === dossierCustomer.id
                  ? { ...item, metadata: { ...(item.metadata || {}), active_package: pkg } }
                  : item
              )
            );
            setDossierCustomer((prev) =>
              prev
                ? { ...prev, metadata: { ...(prev.metadata || {}), active_package: pkg } }
                : prev
            );
          }}
        />
      )}
    </div>
  );
}
