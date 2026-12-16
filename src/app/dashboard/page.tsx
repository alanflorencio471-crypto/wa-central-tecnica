import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DashboardCommercialCard } from './DashboardCommercialCard';
import { DashboardOnboardingCard } from './DashboardOnboardingCard';
import { publicOriginForTenant, scheduleLabel, waLinkToCustomer, fromScheduledIso } from '@/lib/agenda';
import { msgConfirmation } from '@/lib/whatsapp-messages';
import { getOrganizationSettings } from '@/lib/organization';
import { getBusinessSkill } from '@/lib/business-skills';
import { DashboardBookButton } from '@/components/agenda/DashboardBookButton';
import { FollowupQueueCard, FollowupQueueItem } from '@/components/dashboard/FollowupQueueCard';
import { extractFollowup } from '@/lib/crm-followup';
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
  AlertCircle,
  TrendingUp,
  Clock,
  UserX,
  Package,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default async function DashboardPage() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');

  const { profile, role, supabase, tenantId } = ctx;
  const isManager =
    role === 'owner' || role === 'admin' || role === 'manager' || role === 'commercial';
  const isClient = role === 'client';

  const admin = createAdminSupabase();
  const [{ data: quotes }, { data: workOrders }, { data: customers }, org, { data: memberships }] = await Promise.all([
    isManager
      ? admin
          .from('quotes')
          .select(
            'id, quote_number, customer_id, customer_name, customer_phone, customer_city, service_type, equipment_brand, equipment_btus, quantity, total, total_pix, status, notes, created_at'
          )
          .eq('tenant_id', tenantId)
          .order('created_at', { ascending: false })
          .limit(200)
      : Promise.resolve({ data: [] as any[] }),
    !isClient
      ? admin
          .from('work_orders')
          .select(
            'id, order_number, customer_name, customer_phone, customer_city, customer_address, service_type, equipment_brand, equipment_model, status, scheduled_for, technician_id, share_token, total_service, created_at'
          )
          .eq('tenant_id', tenantId)
          .neq('status', 'cancelada')
          .order('scheduled_for', { ascending: true, nullsFirst: true })
          .limit(200)
      : Promise.resolve({ data: [] as any[] }),
    isManager
      ? admin
          .from('customers')
          .select('id, name, phone, metadata')
          .eq('tenant_id', tenantId)
          .limit(300)
      : Promise.resolve({ data: [] as any[] }),
    getOrganizationSettings(tenantId),
    isManager
      ? admin
          .from('tenant_memberships')
          .select('user_id, role')
          .eq('tenant_id', tenantId)
          .eq('status', 'active')
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const memberIds = (memberships || []).map((m: any) => m.user_id).filter(Boolean);
  const { data: memberProfiles } = memberIds.length
    ? await admin.from('profiles').select('id, full_name').in('id', memberIds)
    : { data: [] as any[] };
  const memberNameMap = new Map<string, string>((memberProfiles || []).map((p: any) => [p.id, p.full_name || 'Equipe']));
  const teamMembers = (memberships || []).map((m: any) => ({
    id: m.user_id,
    full_name: memberNameMap.get(m.user_id) || 'Equipe',
    role: m.role,
  }));

  const skill = getBusinessSkill(org.segment, org.slug);
  const allCustomers = customers || [];
  const expiringPackages = allCustomers
    .map((c: any) => {
      const pkg = c?.metadata?.active_package;
      if (!pkg || !pkg.total_sessions) return null;
      const total = Math.max(1, Number(pkg.total_sessions) || 1);
      const used = Math.min(total, Math.max(0, Number(pkg.used_sessions) || 0));
      const remaining = Math.max(0, total - used);
      if (remaining > 1) return null;
      return {
        customerId: c.id,
        customerName: c.name,
        phone: c.phone || '',
        packageName: pkg.name || 'Pacote',
        used,
        total,
        remaining,
      };
    })
    .filter(Boolean) as Array<{
    customerId: string;
    customerName: string;
    phone: string;
    packageName: string;
    used: number;
    total: number;
    remaining: number;
  }>;
  const isEdu = org.segment === 'educacao';
  const isHealth = org.segment === 'saude_estetica';
  const isAgendaFirstVertical =
    isEdu || isHealth || org.segment === 'beleza_bem_estar';
  const unitLabel = isEdu ? 'aulas' : 'sessões';
  const sessionNoun = isEdu ? 'Aula' : isHealth ? 'Sessão' : 'Atendimento';
  const todayBr = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });

  const allQuotes = quotes || [];
  const allWOsRaw = (workOrders || []).filter((wo: any) =>
    role === 'technician' ? !wo.technician_id || wo.technician_id === ctx.user.id : true
  );
  const openWOs = allWOsRaw.filter((wo: any) => wo.status !== 'concluida');
  const doneWOs = allWOsRaw.filter((wo: any) => wo.status === 'concluida');

  // Segmentação Comercial (com valores reais em R$)
  const pendingLeads = allQuotes.filter((q: any) => q.status === 'Pendente' && !(Number(q.total) > 0));
  const negotiatingQuotes = allQuotes.filter((q: any) => q.status === 'Pendente' && Number(q.total) > 0);
  const approvedQuotes = allQuotes.filter((q: any) => q.status === 'Aprovado');

  const negotiatingTotal = negotiatingQuotes.reduce((s: number, q: any) => s + (Number(q.total) || 0), 0);
  const approvedTotal = approvedQuotes.reduce((s: number, q: any) => s + (Number(q.total) || 0), 0);
  const conversionRate =
    allQuotes.length > 0 ? Math.round((approvedQuotes.length / allQuotes.length) * 100) : 0;

  // Segmentação Operacional
  const unscheduledWOs = openWOs.filter((wo: any) => !wo.scheduled_for);
  const scheduledWOs = openWOs.filter((wo: any) => !!wo.scheduled_for);
  const unassignedWOs = scheduledWOs.filter((wo: any) => !wo.technician_id);
  const openWOsValue = openWOs.reduce(
    (s: number, wo: any) => s + (Number(wo.total_service) || 0) + (Number(wo.total_additionals) || 0),
    0
  );

  // Fila comercial aberta (Pendentes: sem preço primeiro, depois em negociação/follow-up)
  const openCommercialQuotes = [...pendingLeads, ...negotiatingQuotes];

  // Fila prioritária operacional: Aprovados sem data primeiro, depois agendados
  const priorityOperation = [
    ...unscheduledWOs.slice(0, 4),
    ...scheduledWOs.slice(0, Math.max(0, 6 - Math.min(unscheduledWOs.length, 4))),
  ];

  const totalUrgent = pendingLeads.length + unscheduledWOs.length + unassignedWOs.length;
  const todayWOs = openWOs.filter((wo: any) => {
    const slot = fromScheduledIso(wo.scheduled_for);
    return slot?.date === todayBr;
  });
  const upcomingWOs = openWOs.filter((wo: any) => {
    const slot = fromScheduledIso(wo.scheduled_for);
    return Boolean(slot && slot.date >= todayBr);
  });
  const firstName = (profile.full_name || 'Equipe').split(' ')[0];

  if (isClient) {
    return (
      <AppShell userName={profile.full_name} role={role}>
        <div className="max-w-3xl space-y-5">
          <div>
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Olá, {firstName}</h1>
            <p className="text-xs text-slate-500 mt-0.5">Bem-vindo à Central Operacional.</p>
          </div>
          <EmptyState
            icon={<CheckCircle2 className="w-5 h-5" />}
            title="Área do Cliente"
            description="Para acompanhar um atendimento, agendar um horário ou ver seu relatório, utilize o link enviado no seu WhatsApp."
          />
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell userName={profile.full_name} role={role}>
      <div className="space-y-5">
        {/* Cabeçalho + Seus Atalhos (padrão Nav Dasa — acesso em 1 clique aos módulos reais do tenant) */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
                Hoje · Olá, {firstName}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {isManager
                  ? isAgendaFirstVertical
                    ? `Sua agenda de hoje, confirmações de presença, pacotes e novos contatos.`
                    : 'Acompanhe valores em aberto, aprovações e o que exige sua ação imediata.'
                  : 'Seus atendimentos ativos e ferramentas técnicas de campo.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isManager ? (
                isAgendaFirstVertical ? (
                  <DashboardBookButton
                    segment={org.segment}
                    label={
                      upcomingWOs.length === 0 && unscheduledWOs.length === 0
                        ? isEdu
                          ? 'Agendar Primeira Aula'
                          : 'Agendar Primeira Sessão'
                        : isEdu
                        ? 'Agendar Aula'
                        : 'Agendar Sessão'
                    }
                  />
                ) : (
                  <Link
                    href="/orcamentos"
                    className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <FileText className="w-3.5 h-3.5" /> Novo Orçamento
                  </Link>
                )
              ) : (
                <Link
                  href="/ordens-servico"
                  className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  <Wrench className="w-3.5 h-3.5" /> Minhas OS
                </Link>
              )}
            </div>
          </div>

          {/* Barra "Seus atalhos" (estilo Nav Dasa, preservando 100% dos módulos reais de cada segmento) */}
          {isManager && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(isAgendaFirstVertical
                ? [
                    { href: '/agenda', label: isEdu ? 'Agenda de Aulas' : 'Agenda', icon: Calendar },
                    { href: '/trilhas', label: 'Trilhas (Aula & Casa)', icon: Sparkles },
                    { href: '/clientes', label: skill.labels.customers, icon: BookOpen },
                    { href: '/financeiro', label: 'Financeiro', icon: DollarSign },
                    { href: '/configuracoes', label: 'Configurações', icon: CheckCircle2 },
                  ]
                : [
                    { href: '/orcamentos', label: 'Orçamentos', icon: FileText },
                    { href: '/agenda', label: 'Agenda & OS', icon: Calendar },
                    { href: '/clientes', label: 'Portfólio', icon: BookOpen },
                    { href: '/financeiro', label: 'Financeiro', icon: DollarSign },
                    { href: '/contratos', label: 'Contratos & PMOC', icon: CheckCircle2 },
                    { href: '/manuais', label: 'Manuais', icon: BookOpen },
                    { href: '/assistente', label: 'IA Técnica', icon: Bot },
                  ]
              ).map((s) => {
                const Icon = s.icon;
                return (
                  <Link
                    key={s.href}
                    href={s.href}
                    className="min-w-[104px] bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition shrink-0 shadow-2xs"
                  >
                    <Icon className="w-4 h-4 text-slate-700" />
                    <span className="text-[11px] font-semibold text-slate-800 leading-tight whitespace-nowrap">
                      {s.label}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* FILA DE RETORNOS / PEDIDOS DE VAGA / 1ª CONSULTA */}
        {isManager && (
          <FollowupQueueCard
            segment={org.segment}
            initialItems={
              allQuotes
                .map((q: any) => {
                  const f = extractFollowup(q.notes);
                  if (!f || f.status !== 'aguardando_retorno') return null;
                  return {
                    id: q.id,
                    quote_number: q.quote_number,
                    customer_id: q.customer_id,
                    customer_name: q.customer_name,
                    customer_phone: q.customer_phone || '',
                    service_type: q.service_type,
                    quote_status: q.status,
                    total: q.total,
                    created_at: q.created_at,
                    followup: f,
                  } as FollowupQueueItem;
                })
                .filter(Boolean) as FollowupQueueItem[]
            }
            team={teamMembers}
            currentUserId={ctx.user.id}
            currentUserName={profile.full_name || 'Equipe'}
          />
        )}

        {/* ONBOARDING GUIADO (primeiros passos para empresas novas) */}
        {isManager && (
          <DashboardOnboardingCard
            tenantId={tenantId}
            tenantSlug={org.slug}
            tenantName={org.company_name || 'Sua Empresa'}
            hasLogoOrWhatsapp={Boolean(org.logo_url || org.whatsapp)}
            hasCustomers={allCustomers.length > 0}
            customerLabel={skill.labels.customers}
          />
        )}

        {/* ALERTAS DE PACOTES A VENCER (Educação, Clínicas, Bem-Estar) */}
        {isManager && expiringPackages.length > 0 && (
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-indigo-950">
                    {expiringPackages.length}{' '}
                    {expiringPackages.length === 1 ? 'pacote acabando' : 'pacotes acabando'} — Hora de renovar
                  </h2>
                  <p className="text-[11px] text-indigo-800/80">
                    Envie a mensagem de renovação pelo WhatsApp em 1 clique.
                  </p>
                </div>
              </div>
              <Link
                href="/clientes"
                className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 inline-flex items-center gap-1"
              >
                Ver portfólio <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {expiringPackages.slice(0, 6).map((item) => {
                const renewUrl = item.phone
                  ? waLinkToCustomer(
                      item.phone,
                      `Olá! Passando para avisar que o *${item.packageName}* de ${item.customerName} está ${
                        item.remaining === 0 ? 'concluído' : `na última ${isEdu ? 'aula' : 'sessão'}`
                      } (${item.used}/${item.total} ${unitLabel}). Podemos renovar o pacote para o próximo ciclo?`
                    )
                  : null;
                return (
                  <div
                    key={item.customerId}
                    className="bg-white rounded-xl border border-indigo-200/80 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{item.customerName}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.packageName}</p>
                      <span
                        className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.remaining === 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.used}/{item.total} {unitLabel} ·{' '}
                        {item.remaining === 0 ? 'Encerrado' : 'Última unidade'}
                      </span>
                    </div>
                    {renewUrl ? (
                      <a
                        href={renewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Renovar
                      </a>
                    ) : (
                      <Link
                        href="/clientes"
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-slate-700 text-[11px] font-medium inline-flex items-center shrink-0"
                      >
                        Abrir
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* FAIXA DE ATENÇÃO IMEDIATA (apenas para Serviços/Comercial) */}
        {isManager && !isAgendaFirstVertical && totalUrgent > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-950">
              <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-sm text-amber-950">
                  {totalUrgent} {totalUrgent === 1 ? 'pendência precisa' : 'pendências precisam'} da sua atenção agora
                </p>
                <p className="text-amber-900/90 mt-0.5">
                  {[
                    pendingLeads.length > 0 && `${pendingLeads.length} lead(s) aguardando preço`,
                    unscheduledWOs.length > 0 && `${unscheduledWOs.length} aprovado(s) sem data`,
                    unassignedWOs.length > 0 && `${unassignedWOs.length} agendado(s) sem técnico`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {pendingLeads.length > 0 ? (
                <Link
                  href={`/orcamentos?refinar=${encodeURIComponent(pendingLeads[0].quote_number)}`}
                  className="h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  Precificar agora <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : unscheduledWOs.length > 0 ? (
                <Link
                  href={`/agenda?os=${encodeURIComponent(unscheduledWOs[0].order_number)}`}
                  className="h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  Agendar agora <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  href="/agenda"
                  className="h-8 px-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                >
                  Definir técnico <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* 4 KPIs EXECUTIVOS — ADAPTADOS AO SEGMENTO */}
        {isManager ? (
          isAgendaFirstVertical ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <Link
                href="/agenda"
                className="bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-4 transition block border-l-4 border-l-sky-600"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">
                    {isEdu ? 'Aulas hoje' : 'Consultas hoje'}
                  </span>
                  <Calendar className="w-4 h-4 text-sky-600" />
                </div>
                <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
                  {todayWOs.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {todayWOs.length === 0 ? 'Agenda livre hoje' : 'Agendamentos para hoje'}
                </p>
              </Link>

              <Link
                href="/agenda"
                className="bg-white border border-slate-200 hover:border-emerald-300 rounded-xl p-4 transition block border-l-4 border-l-emerald-500"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Próximos horários</span>
                  <Clock className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-2">
                  {upcomingWOs.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {unscheduledWOs.length > 0
                    ? `${unscheduledWOs.length} aguardando horário`
                    : 'Todos com horário definido'}
                </p>
              </Link>

              <Link
                href="/clientes"
                className={`rounded-xl p-4 border transition block border-l-4 ${
                  expiringPackages.length > 0
                    ? 'bg-indigo-50/70 border-indigo-300 border-l-indigo-600 hover:border-indigo-400'
                    : 'bg-white border-slate-200 border-l-slate-300 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Pacotes a renovar</span>
                  <Package className={`w-4 h-4 ${expiringPackages.length > 0 ? 'text-indigo-600' : 'text-slate-400'}`} />
                </div>
                <p className="text-2xl font-bold text-indigo-700 tabular-nums mt-2">
                  {expiringPackages.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {expiringPackages.length > 0 ? 'Última unidade ou encerrado' : 'Todos os pacotes em dia'}
                </p>
              </Link>

              <Link
                href="/orcamentos"
                className={`rounded-xl p-4 border transition block ${
                  openCommercialQuotes.length > 0
                    ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600">Novos pedidos / contatos</span>
                  <MessageSquare className={`w-4 h-4 ${openCommercialQuotes.length > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
                </div>
                <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
                  {openCommercialQuotes.length}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {openCommercialQuotes.length > 0 ? 'Aguardando resposta' : 'Nenhum pedido pendente'}
                </p>
              </Link>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* KPI 1: Aguardando Preço (URGENTE) */}
            <Link
              href="/orcamentos"
              className={`rounded-xl p-4 border transition block ${
                pendingLeads.length > 0
                  ? 'bg-amber-50/70 border-amber-300 hover:border-amber-400'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Aguardando preço</span>
                <Clock className={`w-4 h-4 ${pendingLeads.length > 0 ? 'text-amber-600' : 'text-slate-400'}`} />
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <span className={`text-2xl font-bold tabular-nums ${pendingLeads.length > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
                  {pendingLeads.length}
                </span>
                <span className={`text-[11px] font-semibold ${pendingLeads.length > 0 ? 'text-amber-700' : 'text-slate-400'}`}>
                  {pendingLeads.length > 0 ? 'Responder já →' : 'Em dia'}
                </span>
              </div>
            </Link>

            {/* KPI 2: Em Negociação (DINHEIRO NA MESA) */}
            <Link
              href="/orcamentos"
              className="bg-white border border-slate-200 hover:border-sky-300 rounded-xl p-4 transition block border-l-4 border-l-sky-500"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Em negociação</span>
                <TrendingUp className="w-4 h-4 text-sky-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
                {brl(negotiatingTotal)}
              </p>
              <p className="text-[11px] text-sky-700 font-medium mt-0.5">
                {negotiatingQuotes.length} {negotiatingQuotes.length === 1 ? 'proposta ativa' : 'propostas ativas'}
              </p>
            </Link>

            {/* KPI 3: Aprovados (DINHEIRO FECHADO) */}
            <Link
              href="/portfolio"
              className="bg-white border border-slate-200 hover:border-emerald-300 rounded-xl p-4 transition block border-l-4 border-l-emerald-500"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Aprovados</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-2">
                {brl(approvedTotal)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {approvedQuotes.length} fechados · Conversão <strong className="text-slate-700">{conversionRate}%</strong>
              </p>
            </Link>

            {/* KPI 4: Operação em Aberto */}
            <Link
              href="/agenda"
              className={`rounded-xl p-4 border transition block ${
                unscheduledWOs.length > 0
                  ? 'bg-white border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
                  : 'bg-white border-slate-200 border-l-4 border-l-slate-900 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600">Serviços em aberto</span>
                <Calendar className={`w-4 h-4 ${unscheduledWOs.length > 0 ? 'text-amber-600' : 'text-slate-500'}`} />
              </div>
              <p className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
                {brl(openWOsValue)}
              </p>
              <p className="text-[11px] mt-0.5">
                {unscheduledWOs.length > 0 ? (
                  <span className="text-amber-700 font-semibold">{unscheduledWOs.length} sem data</span>
                ) : (
                  <span className="text-emerald-700 font-medium">Todos agendados</span>
                )}
                <span className="text-slate-400"> · {scheduledWOs.length} na escala</span>
              </p>
            </Link>
          </div>
          )
        ) : (
          /* KPIs do Técnico (sem preços) */
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Link href="/agenda" className="bg-white border border-slate-200 border-l-4 border-l-sky-500 rounded-xl p-4">
              <span className="text-xs font-medium text-slate-500 block">Agendados</span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">{scheduledWOs.length}</span>
            </Link>
            <Link href="/ordens-servico" className="bg-white border border-slate-200 border-l-4 border-l-amber-500 rounded-xl p-4">
              <span className="text-xs font-medium text-slate-500 block">OS em aberto</span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">{openWOs.length}</span>
            </Link>
            <Link href="/ordens-servico" className="bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-xl p-4">
              <span className="text-xs font-medium text-slate-500 block">Concluídas</span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">{doneWOs.length}</span>
            </Link>
          </div>
        )}

        {/* CONTEÚDO PRINCIPAL — AGENDA EM DESTAQUE PARA EDUCAÇÃO/CLÍNICAS OU COMERCIAL PARA SERVIÇOS */}
        {isManager && isAgendaFirstVertical ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* COLUNA PRINCIPAL (7 cols): AGENDA DE HOJE & PRÓXIMOS HORÁRIOS */}
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                    {isEdu ? 'Agenda de Aulas · Hoje & Próximas' : 'Agenda de Sessões · Hoje & Próximas'}
                  </h2>
                </div>
                <Link
                  href="/agenda"
                  className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1"
                >
                  Ver horários livres <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {upcomingWOs.length === 0 && unscheduledWOs.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <Calendar className="w-6 h-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Nenhum horário marcado ainda
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isEdu
                      ? 'Cadastre um aluno e escolha o primeiro horário livre na agenda.'
                      : 'Cadastre um paciente e escolha o primeiro horário livre na agenda.'}
                  </p>
                  <div className="pt-1 flex justify-center">
                    <DashboardBookButton
                      segment={org.segment}
                      label={isEdu ? 'Agendar Primeira Aula' : 'Agendar Primeira Sessão'}
                    />
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {[...upcomingWOs, ...unscheduledWOs].slice(0, 8).map((wo: any) => {
                    const slot = fromScheduledIso(wo.scheduled_for);
                    const isToday = slot?.date === todayBr;
                    const matchedCustomer = allCustomers.find(
                      (c: any) => String(c.name || '').trim().toLowerCase() === String(wo.customer_name || '').trim().toLowerCase()
                    );
                    const custPkg = matchedCustomer?.metadata?.active_package;
                    const pkgTotal = typeof custPkg?.total_sessions === 'number' ? custPkg.total_sessions : null;
                    const pkgRemaining =
                      pkgTotal !== null ? Math.max(0, pkgTotal - (Number(custPkg?.used_sessions) || 0)) : null;
                    const confirmUrl =
                      wo.scheduled_for && wo.customer_phone
                        ? waLinkToCustomer(
                            wo.customer_phone,
                            msgConfirmation({
                              customerName: wo.customer_name,
                              scheduledFor: wo.scheduled_for,
                              technicianName: wo.technician_name || org.company_name || skill.labels.professional,
                              address: wo.customer_address || wo.customer_city || undefined,
                              workOrderToken: wo.share_token || wo.id,
                              baseUrl: publicOriginForTenant(org),
                            })
                          )
                        : null;
                    return (
                      <div key={wo.id} className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {wo.customer_name}
                            </span>
                            {isToday ? (
                              <StatusBadge label="Hoje" tone="info" />
                            ) : !wo.scheduled_for ? (
                              <StatusBadge label="Sem data" tone="warning" />
                            ) : null}
                            {wo.status === 'a_caminho' && <StatusBadge label="Confirmado" tone="info" />}
                            {wo.status === 'em_execucao' && (
                              <StatusBadge label={isEdu ? 'Em Aula' : 'Em Sessão'} tone="success" />
                            )}
                            {pkgRemaining !== null && pkgTotal !== null && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                Restam {pkgRemaining}/{pkgTotal} {unitLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {wo.scheduled_for ? scheduleLabel(wo.scheduled_for) : `${sessionNoun} aguardando agendamento`}
                            {wo.technician_name ? ` · ${wo.technician_name}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {confirmUrl && (
                            <a
                              href={confirmUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="h-8 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <MessageSquare className="w-3 h-3" /> Confirmar
                            </a>
                          )}
                          <Link
                            href="/agenda"
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium inline-flex items-center"
                          >
                            Agenda
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* COLUNA LATERAL (5 cols): TRILHAS & ALUNOS/PACIENTES (SEM VAZAR ORÇAMENTOS DE AR-CONDICIONADO) */}
            <div className="lg:col-span-5 space-y-4">
              <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Trilhas (Aula &amp; Casa)
                    </h2>
                  </div>
                  <Link href="/trilhas" className="text-xs font-semibold text-emerald-800 hover:underline">
                    Abrir tudo →
                  </Link>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isEdu
                    ? 'Inicie exercícios interativos (1º ao 5º Ano) durante a aula com o aluno ou envie dever de casa pelo WhatsApp.'
                    : 'Aplique atividades estruturadas na sessão ou envie acompanhamento familiar com Revisão D+1.'}
                </p>
                <div className="space-y-1.5">
                  {allCustomers.slice(0, 4).map((c: any) => (
                    <div
                      key={c.id}
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                    >
                      <strong className="text-slate-900 truncate">{c.name}</strong>
                      <Link
                        href={`/trilhas?aluno=${c.id}`}
                        className="h-7 px-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        Iniciar Aula →
                      </Link>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    href="/trilhas"
                    className="flex-1 min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    Abrir Painel de Trilhas
                  </Link>
                  <Link
                    href="/clientes"
                    className="min-h-[36px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center"
                  >
                    {skill.labels.customers}
                  </Link>
                </div>
              </section>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* COLUNA 1: COMERCIAL PRIORITÁRIO COM STATUS E FILTROS */}
          {isManager && (
            <div className="lg:col-span-7">
              <DashboardCommercialCard quotes={openCommercialQuotes} />
            </div>
          )}

          {/* COLUNA 2: OPERAÇÃO & ESCALA */}
          <section
            className={`bg-white border border-slate-200 rounded-xl overflow-hidden ${
              !isManager ? 'lg:col-span-12' : 'lg:col-span-5'
            }`}
          >
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-800">
                  Operação · Escala & Campo
                </h2>
                {isManager && unscheduledWOs.length > 0 && (
                  <StatusBadge label={`${unscheduledWOs.length} sem data`} tone="warning" />
                )}
              </div>
              <Link
                href="/agenda"
                className="text-xs font-medium text-sky-700 hover:underline inline-flex items-center gap-1"
              >
                Abrir agenda <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {priorityOperation.length === 0 ? (
              <p className="p-8 text-xs text-slate-500 text-center">
                Nenhum atendimento aberto na operação.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {priorityOperation.map((wo: any) => {
                  const sched = wo.scheduled_for ? scheduleLabel(wo.scheduled_for) : null;
                  const missingDate = !sched;
                  const missingTech = !!sched && !wo.technician_id;
                  const woValue = (Number(wo.total_service) || 0) + (Number(wo.total_additionals) || 0);

                  return (
                    <div
                      key={wo.id}
                      className={`px-4 py-3 flex items-center justify-between gap-3 transition ${
                        missingDate
                          ? 'border-l-4 border-l-amber-500 bg-amber-50/35 hover:bg-amber-50/60'
                          : missingTech
                          ? 'border-l-4 border-l-sky-500 hover:bg-slate-50/70'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {wo.customer_name}
                          </p>
                          {wo.status === 'em_deslocamento' && (
                            <StatusBadge label="A Caminho" tone="info" />
                          )}
                          {wo.status === 'em_andamento' && (
                            <StatusBadge label="Em Execução" tone="warning" />
                          )}
                          {isManager && woValue > 0 && (
                            <span className="text-xs font-bold text-emerald-700 tabular-nums shrink-0">
                              {brl(woValue)}
                            </span>
                          )}
                          {missingTech && isManager && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-100 text-sky-800">
                              <UserX className="w-3 h-3" /> Sem técnico
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{wo.customer_city || 'Local a definir'}</span>
                          <span>·</span>
                          <span
                            className={
                              sched
                                ? 'text-slate-700 font-medium capitalize'
                                : 'text-amber-700 font-semibold'
                            }
                          >
                            {sched || 'Sem data definida'}
                          </span>
                          {wo.technician_name && <span>· {wo.technician_name}</span>}
                        </p>
                      </div>

                      <Link
                        href={
                          missingDate && isManager
                            ? `/agenda?os=${encodeURIComponent(wo.order_number)}`
                            : `/ordens-servico?os=${encodeURIComponent(wo.order_number)}`
                        }
                        className={`h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition shrink-0 ${
                          missingDate && isManager
                            ? 'bg-amber-600 hover:bg-amber-700 text-white'
                            : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {missingDate && isManager ? 'Agendar' : 'Abrir OS'}
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
        )}

        {/* Atalhos discretos */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 text-xs">
          <span className="text-slate-500 font-medium mr-1">Acesso rápido:</span>
          {isAgendaFirstVertical ? (
            <>
              <Link
                href="/agenda"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Agenda Completa
              </Link>
              <Link
                href="/clientes"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
              >
                <BookOpen className="w-3.5 h-3.5 text-slate-400" /> {skill.labels.portfolioTitle}
              </Link>
              {isManager && (
                <Link
                  href="/financeiro"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
                >
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Financeiro & Repasses
                </Link>
              )}
            </>
          ) : (
            <>
              {isManager && (
                <Link
                  href="/precos"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 font-medium transition"
                >
                  <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Tabela de Preços
                </Link>
              )}
              {(role === 'owner' || role === 'admin' || role === 'technician') && (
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
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
