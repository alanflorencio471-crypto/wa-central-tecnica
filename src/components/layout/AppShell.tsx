'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  Snowflake,
  LayoutDashboard,
  Bot,
  AirVent,
  BookOpen,
  AlertTriangle,
  Wrench,
  Camera,
  Star,
  Shield,
  LogOut,
  FileText,
  ClipboardList,
  Building2,
  ShieldCheck,
  Package,
  Video,
  Calendar,
  LayoutGrid,
  DollarSign,
  KeyRound,
} from 'lucide-react';
import { ActiveEquipmentBanner } from './ActiveEquipmentBanner';
import { UserRole } from '@/modules/iam/types';

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  role: UserRole;
}

export function AppShell({ children, userName, role }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: '/dashboard', label: 'Início', icon: LayoutDashboard },
    { href: '/portfolio', label: 'Portfólio de Pedidos', icon: LayoutGrid },
    { href: '/orcamentos', label: 'Gestão de Orçamentos', icon: FileText },
    { href: '/precos', label: 'Tabela de Preços', icon: DollarSign },
    { href: '/agenda', label: 'Agenda & Escala', icon: Calendar },
    { href: '/ordens-servico', label: 'Ordens de Serviço', icon: ClipboardList },
    { href: '/estoque', label: 'Estoque & Insumos', icon: Package },
    { href: '/apresentacao', label: 'Vídeo Institucional', icon: Video },
    { href: '/pmoc', label: 'Contratos PMOC', icon: ShieldCheck },
    { href: '/assistente', label: 'IA Técnica', icon: Bot },
    { href: '/scanner', label: 'Ler Etiqueta', icon: Camera },
    { href: '/equipamentos', label: 'Equipamentos', icon: AirVent },
    { href: '/manuais', label: 'Manuais', icon: BookOpen },
    { href: '/erros', label: 'Códigos Erro', icon: AlertTriangle },
    { href: '/procedimentos', label: 'Procedimentos', icon: Wrench },
    { href: '/favoritos', label: 'Favoritos', icon: Star },
    { href: '/configuracoes', label: 'Minha Empresa', icon: Building2 },
  ];

  const allowedNavItems = navItems.filter((item) => {
    if (role === 'admin') return true;
    if (role === 'commercial') {
      return ['/dashboard', '/portfolio', '/orcamentos', '/precos', '/agenda', '/apresentacao', '/equipamentos', '/manuais', '/erros'].includes(item.href);
    }
    if (role === 'technician') {
      return ['/dashboard', '/agenda', '/ordens-servico', '/estoque', '/assistente', '/scanner', '/equipamentos', '/manuais', '/erros', '/procedimentos', '/favoritos'].includes(item.href);
    }
    if (role === 'client') {
      return ['/dashboard', '/acompanhar', '/apresentacao'].includes(item.href);
    }
    return true;
  });

  const mobileBottomItems = role === 'technician'
    ? [
        { href: '/agenda', label: 'Agenda', icon: Calendar },
        { href: '/ordens-servico', label: 'Minhas OSs', icon: ClipboardList },
        { href: '/estoque', label: 'Minha Van', icon: Package },
        { href: '/scanner', label: 'Scanner QR', icon: Camera },
        { href: '/assistente', label: 'IA Técnica', icon: Bot },
      ]
    : role === 'commercial'
    ? [
        { href: '/dashboard', label: 'Início', icon: LayoutDashboard },
        { href: '/orcamentos', label: 'Orçamentos', icon: FileText },
        { href: '/agenda', label: 'Agenda', icon: Calendar },
        { href: '/apresentacao', label: 'Vídeo', icon: Video },
        { href: '/equipamentos', label: 'Aparelhos', icon: AirVent },
      ]
    : [
        { href: '/dashboard', label: 'Início', icon: LayoutDashboard },
        { href: '/orcamentos', label: 'Orçamentos', icon: FileText },
        { href: '/agenda', label: 'Agenda', icon: Calendar },
        { href: '/ordens-servico', label: 'OSs', icon: ClipboardList },
        { href: '/estoque', label: 'Estoque', icon: Package },
      ];

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#091E3A] text-white border-r border-slate-800">
        <div className="px-5 py-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center shrink-0">
            <Snowflake className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <span className="font-extrabold text-sm tracking-tight block">W.A. ERP & CENTRAL TÉCNICA</span>
            <span className="text-[11px] text-sky-300 block">Gestão Integrada & Climatização</span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {allowedNavItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {role === 'admin' && (
            <div className="pt-4 mt-4 border-t border-white/10">
              <p className="px-3.5 text-[10px] font-bold uppercase tracking-wider text-sky-400 mb-1.5">
                Administração
              </p>
              <Link
                href="/admin"
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname.startsWith('/admin')
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Painel Admin</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-white/10 bg-[#061529]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate">{userName}</p>
              <p className="text-[11px] text-sky-300 capitalize">
                {role === 'admin'
                  ? 'Administrador'
                  : role === 'commercial'
                  ? 'Orçamentista'
                  : role === 'client'
                  ? 'Cliente'
                  : 'Técnico de Campo'}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Link
                href="/redefinir-senha"
                title="Trocar Minha Senha"
                className="p-2 rounded-lg text-slate-300 hover:bg-sky-500/20 hover:text-sky-300 transition"
              >
                <KeyRound className="w-4 h-4" />
              </Link>
              <button
                onClick={handleLogout}
                title="Sair"
                className="p-2 rounded-lg text-slate-300 hover:bg-red-500/20 hover:text-red-300 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <header className="lg:hidden sticky top-0 z-40 bg-[#091E3A] text-white px-4 py-3 flex items-center justify-between shadow-md">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <Snowflake className="w-6 h-6 text-sky-400" />
          <div>
            <span className="font-bold text-sm block leading-tight">WA CENTRAL TÉCNICA</span>
            <span className="text-[10px] text-sky-300 block">{userName}</span>
          </div>
        </Link>
        <div className="flex items-center gap-2">
          {role === 'admin' && (
            <Link
              href="/admin"
              className="px-2.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              <Shield className="w-3.5 h-3.5" /> Admin
            </Link>
          )}
          <Link
            href="/redefinir-senha"
            className="p-2 rounded-lg bg-white/10 text-slate-200"
            aria-label="Trocar Senha"
            title="Trocar Senha"
          >
            <KeyRound className="w-4 h-4" />
          </Link>
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg bg-white/10 text-slate-200"
            aria-label="Sair"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 min-w-0 w-full max-w-full overflow-x-hidden lg:pl-64 pb-20 lg:pb-8">
        <div className="max-w-7xl w-full mx-auto p-4 sm:p-6">
          {['/assistente', '/scanner', '/equipamentos', '/manuais', '/erros', '/procedimentos', '/favoritos'].some((p) =>
            pathname.startsWith(p)
          ) && <ActiveEquipmentBanner />}
          {children}
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 grid grid-cols-5 py-1.5 shadow-lg">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 text-[10px] font-semibold ${
                active ? 'text-sky-600' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-5 h-5 mb-0.5 ${active ? 'text-sky-600' : 'text-slate-500'}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
