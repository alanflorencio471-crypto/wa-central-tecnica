'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  Snowflake,
  Home,
  Briefcase,
  CalendarClock,
  BookOpen,
  Settings,
  LogOut,
  KeyRound,
  Menu,
  X,
  FileText,
  ClipboardList,
  Camera,
  Bot,
  Calendar,
  Users,
  Wallet,
  FileCheck2,
  Sparkles,
} from 'lucide-react';
import { ActiveEquipmentBanner } from './ActiveEquipmentBanner';
import { UserRole } from '@/modules/iam/types';
import { useTenant } from '@/components/tenant/TenantProvider';
import { InstallAppButton } from '@/components/pwa/InstallAppButton';
import { PageHelpButton } from '@/components/layout/PageHelpButton';
import { getSegmentConfig } from '@/lib/segments';
import { isModuleEnabled, type TenantModuleKey } from '@/lib/modules';
import { getBusinessSkill } from '@/lib/business-skills';

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  role: UserRole;
}

interface SubTab {
  href: string;
  label: string;
  roles: UserRole[];
  moduleKey?: TenantModuleKey;
}

interface AreaGroup {
  id: string;
  label: string;
  href: string;
  icon: any;
  roles: UserRole[];
  moduleKey?: TenantModuleKey;
  tabs: SubTab[];
}

const AREAS: AreaGroup[] = [
  {
    id: 'hoje',
    label: 'Hoje',
    href: '/dashboard',
    icon: Home,
    roles: ['admin', 'commercial', 'technician', 'client'],
    tabs: [],
  },
  {
    id: 'clientes',
    label: 'Clientes',
    href: '/clientes',
    icon: Users,
    roles: ['admin', 'commercial'],
    moduleKey: 'clientes',
    tabs: [],
  },
  {
    id: 'comercial',
    label: 'Comercial',
    href: '/orcamentos',
    icon: Briefcase,
    roles: ['admin', 'commercial'],
    tabs: [
      { href: '/orcamentos', label: 'Orçamentos', roles: ['admin', 'commercial'], moduleKey: 'comercial' },
      { href: '/precos', label: 'Tabela de Preços', roles: ['admin', 'commercial'], moduleKey: 'comercial' },
      { href: '/marketing', label: 'Marketing & Campanhas', roles: ['admin', 'commercial'], moduleKey: 'marketing' },
    ],
  },
  {
    id: 'agenda',
    label: 'Agenda',
    href: '/agenda',
    icon: CalendarClock,
    roles: ['admin', 'commercial', 'technician'],
    moduleKey: 'agenda',
    tabs: [],
  },
  {
    id: 'trilhas',
    label: 'Trilhas',
    href: '/trilhas',
    icon: Sparkles,
    roles: ['admin', 'commercial', 'technician'],
    moduleKey: 'trilhas_aprendizagem',
    tabs: [],
  },
  {
    id: 'atendimentos',
    label: 'Atendimentos',
    href: '/ordens-servico',
    icon: ClipboardList,
    roles: ['admin', 'technician'],
    moduleKey: 'ordens_servico',
    tabs: [],
  },
  {
    id: 'financeiro',
    label: 'Financeiro',
    href: '/financeiro',
    icon: Wallet,
    roles: ['admin'],
    moduleKey: 'financeiro',
    tabs: [],
  },
  {
    id: 'contratos',
    label: 'Contratos',
    href: '/contratos',
    icon: FileCheck2,
    roles: ['admin', 'commercial', 'technician'],
    moduleKey: 'contratos',
    tabs: [
      { href: '/contratos', label: 'Contratos Corporativos', roles: ['admin', 'commercial', 'technician'], moduleKey: 'contratos' },
      { href: '/pmoc', label: 'Contratos PMOC', roles: ['admin'], moduleKey: 'contratos' },
    ],
  },
  {
    id: 'base-tecnica',
    label: 'Base Técnica',
    href: '/assistente',
    icon: BookOpen,
    roles: ['admin', 'commercial', 'technician'],
    moduleKey: 'base_tecnica',
    tabs: [
      { href: '/assistente', label: 'IA Técnica', roles: ['admin', 'technician'] },
      { href: '/scanner', label: 'Ler Etiqueta', roles: ['admin', 'technician'] },
      { href: '/equipamentos', label: 'Equipamentos', roles: ['admin', 'commercial', 'technician'] },
      { href: '/manuais', label: 'Manuais', roles: ['admin', 'commercial', 'technician'] },
      { href: '/erros', label: 'Códigos de Erro', roles: ['admin', 'commercial', 'technician'] },
    ],
  },
  {
    id: 'configuracoes',
    label: 'Configurações',
    href: '/configuracoes',
    icon: Settings,
    roles: ['admin', 'technician'],
    tabs: [
      { href: '/configuracoes', label: 'Minha Empresa', roles: ['admin'] },
      { href: '/admin', label: 'Equipe', roles: ['admin'] },
      { href: '/estoque', label: 'Estoque', roles: ['admin', 'technician'], moduleKey: 'estoque' },
    ],
  },
];

const TECH_BANNER_ROUTES = [
  '/assistente',
  '/scanner',
  '/busca',
  '/equipamentos',
  '/manuais',
  '/erros',
  '/procedimentos',
  '/favoritos',
];

export function AppShell({ children, userName, role }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    tenant,
    memberships,
    isPlatformAdmin,
    switchTenant,
    userRole: ctxRole,
    userName: ctxUserName,
  } = useTenant();

  // Fonte de verdade do servidor (TenantProvider) evita que páginas client-side percam abas do menu
  const effectiveRole: UserRole = ctxRole || role;
  const effectiveUserName = userName || ctxUserName || 'Usuário';

  // Normaliza owner/manager para o conjunto de menus de admin
  const menuRole: UserRole =
    effectiveRole === 'owner' || effectiveRole === 'manager' ? 'admin' : effectiveRole;

  const segmentCfg = getSegmentConfig(tenant?.segment);
  const businessSkill = getBusinessSkill(tenant?.segment, tenant?.slug);
  const enabledModules = tenant?.enabled_modules;

  const visibleAreas = AREAS.filter((area) => {
    if (!area.roles.includes(menuRole)) return false;
    if (area.moduleKey && !isModuleEnabled(enabledModules, area.moduleKey)) return false;
    if (area.id === 'base-tecnica' && !segmentCfg.showHvacKnowledgeBase) return false;
    if (area.id === 'trilhas' && tenant?.segment !== 'educacao' && tenant?.segment !== 'saude_estetica') return false;
    return true;
  })
    .map((area) => {
      const allowedTabs = area.tabs.filter((t) => {
        if (!t.roles.includes(menuRole)) return false;
        if (t.moduleKey && !isModuleEnabled(enabledModules, t.moduleKey)) return false;
        if (t.href === '/pmoc' && !segmentCfg.showPmoc) return false;
        return true;
      });
      const defaultHref =
        area.id === 'base-tecnica' && menuRole === 'commercial'
          ? '/equipamentos'
          : allowedTabs[0]?.href || area.href;

      let dynamicLabel = area.label;
      if (area.id === 'clientes') dynamicLabel = businessSkill.labels.customers;
      else if (area.id === 'agenda') dynamicLabel = businessSkill.labels.agendaTitle;
      else if (area.id === 'atendimentos') dynamicLabel = businessSkill.labels.orders;

      return { ...area, label: dynamicLabel, href: defaultHref, tabs: allowedTabs };
    })
    .filter((area) => area.tabs.length > 0 || ['hoje', 'clientes', 'agenda', 'trilhas', 'atendimentos', 'financeiro'].includes(area.id));

  const activeArea = visibleAreas.find((area) => {
    if (pathname === area.href || pathname.startsWith(`${area.href}/`)) return true;
    return area.tabs.some((t) => pathname === t.href || pathname.startsWith(`${t.href}/`));
  });

  const activeSubTabs = activeArea && activeArea.tabs.length > 1 ? activeArea.tabs : [];

  const mobileBottomItems =
    effectiveRole === 'technician'
      ? [
          { href: '/agenda', label: 'Agenda', icon: Calendar },
          { href: '/ordens-servico', label: 'Minhas OS', icon: ClipboardList },
          { href: '/scanner', label: 'Scanner', icon: Camera },
          { href: '/assistente', label: 'IA', icon: Bot },
        ]
      : effectiveRole === 'commercial'
      ? [
          { href: '/dashboard', label: 'Hoje', icon: Home },
          { href: '/orcamentos', label: 'Orçamentos', icon: FileText },
          { href: '/agenda', label: 'Agenda', icon: Calendar },
          { href: '/equipamentos', label: 'Técnico', icon: BookOpen },
        ]
      : effectiveRole === 'client'
      ? [
          { href: '/dashboard', label: 'Início', icon: Home },
          { href: '/apresentacao', label: 'Sobre', icon: BookOpen },
        ]
      : [
          { href: '/dashboard', label: 'Hoje', icon: Home },
          { href: '/orcamentos', label: 'Comercial', icon: Briefcase },
          { href: '/agenda', label: 'Agenda', icon: Calendar },
          tenant.segment === 'educacao' || tenant.segment === 'saude_estetica'
            ? {
                href: '/clientes',
                label: tenant.segment === 'educacao' ? 'Alunos' : 'Pacientes',
                icon: Users,
              }
            : { href: '/ordens-servico', label: 'OS', icon: ClipboardList },
        ];

  const roleLabel =
    effectiveRole === 'owner'
      ? 'Proprietário'
      : effectiveRole === 'admin'
      ? 'Administrador'
      : effectiveRole === 'manager'
      ? 'Gestor'
      : effectiveRole === 'commercial'
      ? 'Orçamentista'
      : effectiveRole === 'client'
      ? 'Cliente'
      : 'Técnico';

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const isEdu = tenant?.segment === 'educacao';

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row text-slate-900 ${
        isEdu ? 'theme-espaco-casa bg-[#FAF8F5]' : 'bg-[#F8FAFC]'
      }`}
    >
      {/* SIDEBAR DESKTOP MINIMALISTA (5 ÁREAS) */}
      <aside
        className={`hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 border-r z-30 ${
          isEdu
            ? 'bg-white border-[#E8E2D9]'
            : 'bg-white border-slate-200/90'
        }`}
      >
        <div className="px-4 py-3.5 border-b border-slate-100 space-y-2.5">
          {tenant.logo_url ? (
            <div className="space-y-1.5">
              <div className="w-full h-24 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center px-3 py-2 overflow-hidden">
                <img
                  src={tenant.logo_url}
                  alt={tenant.company_name}
                  className="max-h-20 w-auto max-w-full object-contain"
                />
              </div>
              <div className="px-0.5">
                <span className="font-bold text-xs tracking-tight text-slate-900 block truncate">
                  {tenant.company_name || 'Central Operacional'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs overflow-hidden"
                style={{ backgroundColor: tenant.logo_url ? '#ffffff' : (tenant.primary_color || '#0B2545') }}
              >
                {tenant.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={tenant.logo_url} alt={tenant.company_name || 'Logo'} className="w-full h-full object-contain p-1" />
                ) : (
                  <Snowflake className="w-5 h-5 text-sky-400" />
                )}
              </div>
              <div className="min-w-0">
                <span className="font-bold text-xs tracking-tight text-slate-900 block truncate">
                  {tenant.company_name || 'Central Operacional'}
                </span>
                <span className="text-[10px] text-slate-400 block truncate">
                  {isEdu ? 'Gestão Pedagógica' : 'Central Operacional'}
                </span>
              </div>
            </div>
          )}
          {memberships.length > 1 && (
            <select
              aria-label="Alternar empresa"
              value={tenant.id || ''}
              onChange={(e) => switchTenant(e.target.value)}
              className="w-full text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-slate-400"
            >
              {memberships.map((m) => (
                <option key={m.tenantId} value={m.tenantId}>
                  {m.companyName || m.slug || m.tenantId}
                </option>
              ))}
            </select>
          )}
        </div>

        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
          {visibleAreas.map((area) => {
            const Icon = area.icon;
            const isActive = activeArea?.id === area.id;
            return (
              <Link
                key={area.id}
                href={area.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span className="truncate">{area.label}</span>
              </Link>
            );
          })}

          {isPlatformAdmin && (
            <div className="pt-3 mt-3 border-t border-slate-100">
              <Link
                href="/super-admin"
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] font-semibold transition ${
                  pathname.startsWith('/super-admin')
                    ? 'bg-sky-600 text-white'
                    : 'text-sky-700 bg-sky-50/70 hover:bg-sky-100/80'
                }`}
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Super-Admin SaaS</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2.5">
          <InstallAppButton variant="sidebar" />
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">{effectiveUserName}</p>
              <p className="text-[11px] text-slate-400 truncate">{roleLabel}</p>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <Link
                href="/redefinir-senha"
                title="Trocar Minha Senha"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
              >
                <KeyRound className="w-3.5 h-3.5" />
              </Link>
              <button
                onClick={handleLogout}
                title="Sair"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* HEADER MOBILE LIMPO */}
      <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#0B2545] flex items-center justify-center shrink-0">
            <Snowflake className="w-4 h-4 text-sky-400" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-xs text-slate-900 block leading-tight truncate">
              {tenant.company_name}
            </span>
            <span className="text-[10px] text-slate-400 block truncate">
              {activeArea?.label || 'Central'} • {roleLabel}
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/redefinir-senha"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Trocar Senha"
          >
            <KeyRound className="w-4 h-4" />
          </Link>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            aria-label="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* ÁREA PRINCIPAL */}
      <main className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden lg:pl-60 pb-20 lg:pb-8">
        {/* BARRA SUPERIOR CONTEXTUAL (SUB-ABAS + BOTÃO MANUAL DE AJUDA) */}
        <div className="bg-white border-b border-slate-200 lg:sticky lg:top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-2 min-h-[44px]">
            <div className="flex items-center gap-1 overflow-x-auto">
              {activeSubTabs.length > 0 ? (
                activeSubTabs.map((tab) => {
                  const isTabActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`px-3 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition ${
                        isTabActive
                          ? 'border-slate-900 text-slate-900'
                          : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })
              ) : (
                <span className="text-xs font-semibold text-slate-500 py-2">
                  {activeArea?.label || 'Central Operacional'}
                </span>
              )}
            </div>
            <div className="hidden lg:flex items-center shrink-0 py-1.5">
              <PageHelpButton />
            </div>
          </div>
        </div>

        <div className="max-w-7xl w-full mx-auto p-4 sm:p-6">
          {TECH_BANNER_ROUTES.some((p) => pathname.startsWith(p)) && <ActiveEquipmentBanner />}
          {children}
        </div>
      </main>

      {/* BARRA INFERIOR MOBILE (4 ATALHOS + GAVETA MENU COMPLETA) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5 py-1.5">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 text-[10px] font-semibold ${
                active ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${active ? 'text-sky-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`flex flex-col items-center justify-center py-1 text-[10px] font-semibold ${
            mobileMenuOpen ? 'text-slate-900' : 'text-slate-400'
          }`}
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span>Menu</span>
        </button>
      </nav>

      {/* DRAWER MOBILE COMPLETO (ACESSO A TODAS AS ÁREAS E SUB-ABAS NO CELULAR) */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col">
            <div className="px-4 h-14 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900">Navegação</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-4">
              {visibleAreas.map((area) => {
                const Icon = area.icon;
                return (
                  <div key={area.id} className="space-y-1">
                    <Link
                      href={area.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-800"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{area.label}</span>
                    </Link>
                    {area.tabs.length > 0 ? (
                      <div className="space-y-0.5 pl-2">
                        {area.tabs.map((tab) => {
                          const isTabActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
                          return (
                            <Link
                              key={tab.href}
                              href={tab.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                                isTabActive
                                  ? 'bg-slate-900 text-white'
                                  : 'text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {tab.label}
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="pl-2">
                        <Link
                          href={area.href}
                          onClick={() => setMobileMenuOpen(false)}
                          className={`block px-3 py-2 rounded-lg text-sm font-medium transition ${
                            pathname === area.href
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {area.id === 'hoje' ? 'Resumo do Dia' : area.label}
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="pt-3 border-t border-slate-100">
                <InstallAppButton variant="sidebar" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
