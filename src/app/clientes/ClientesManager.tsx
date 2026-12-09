'use client';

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
}: {
  initialCustomers: CustomerPortfolioItem[];
  segment?: string;
}) {
  const { tenant } = useTenant();
  const skill = getBusinessSkill(segment || tenant?.segment, tenant?.slug);
  const [customers, setCustomers] = useState<CustomerPortfolioItem[]>(initialCustomers);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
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
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.cpf_cnpj || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.city || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalPortfolioRevenue = useMemo(
    () => customers.reduce((s, c) => s + (c.totalRevenue || 0), 0),
    [customers]
  );

  function openNew() {
    setEditingId(null);
    setForm({ name: '', cpf_cnpj: '', phone: '', email: '', city: '', address: '', notes: '' });
    setError(null);
    setModalOpen(true);
  }

  function openEdit(c: CustomerPortfolioItem) {
    setEditingId(c.id);
    setForm({
      name: c.name || '',
      cpf_cnpj: c.cpf_cnpj || '',
      phone: c.phone || '',
      email: c.email || '',
      city: c.city || '',
      address: c.address || '',
      notes: c.notes || '',
    });
    setError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/manual/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingId, ...form }),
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
    const res = await fetch(`/manual/api/customers?id=${encodeURIComponent(id)}`, {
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
        <button
          type="button"
          onClick={openNew}
          className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" /> Novo Cliente
        </button>
      </div>

      {/* Lista do portfólio */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">Nenhum cliente encontrado</p>
          <p className="text-xs text-slate-500">
            Cadastre seus clientes manualmente ou aprove orçamentos para montar o portfólio automaticamente.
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
                        <Wrench className="w-2.5 h-2.5" /> {c.workOrdersCount} OS
                      </span>
                    )}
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
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  {editingId ? 'Editar Cliente' : 'Novo Cliente no Portfólio'}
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
                <label className="block font-medium text-slate-700 mb-1">Nome / Razão Social *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex: PGL Prime Agenciamento de Carga Ltda"
                  className="w-full h-9 px-3 rounded-lg border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">CPF / CNPJ (para NFS-e)</label>
                  <input
                    value={form.cpf_cnpj}
                    onChange={(e) => setForm({ ...form, cpf_cnpj: e.target.value })}
                    placeholder="00.000.000/0001-00"
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">WhatsApp / Telefone</label>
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
                  <label className="block font-medium text-slate-700 mb-1">E-mail (para NF e propostas)</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="financeiro@cliente.com.br"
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
                  {saving ? 'Salvando...' : 'Salvar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {dossierCustomer && (
        <CustomerDossierDrawer
          customer={dossierCustomer}
          segment={segment}
          onClose={() => setDossierCustomer(null)}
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
