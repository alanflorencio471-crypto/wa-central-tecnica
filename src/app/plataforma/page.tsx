import Link from 'next/link';
import type { Metadata } from 'next';
import {
  CheckCircle2,
  Sparkles,
  Calendar,
  Wallet,
  FileText,
  Users,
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
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Central Operacional ERP | Plataforma Multi-Segmento para Prestadores, Clínicas e Escolas',
  description:
    'Organize agenda, clientes, pacotes de aulas ou sessões, cobranças PIX taxa zero, emissão de NFS-e e atendimento pelo WhatsApp em um só lugar.',
};

const SEGMENTS = [
  {
    icon: GraduationCap,
    name: 'Educação & Reforço Escolar',
    desc: 'Dossiê pedagógico, controle de pacotes de aulas com desconto automático e relatório de evolução para os pais no WhatsApp.',
  },
  {
    icon: HeartHandshake,
    name: 'Clínicas & Psicologia',
    desc: 'Prontuário de sessões, pacotes mensais, confidencialidade por perfil e lembrete de renovação em 1 clique.',
  },
  {
    icon: Wrench,
    name: 'Climatização & Assistência Técnica',
    desc: 'Orçamentos inteligentes, ordens de serviço com fotos antes/depois, link de campo para técnicos e contratos PMOC.',
  },
  {
    icon: Zap,
    name: 'Elétrica & Manutenção Predial',
    desc: 'Gestão de visitas técnicas, aprovação de propostas digitais, estoque de materiais e laudo fotográfico.',
  },
  {
    icon: Car,
    name: 'Estética Automotiva',
    desc: 'Agendamento de veículos, pacotes de serviços, acompanhamento em tempo real e histórico por cliente.',
  },
  {
    icon: Wine,
    name: 'Delivery & Comércio Local',
    desc: 'Captação de pedidos pelo link da Bio, catálogo de produtos, controle de entregas e fluxo de caixa.',
  },
];

const FEATURES = [
  {
    icon: MessageSquare,
    title: 'Link de Pedidos na Bio + WhatsApp',
    desc: 'Cada empresa recebe um formulário próprio com sua logo e cores para divulgar no Instagram e receber leads organizados.',
  },
  {
    icon: Package,
    title: 'Pacotes de Aulas e Sessões',
    desc: 'Venda pacotes (4, 8, 12 aulas/sessões) com baixa automática a cada atendimento e alerta no painel quando estiver acabando.',
  },
  {
    icon: Wallet,
    title: 'PIX Taxa Zero & Asaas',
    desc: 'Gere QR Code PIX direto na sua conta sem intermediários ou automatize boletos, cartões e baixas via Asaas.',
  },
  {
    icon: FileText,
    title: 'Emissão de NFS-e em 1 Clique',
    desc: 'Integrado ao Padrão Nacional (MEI e Empresas) com certificado A1 e envio rápido do DANFSE ao cliente.',
  },
  {
    icon: Calendar,
    title: 'Agenda & Equipe em Tempo Real',
    desc: 'Organize horários por profissional, acompanhe atendimentos em andamento e calcule repasses/comissões no fim do mês.',
  },
  {
    icon: ShieldCheck,
    title: '100% White-Label & Isolado',
    desc: 'Sua marca, suas cores, seus módulos ativos e isolamento total de dados para operar com segurança e profissionalismo.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    price: 'R$ 149',
    period: '/mês',
    desc: 'Ideal para autônomos, professores particulares e consultórios individuais.',
    highlight: false,
    items: [
      'Até 2 usuários na equipe',
      'Portfólio de clientes + Dossiê e Pacotes',
      'Link público de pedidos para Instagram/WhatsApp',
      'Agenda, Financeiro e PIX Direto Taxa Zero',
      'Exportação de fechamento mensal (Excel)',
    ],
  },
  {
    name: 'Profissional',
    price: 'R$ 299',
    period: '/mês',
    desc: 'Para empresas em crescimento que precisam de automação, NF-e e equipe.',
    highlight: true,
    items: [
      'Até 8 usuários (Admin, Comercial e Equipe)',
      'Todos os módulos do segmento habilitados',
      'Emissão de NFS-e integrada (A1 / Emissor Nacional)',
      'Integração Asaas (Boleto, PIX automático e Cartão)',
      'Repasse/Comissão automática da equipe',
      'Suporte prioritário no WhatsApp',
    ],
  },
  {
    name: 'Enterprise',
    price: 'Sob consulta',
    period: '',
    desc: 'Para redes, franquias ou operações com domínio próprio e alto volume.',
    highlight: false,
    items: [
      'Usuários ilimitados e múltiplas unidades',
      'Domínio próprio personalizado (app.suaempresa.com.br)',
      'Customização de fluxos e integrações sob medida',
      'Implantação assistida com treinamento da equipe',
    ],
  },
];

export default function PlataformaLandingPage() {
  const waContactUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    'Olá! Vi a página da Central Operacional ERP e gostaria de agendar uma demonstração para a minha empresa.'
  )}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight block leading-none">
                Central Operacional
              </span>
              <span className="text-[11px] text-slate-500">ERP Inteligente Multi-Segmento</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center transition"
            >
              Já sou cliente
            </Link>
            <a
              href={waContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Agendar Demo
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-300 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Plataforma 100% adaptada ao seu segmento
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
            Do pedido no Instagram à Nota Fiscal: gerencie toda a sua operação em um só lugar.
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto mt-5 leading-relaxed">
            Um ERP moderno e descomplicado para prestadores de serviço, escolas particulares,
            clínicas e comércios locais. Com sua logo, suas cores e apenas os módulos que você
            realmente usa.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href={waContactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold inline-flex items-center gap-2 transition shadow-lg shadow-emerald-500/20"
            >
              Quero testar na minha empresa <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="#planos"
              className="h-11 px-6 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold inline-flex items-center transition"
            >
              Ver planos e recursos
            </a>
          </div>
        </div>
      </section>

      {/* Segmentos */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Fala a língua do seu negócio
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Nada de telas genéricas cheias de termos que não fazem sentido para você. O sistema se
            adapta automaticamente ao seu segmento.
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
                <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center mb-3">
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
      <section className="bg-white border-y border-slate-200 py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Tudo o que você precisa para crescer sem planilhas
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Fluxo ponta a ponta pensado para economizar horas da sua semana e profissionalizar o
              atendimento ao cliente.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5">
                  <Icon className="w-5 h-5 text-slate-900 mb-3" />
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
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Planos transparentes para cada fase
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Sem taxa de implantação oculta. Comece hoje e evolua conforme sua equipe cresce.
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

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Central Operacional ERP · Todos os direitos reservados.</span>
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
              Falar no WhatsApp
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
