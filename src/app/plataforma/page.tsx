import Link from 'next/link';
import type { Metadata } from 'next';
import {
  CheckCircle2,
  Sparkles,
  Calendar,
  Wallet,
  FileText,
  MessageSquare,
  ShieldCheck,
  ArrowRight,
  GraduationCap,
  HeartHandshake,
  Wrench,
  Wine,
  Zap,
  Car,
  Package,
  Building2,
  BarChart3,
  Smartphone,
  Clock,
  Layers,
  HelpCircle,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'SF Solution | Plataforma de Gestão, Atendimento, PIX e NFS-e para Empresas',
  description:
    'Organize clientes, agenda, propostas digitais, pacotes, cobranças PIX/Asaas e emissão de Nota Fiscal (NFS-e) em uma plataforma adaptada ao seu segmento.',
};

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Captação & Cadastro',
    desc: 'Receba solicitações pelo seu portal digital, WhatsApp, site ou cadastro manual direto no portfólio.',
  },
  {
    step: '02',
    title: 'Proposta & Agendamento',
    desc: 'Envie orçamento digital profissional, aprove em 1 clique e organize a agenda da equipe sem conflitos.',
  },
  {
    step: '03',
    title: 'Execução & Transparência',
    desc: 'Registre fotos, laudos, evoluções ou entregas com link exclusivo de acompanhamento para o seu cliente.',
  },
  {
    step: '04',
    title: 'Recebimento & NFS-e',
    desc: 'Cobre via PIX Taxa Zero, boleto ou cartão (Asaas) e emita a Nota Fiscal de Serviço integrada.',
  },
];

const SEGMENTS = [
  {
    icon: Wrench,
    name: 'Climatização & Assistência Técnica',
    desc: 'Ordens de serviço em campo sem login, fotos antes/depois, laudo técnico com garantia e contratos PMOC.',
  },
  {
    icon: Zap,
    name: 'Elétrica, Engenharia & Manutenção',
    desc: 'Orçamentos detalhados, controle de visitas técnicas, estoque de materiais e acompanhamento em tempo real.',
  },
  {
    icon: GraduationCap,
    name: 'Educação & Aulas Particulares',
    desc: 'Dossiê pedagógico, controle de pacotes de aulas com baixa automática e relatório de evolução para os pais.',
  },
  {
    icon: HeartHandshake,
    name: 'Clínicas, Psicologia & Saúde',
    desc: 'Agenda por profissional, registro confidencial de sessões, pacotes mensais e controle de repasses.',
  },
  {
    icon: Car,
    name: 'Estética Automotiva & Serviços',
    desc: 'Check-in de veículos, pacotes recorrentes, registro fotográfico de resultado e aviso de entrega.',
  },
  {
    icon: Wine,
    name: 'Comércio & Operações de Entrega',
    desc: 'Catálogo estruturado, fila de pedidos com status de entrega, cadastro de clientes recorrentes e caixa.',
  },
];

const FEATURES = [
  {
    icon: Layers,
    title: 'Sistema moldado ao seu negócio',
    desc: 'Ative apenas os módulos que sua empresa usa. Uma clínica vê pacientes e sessões; uma técnica vê OS e laudos.',
  },
  {
    icon: Smartphone,
    title: 'Portal de Pedidos Multicanal',
    desc: 'Use seu link próprio no site, WhatsApp, assinatura de e-mail, QR Code no balcão ou redes sociais.',
  },
  {
    icon: Package,
    title: 'Pacotes & Recorrência',
    desc: 'Controle pacotes de aulas, sessões ou manutenções com baixa automática e alerta de renovação no painel.',
  },
  {
    icon: Wallet,
    title: 'PIX Taxa Zero & Asaas',
    desc: 'Receba direto na sua conta bancária sem taxas ou automatize cobranças por boleto, PIX e cartão via Asaas.',
  },
  {
    icon: FileText,
    title: 'Emissão de NFS-e Integrada',
    desc: 'Emita Notas Fiscais no Padrão Nacional (MEI e Simples/Presumido) com Certificado A1 sem sair do sistema.',
  },
  {
    icon: BarChart3,
    title: 'Financeiro, Repasses & Contador',
    desc: 'Fluxo de caixa em tempo real, cálculo automático de comissão por profissional e exportação mensal para Excel.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    price: 'R$ 149',
    period: '/mês',
    desc: 'Para autônomos, consultórios individuais e pequenas operações em estruturação.',
    highlight: false,
    items: [
      'Até 2 usuários com controle de acesso',
      'Portfólio de clientes + Dossiê e Pacotes',
      'Portal público de solicitações com sua marca',
      'Agenda, Fluxo de Caixa e PIX Direto Taxa Zero',
      'Exportação mensal em Excel para o contador',
    ],
  },
  {
    name: 'Profissional',
    price: 'R$ 299',
    period: '/mês',
    desc: 'Para empresas com equipe que buscam automação financeira e emissão fiscal.',
    highlight: true,
    items: [
      'Até 8 usuários (Admin, Comercial e Equipe)',
      'Todos os módulos operacionais habilitados',
      'Emissão de NFS-e integrada (MEI e Empresas)',
      'Integração Asaas (Boleto, PIX automático e Cartão)',
      'Relatório de repasse e comissões da equipe',
      'Suporte prioritário direto no WhatsApp',
    ],
  },
  {
    name: 'Enterprise',
    price: 'Sob consulta',
    period: '',
    desc: 'Para operações consolidadas, múltiplas unidades ou domínio próprio.',
    highlight: false,
    items: [
      'Usuários ilimitados e múltiplas operações',
      'Domínio próprio personalizado (app.suaempresa.com.br)',
      'Implantação assistida e treinamento da equipe',
      'Customizações e fluxos dedicados',
    ],
  },
];

const FAQS = [
  {
    q: 'Preciso instalar algum programa no computador?',
    a: 'Não. A SF Solution funciona 100% na nuvem (navegador do computador ou celular), com opção de instalar como aplicativo no smartphone.',
  },
  {
    q: 'Os clientes veem a marca da minha empresa?',
    a: 'Sim. Propostas, agendamentos, links de acompanhamento, laudos e portal de pedidos exibem sua logo, suas cores e seu WhatsApp.',
  },
  {
    q: 'Funciona para MEI e para empresas do Simples Nacional?',
    a: 'Sim. Você pode receber via PIX Direto sem taxa, usar Asaas e emitir NFS-e compatível tanto com o Emissor Nacional (MEI) quanto com prefeituras.',
  },
  {
    q: 'Existe fidelidade ou multa de cancelamento?',
    a: 'Não. A assinatura é mensal, sem fidelidade obrigatória e com implantação rápida para você começar no mesmo dia.',
  },
];

export default function PlataformaLandingPage() {
  const waContactUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    'Olá! Conheci a plataforma SF Solution e gostaria de agendar uma demonstração para a minha empresa.'
  )}`;

  return (
    <div className="min-h-screen bg-white text-slate-900 antialiased">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight block leading-none text-slate-900">
                SF Solution
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                Gestão Operacional & Financeira
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a href="#como-funciona" className="hover:text-slate-900 transition">
              Como funciona
            </a>
            <a href="#segmentos" className="hover:text-slate-900 transition">
              Segmentos
            </a>
            <a href="#recursos" className="hover:text-slate-900 transition">
              Recursos
            </a>
            <a href="#planos" className="hover:text-slate-900 transition">
              Planos
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              href="/login"
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center transition"
            >
              Entrar
            </Link>
            <a
              href={waContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              Agendar Demo <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Executivo */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Plataforma SaaS Multi-Segmento · 100% em Nuvem
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Do primeiro contato à Nota Fiscal: gerencie sua operação em um só lugar.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Centralize clientes, propostas digitais, agenda da equipe, execução com fotos ou
              laudos, cobranças via PIX e emissão de NFS-e — em um sistema adaptado exatamente à
              rotina e à linguagem do seu negócio.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={waContactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition shadow-lg shadow-emerald-500/20"
              >
                <MessageSquare className="w-4 h-4" />
                Solicitar Demonstração
              </a>
              <a
                href="#planos"
                className="h-11 px-6 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold inline-flex items-center transition"
              >
                Conhecer planos
              </a>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" /> Dados isolados por empresa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-sky-400" /> Implantação no mesmo dia
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Sem fidelidade
              </span>
            </div>
          </div>

          {/* Prévia visual do Sistema */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-slate-800/70 border border-slate-700/80 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="text-xs font-semibold text-slate-200">
                    Painel Operacional · Visão do Dia
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-500/20 text-sky-300">
                  White-Label
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-slate-900/80 border border-slate-700/60 p-3">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">
                    Propostas Aprovadas
                  </p>
                  <p className="text-lg font-extrabold text-emerald-400 mt-1">Em 1 clique</p>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-700/60 p-3">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">
                    Recebimento PIX
                  </p>
                  <p className="text-lg font-extrabold text-sky-400 mt-1">Taxa Zero</p>
                </div>
              </div>

              <div className="space-y-2 text-xs">
                {[
                  { label: 'Agenda & Equipe em Tempo Real', tag: 'Operação' },
                  { label: 'Pacotes de Aulas / Sessões com Baixa Auto', tag: 'Recorrência' },
                  { label: 'Emissão de NFS-e Integrada (A1 / Nacional)', tag: 'Fiscal' },
                  { label: 'Portal Público com Logo e Cores Próprias', tag: 'Cliente Final' },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-lg bg-slate-900/60 border border-slate-700/50 px-3 py-2"
                  >
                    <span className="text-slate-200 font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {row.label}
                    </span>
                    <span className="text-[10px] text-slate-400 font-semibold">{row.tag}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Fluxo Ponta a Ponta */}
      <section id="como-funciona" className="bg-slate-50 border-b border-slate-200 py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Fluxo Integrado
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Como a SF Solution organiza sua empresa de ponta a ponta
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2"
              >
                <span className="inline-block text-xs font-extrabold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full">
                  Passo {item.step}
                </span>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Segmentos */}
      <section id="segmentos" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
            Adaptação Real
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Fala a língua do seu negócio
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Nada de telas genéricas cheias de termos que não fazem sentido para você. Menus,
            formulários e documentos se adaptam automaticamente ao seu setor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SEGMENTS.map((seg) => {
            const Icon = seg.icon;
            return (
              <div
                key={seg.name}
                className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-sky-300 hover:shadow-sm transition"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-sky-400 flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-900">{seg.name}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{seg.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" className="bg-slate-50 border-y border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
              Recursos Principais
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
              Tudo o que você precisa para crescer sem planilhas
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Ferramentas pensadas para economizar horas da sua semana e entregar uma experiência
              impecável para o seu cliente final.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl bg-white border border-slate-200 p-5 shadow-2xs"
                >
                  <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
            Investimento
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1">
            Planos transparentes para cada fase da empresa
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Comece com o essencial e habilite automações financeiras e fiscais conforme sua equipe
            cresce.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                plan.highlight
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xl'
                  : 'bg-white text-slate-900 border-slate-200'
              }`}
            >
              <div>
                {plan.highlight && (
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-500/20 text-sky-300 text-[10px] font-bold uppercase tracking-wider mb-3">
                    Mais escolhido
                  </span>
                )}
                <h3 className="text-lg font-bold">{plan.name}</h3>
                <p
                  className={`text-xs mt-1 ${plan.highlight ? 'text-slate-300' : 'text-slate-500'}`}
                >
                  {plan.desc}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold">{plan.price}</span>
                  {plan.period && (
                    <span
                      className={`text-xs ${plan.highlight ? 'text-slate-400' : 'text-slate-500'}`}
                    >
                      {plan.period}
                    </span>
                  )}
                </div>

                <ul className="mt-5 space-y-2.5 text-xs">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.highlight ? 'text-emerald-400' : 'text-emerald-600'
                        }`}
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={waContactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`mt-6 h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition ${
                  plan.highlight
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                Solicitar demonstração <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-slate-50 border-t border-slate-200 py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center justify-center gap-2">
              <HelpCircle className="w-5 h-5 text-sky-700" />
              Dúvidas Frequentes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FAQS.map((item) => (
              <div
                key={item.q}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-1.5"
              >
                <h3 className="text-xs font-bold text-slate-900">{item.q}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final */}
      <section className="bg-slate-900 text-white py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Pronto para profissionalizar sua operação?
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto">
            Agende uma demonstração de 15 minutos e veja o sistema funcionando exatamente com os
            fluxos do seu segmento.
          </p>
          <div className="pt-2">
            <a
              href={waContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition"
            >
              <MessageSquare className="w-4 h-4" />
              Falar com um especialista no WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} SF Solution · Plataforma de Gestão Empresarial.</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-slate-900 font-medium">
              Acesso do Cliente
            </Link>
            <a
              href={waContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 font-medium"
            >
              Agendar Demonstração
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
