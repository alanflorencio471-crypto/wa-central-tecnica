'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Search, 
  Filter, 
  ExternalLink, 
  MessageSquare, 
  ClipboardCheck, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  AirVent,
  MapPin,
  Loader2
} from 'lucide-react';

interface QuoteItem {
  id: string;
  quote_number: string;
  customer_name: string;
  customer_phone: string;
  customer_city: string;
  status: string;
  service_type: string;
  equipment_brand?: string;
  equipment_model?: string;
  equipment_btus?: string;
  total: number;
  total_pix: number;
  share_token?: string;
  created_at: string;
  items?: any[];
}

export default function OrcamentosManager({ initialQuotes }: { initialQuotes: QuoteItem[] }) {
  const [quotes, setQuotes] = useState<QuoteItem[]>(initialQuotes);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'Pendente' | 'Aprovado' | 'Recusado'>('todos');
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const filtered = quotes.filter((q) => {
    const matchesStatus = statusFilter === 'todos' || q.status === statusFilter;
    const term = search.toLowerCase();
    const matchesSearch =
      !term ||
      q.quote_number.toLowerCase().includes(term) ||
      q.customer_name.toLowerCase().includes(term) ||
      (q.customer_phone && q.customer_phone.includes(term)) ||
      (q.equipment_brand && q.equipment_brand.toLowerCase().includes(term)) ||
      (q.equipment_model && q.equipment_model.toLowerCase().includes(term));

    return matchesStatus && matchesSearch;
  });

  async function handleUpdateStatus(quoteId: string, newStatus: string) {
    setLoadingAction(quoteId);
    try {
      const res = await fetch('/manual/api/public/quotes/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quoteId, status: newStatus }),
      });

      if (res.ok) {
        setQuotes((prev) =>
          prev.map((q) => (q.id === quoteId ? { ...q, status: newStatus } : q))
        );
      } else {
        alert('Erro ao atualizar status.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão ao atualizar status.');
    } finally {
      setLoadingAction(null);
    }
  }

  function formatBRL(val: number) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Barra de Filtros e Busca */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por cliente, telefone, número ou modelo..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['todos', 'Pendente', 'Aprovado', 'Recusado'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st === 'todos' ? 'Todos os Orçamentos' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Orçamentos */}
      {filtered.length === 0 ? (
        <div className="p-12 text-center text-slate-400">
          <p className="text-sm">Nenhum orçamento encontrado com os filtros atuais.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Número</th>
                <th className="py-3 px-4">Cliente / Região</th>
                <th className="py-3 px-4">Equipamento</th>
                <th className="py-3 px-4">Valor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((q) => {
                const isAprovado = q.status === 'Aprovado';
                const createdDate = new Date(q.created_at).toLocaleDateString('pt-BR');
                const cleanPhone = (q.customer_phone || '').replace(/\D/g, '');
                const whatsUrl = cleanPhone
                  ? `https://wa.me/55${cleanPhone}?text=${encodeURIComponent(
                      `Olá, ${q.customer_name}! Tudo bem? Gostaria de falar sobre a proposta ${q.quote_number} da W.A. Climatização.`
                    )}`
                  : null;

                const viewUrl = q.share_token
                  ? `/manual/proposta?token=${q.share_token}`
                  : `/manual/proposta?numero=${encodeURIComponent(q.quote_number)}`;

                return (
                  <tr key={q.id} className="hover:bg-slate-50/70 transition">
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900 block">{q.quote_number}</span>
                      <span className="text-xs text-slate-400">{createdDate}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-800 block">{q.customer_name}</span>
                      <span className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        {q.customer_city || 'Indaiatuba'} {q.customer_phone ? `• ${q.customer_phone}` : ''}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-800 font-medium block">
                        {q.equipment_brand || 'Marca não informada'}
                      </span>
                      <span className="text-xs text-slate-500">
                        {q.equipment_model ? `${q.equipment_model} • ` : ''}
                        {q.equipment_btus ? `${q.equipment_btus} BTUs` : 'Capacidade padrão'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {q.total > 0 ? (
                        <>
                          <span className="font-bold text-slate-900 block">{formatBRL(q.total)}</span>
                          {q.total_pix > 0 && q.total_pix < q.total && (
                            <span className="text-[11px] text-emerald-600 block">PIX: {formatBRL(q.total_pix)}</span>
                          )}
                        </>
                      ) : (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-800 border border-amber-300">
                            Aguardando Refinamento
                          </span>
                          <span className="text-[10px] text-slate-500 block mt-0.5">Lead do Site (R$ 0,00)</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={q.status}
                        onChange={(e) => handleUpdateStatus(q.id, e.target.value)}
                        disabled={loadingAction === q.id}
                        className={`text-xs font-bold rounded-lg px-2.5 py-1 border transition focus:outline-none ${
                          isAprovado
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : q.status === 'Recusado'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        <option value="Pendente">Pendente</option>
                        <option value="Aprovado">Aprovado</option>
                        <option value="Recusado">Recusado</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={viewUrl}
                          target="_blank"
                          title="Abrir proposta como o cliente visualiza"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>

                        {whatsUrl && (
                          <a
                            href={whatsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Conversar com cliente no WhatsApp"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 transition"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
