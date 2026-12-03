import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getPricingTable } from '@/lib/pricing-server';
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

  // Busca todos os orçamentos com a OS vinculada e tabela de preços atual
  const [{ data: quotes }, pricing] = await Promise.all([
    supabase
      .from('quotes')
      .select('*, work_orders(id, order_number, scheduled_for, technician_name, status)')
      .order('created_at', { ascending: false }),
    getPricingTable(supabase),
  ]);

  const allQuotes = quotes || [];
  const pendentes = allQuotes.filter((q) => q.status === 'Pendente');
  const aprovados = allQuotes.filter((q) => q.status === 'Aprovado');
  const totalAprovado = aprovados.reduce((acc, q) => acc + (Number(q.total) || 0), 0);
  const totalPendente = pendentes.reduce((acc, q) => acc + (Number(q.total) || 0), 0);

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-4">
        {/* Cabeçalho + Resumo Compacto em 1 Linha */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Orçamentos</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Precifique leads, envie propostas e acompanhe aprovações.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-slate-500">Total: </span>
              <strong className="text-slate-900">{allQuotes.length}</strong>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-amber-700">Pendentes: </span>
              <strong className="text-slate-900">{pendentes.length}</strong>
              <span className="text-slate-400 ml-1">
                ({totalPendente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
              </span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-emerald-700">Aprovados: </span>
              <strong className="text-slate-900">{aprovados.length}</strong>
              <span className="text-emerald-700 ml-1">
                ({totalAprovado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })})
              </span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5">
              <span className="text-slate-500">Conversão: </span>
              <strong className="text-slate-900">
                {allQuotes.length > 0 ? Math.round((aprovados.length / allQuotes.length) * 100) : 0}%
              </strong>
            </div>
          </div>
        </div>

        {/* Gerenciador de Lista Interativo */}
        <OrcamentosManager initialQuotes={allQuotes} pricing={pricing} />
      </div>
    </AppShell>
  );
}
