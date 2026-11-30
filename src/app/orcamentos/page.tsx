import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { 
  FileText, 
  PlusCircle, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  ExternalLink, 
  MessageSquare, 
  MapPin, 
  ClipboardList, 
  AirVent,
  Search,
  DollarSign
} from 'lucide-react';
import OrcamentosManager from './OrcamentosManager';

export const metadata = {
  title: 'Gestão de Orçamentos | WA Central Técnica',
  description: 'Controle comercial, orçamentos inteligentes e conversão em Ordens de Serviço.',
};

export const dynamic = 'force-dynamic';

export default async function OrcamentosPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { supabase, profile, role } = ctx;

  // Busca todos os orçamentos com a OS vinculada (para mostrar se já foi agendado)
  const { data: quotes, error } = await supabase
    .from('quotes')
    .select('*, work_orders(id, order_number, scheduled_for, technician_name, status)')
    .order('created_at', { ascending: false });

  const allQuotes = quotes || [];
  const pendentes = allQuotes.filter((q) => q.status === 'Pendente');
  const aprovados = allQuotes.filter((q) => q.status === 'Aprovado');
  const totalAprovado = aprovados.reduce((acc, q) => acc + (Number(q.total) || 0), 0);
  const totalPendente = pendentes.reduce((acc, q) => acc + (Number(q.total) || 0), 0);

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-6">
        {/* Cabeçalho da Página */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <FileText className="w-7 h-7 text-sky-600" />
              Gestão de Orçamentos
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Acompanhe as propostas comerciais geradas, status de aprovação e converta em Ordens de Serviço.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href="https://waarcondicionado.com.br/orcamentos.html"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm shadow-sm transition"
            >
              <PlusCircle className="w-4 h-4" />
              Novo Orçamento
            </a>
          </div>
        </div>

        {/* Métricas Comerciais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Total Orçamentos</span>
              <span className="text-2xl font-black text-slate-900 mt-1 block">{allQuotes.length}</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600">
              <FileText className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider block">Pendentes</span>
              <span className="text-2xl font-black text-amber-700 mt-1 block">{pendentes.length}</span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                {totalPendente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Clock className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider block">Aprovados</span>
              <span className="text-2xl font-black text-emerald-700 mt-1 block">{aprovados.length}</span>
              <span className="text-[11px] text-emerald-600 block mt-0.5">
                {totalAprovado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-6 h-6" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-sky-600 uppercase tracking-wider block">Taxa de Conversão</span>
              <span className="text-2xl font-black text-sky-800 mt-1 block">
                {allQuotes.length > 0 ? Math.round((aprovados.length / allQuotes.length) * 100) : 0}%
              </span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* Gerenciador de Lista Interativo */}
        <OrcamentosManager initialQuotes={allQuotes} />
      </div>
    </AppShell>
  );
}
