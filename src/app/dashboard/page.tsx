import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { scheduleLabel } from '@/lib/agenda';
import {
  ArrowRight,
  Bot,
  Camera,
  BookOpen,
  AlertTriangle,
  Calendar,
  Wrench,
  FileText,
  DollarSign,
  MapPin,
  CheckCircle2,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role } = ctx;
  const admin = createAdminSupabase();
  const isManager = role === 'admin' || role === 'commercial';
  const isClient = role === 'client';

  const [{ data: quotes }, { data: workOrders }] = await Promise.all([
    isManager
      ? admin
          .from('quotes')
          .select('id, quote_number, customer_name, customer_city, equipment_brand, equipment_btus, quantity, total, status, created_at')
          .order('created_at', { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] as any[] }),
    !isClient
      ? admin
          .from('work_orders')
          .select('id, order_number, customer_name, customer_city, customer_address, equipment_brand, equipment_model, status, scheduled_for, technician_id, technician_name, created_at')
          .neq('status', 'cancelada')
          .neq('status', 'concluida')
          .order('scheduled_for', { ascending: true, nullsFirst: true })
          .limit(100)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const allQuotes = quotes || [];
  const allWOs = (workOrders || []).filter((wo: any) =>
    role === 'technician' ? !wo.technician_id || wo.technician_id === ctx.user.id : true
  );

  const pendingLeads = allQuotes.filter((q: any) => q.status === 'Pendente' && !(Number(q.total) > 0));
  const openQuotes = allQuotes.filter((q: any) => q.status === 'Pendente' && Number(q.total) > 0);
  const unscheduledWOs = allWOs.filter((wo: any) => !wo.scheduled_for);
  const scheduledWOs = allWOs.filter((wo: any) => !!wo.scheduled_for);

  const firstName = (profile.full_name || 'Equipe').split(' ')[0];

  if (isClient) {
    return (
      <AppShell userName={profile.full_name} role={role}>
        <div className="max-w-3xl space-y-5">
          <PageHeader
            title={`Olá, ${firstName}`}
            description="Bem-vindo à Central da W.A. Climatização."
          />
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="Área do Cliente"
            description="Para acompanhar um orçamento, agendar uma visita ou visualizar um atendimento em andamento, utilize o link enviado no seu WhatsApp."
            action={
              <Link
                href="/apresentacao"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
              >
                Conhecer a W.A. Climatização <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-5">
        <PageHeader
          title={`Olá, ${firstName}`}
          description={
            isManager
              ? 'Resumo do que precisa da sua atenção agora.'
              : 'Seus atendimentos ativos e ferramentas de campo.'
          }
          actions={
            isManager ? (
              <>
                <Link
                  href="/orcamentos"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                >
                  <FileText className="w-3.5 h-3.5" /> Orçamentos
                </Link>
                <Link
                  href="/agenda"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition"
                >
                  <Calendar className="w-3.5 h-3.5" /> Agenda
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/ordens-servico"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                >
                  <Wrench className="w-3.5 h-3.5" /> Minhas OS
                </Link>
                <Link
                  href="/scanner"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium transition"
                >
                  <Camera className="w-3.5 h-3.5" /> Ler Etiqueta
                </Link>
              </>
            )
          }
        />

        {/* Indicadores enxutos */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {isManager ? (
            <>
              <Link
                href="/orcamentos"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  {pendingLeads.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                  Aguardando preço
                </span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">
                  {pendingLeads.length}
                </span>
              </Link>
              <Link
                href="/orcamentos"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 block">Em negociação</span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">
                  {openQuotes.length}
                </span>
              </Link>
              <Link
                href="/agenda"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  {unscheduledWOs.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                  Aprovados sem data
                </span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">
                  {unscheduledWOs.length}
                </span>
              </Link>
              <Link
                href="/ordens-servico"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5">
                  {scheduledWOs.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
                  Agendados / Em campo
                </span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">
                  {scheduledWOs.length}
                </span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/agenda"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 block">Atendimentos agendados</span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">{scheduledWOs.length}</span>
              </Link>
              <Link
                href="/ordens-servico"
                className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-slate-300 transition"
              >
                <span className="text-[11px] font-medium text-slate-500 block">OS abertas</span>
                <span className="text-xl font-semibold text-slate-900 mt-1 block">{allWOs.length}</span>
              </Link>
            </>
          )}
        </div>

        {/* Blocos de Ação Imediata */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {isManager && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-800">
                  Novos Leads Aguardando Preço ({pendingLeads.length})
                </h2>
                <Link
                  href="/orcamentos"
                  className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1"
                >
                  Ver todos <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              {pendingLeads.length === 0 ? (
                <p className="p-6 text-xs text-slate-500 text-center">
                  Nenhum lead pendente de precificação.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {pendingLeads.slice(0, 6).map((q: any) => (
                    <div
                      key={q.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {q.customer_name}{' '}
                          <span className="font-normal text-slate-400">• {q.quote_number}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {q.customer_city || 'Indaiatuba'}
                          {q.equipment_brand ? ` • ${q.equipment_brand}` : ''}
                          {q.equipment_btus ? ` ${q.equipment_btus} BTUs` : ''}
                          {(q.quantity || 1) > 1 ? ` (${q.quantity} un.)` : ''}
                        </p>
                      </div>
                      <Link
                        href={`/orcamentos?refinar=${encodeURIComponent(q.quote_number)}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium whitespace-nowrap transition"
                      >
                        Precificar
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section
            className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${
              !isManager ? 'lg:col-span-2' : ''
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-800">
                Próximos Atendimentos & Escala ({allWOs.length})
              </h2>
              <Link
                href="/agenda"
                className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1"
              >
                Abrir agenda <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {allWOs.length === 0 ? (
              <p className="p-6 text-xs text-slate-500 text-center">
                Nenhum atendimento pendente na escala.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {allWOs.slice(0, 6).map((wo: any) => {
                  const sched = wo.scheduled_for ? scheduleLabel(wo.scheduled_for) : null;
                  return (
                    <div
                      key={wo.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {wo.customer_name}{' '}
                          <span className="font-normal text-slate-400">• {wo.order_number}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{wo.customer_city || 'Indaiatuba'}</span>
                          <span>•</span>
                          <span
                            className={
                              sched ? 'text-slate-700 font-medium capitalize' : 'text-amber-700 font-medium'
                            }
                          >
                            {sched || 'Sem data definida'}
                          </span>
                        </p>
                      </div>
                      <Link
                        href={
                          !sched && isManager
                            ? `/agenda?os=${encodeURIComponent(wo.order_number)}`
                            : `/ordens-servico?os=${encodeURIComponent(wo.order_number)}`
                        }
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-medium whitespace-nowrap transition"
                      >
                        {!sched && isManager ? 'Agendar' : 'Abrir OS'}
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Atalhos discretos respeitando RBAC */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-xs">
          <span className="text-slate-500 font-medium mr-1">Acesso rápido:</span>
          {isManager && (
            <Link
              href="/precos"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
            >
              <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Tabela de Preços
            </Link>
          )}
          {(role === 'admin' || role === 'technician') && (
            <Link
              href="/assistente"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
            >
              <Bot className="w-3.5 h-3.5 text-slate-400" /> IA Técnica
            </Link>
          )}
          <Link
            href="/manuais"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-400" /> Manuais
          </Link>
          <Link
            href="/erros"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-slate-400" /> Códigos de Erro
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
