'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Bot,
  FileText,
  CheckCircle2,
  Truck,
  Wrench,
  Package,
  QrCode,
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Star,
  MapPin,
  Clock,
  User,
  DollarSign,
  Camera,
  Phone,
  Check,
  AlertCircle,
  Building2,
  Eye,
  Award,
} from 'lucide-react';

interface StepDefinition {
  id: number;
  title: string;
  shortTitle: string;
  badge: string;
  icon: React.ElementType;
}

const STEPS: StepDefinition[] = [
  {
    id: 1,
    title: '1. Entrada do Pedido (Lead & WhatsApp)',
    shortTitle: '1. Pedido WhatsApp',
    badge: 'Atendimento & IA',
    icon: MessageSquare,
  },
  {
    id: 2,
    title: '2. Orçamento Inteligente & Margem',
    shortTitle: '2. IA & Orçamento',
    badge: 'Comercial & Precificação',
    icon: FileText,
  },
  {
    id: 3,
    title: '3. Aprovação Digital pelo Cliente',
    shortTitle: '3. Aprovação Digital',
    badge: 'Conversão em OS',
    icon: CheckCircle2,
  },
  {
    id: 4,
    title: '4. Central de Operações & Despacho',
    shortTitle: '4. Central & Rota GPS',
    badge: 'Logística de Campo',
    icon: Truck,
  },
  {
    id: 5,
    title: '5. Execução em Campo & App Mobile',
    shortTitle: '5. App do Técnico',
    badge: 'Checklist & Fotos',
    icon: Wrench,
  },
  {
    id: 6,
    title: '6. Baixa de Estoque & Certificado Final',
    shortTitle: '6. Estoque & Garantia',
    badge: 'Conclusão & Fidelização',
    icon: Package,
  },
];

export function SimuladorClient() {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [proposalApproved, setProposalApproved] = useState<boolean>(false);
  const [signedByClient, setSignedByClient] = useState<boolean>(false);

  // Auto-play timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev >= 6) {
            setIsPlaying(false);
            return 6;
          }
          return prev + 1;
        });
      }, 5000);
    }
    return () => clearInterval(timer);
  }, [isPlaying]);

  function handleNext() {
    if (currentStep < 6) {
      setCurrentStep(currentStep + 1);
    }
  }

  function handlePrev() {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  }

  function handleReset() {
    setIsPlaying(false);
    setCurrentStep(1);
    setProposalApproved(false);
    setSignedByClient(false);
  }

  function toggleAutoPlay() {
    if (currentStep === 6 && !isPlaying) {
      setCurrentStep(1);
      setIsPlaying(true);
    } else {
      setIsPlaying(!isPlaying);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Banner Superior com Controles */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2.5 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <Sparkles className="w-3.5 h-3.5" /> Simulador Interativo Ponta a Ponta
              </span>
              <span className="text-xs text-slate-400 font-mono">WA Ar Condicionado • 100% Visual</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              A Jornada Completa do Cliente & Central Técnica
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Acompanhe o ciclo de vida real: do primeiro contato no WhatsApp até a baixa automática no estoque da van e emissão da garantia.
            </p>
          </div>

          {/* Controles de Reprodução */}
          <div className="flex items-center flex-wrap gap-2.5 bg-slate-800/90 p-2 rounded-xl border border-slate-700">
            <button
              onClick={toggleAutoPlay}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition shadow-sm ${
                isPlaying
                  ? 'bg-amber-600 hover:bg-amber-500 text-white'
                  : 'bg-primary-600 hover:bg-primary-500 text-white'
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-4 h-4" /> Pausar Simulação
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" /> Executar Automaticamente
                </>
              )}
            </button>

            <button
              onClick={handlePrev}
              disabled={currentStep === 1}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:hover:bg-slate-700 text-slate-200 transition"
              title="Passo Anterior"
            >
              <ArrowLeft className="w-4 h-4" /> Anterior
            </button>

            <button
              onClick={handleNext}
              disabled={currentStep === 6}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-slate-700 hover:bg-slate-600 disabled:opacity-40 disabled:hover:bg-slate-700 text-slate-200 transition"
              title="Próximo Passo"
            >
              Próximo <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleReset}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition"
              title="Reiniciar Simulação"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de Progresso e Steps Clicáveis */}
        <div className="mt-6 pt-5 border-t border-slate-800">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {STEPS.map((step) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isPast = currentStep > step.id;

              return (
                <button
                  key={step.id}
                  onClick={() => {
                    setIsPlaying(false);
                    setCurrentStep(step.id);
                  }}
                  className={`text-left p-3 rounded-xl border transition flex flex-col justify-between ${
                    isActive
                      ? 'bg-primary-500/20 border-primary-500 text-white shadow-lg ring-1 ring-primary-500/50'
                      : isPast
                      ? 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                      : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                        isActive
                          ? 'bg-primary-500 text-white'
                          : isPast
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isPast ? <Check className="w-4 h-4" /> : step.id}
                    </span>
                    <span className="text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-400">
                      {isPast ? 'Concluído' : isActive ? 'Ao Vivo' : 'Pendente'}
                    </span>
                  </div>
                  <div className="font-semibold text-xs leading-tight line-clamp-1">{step.shortTitle}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 line-clamp-1">{step.badge}</div>
                </button>
              );
            })}
          </div>

          {/* Barra de preenchimento */}
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-gradient-to-r from-primary-500 via-sky-400 to-emerald-400 h-full transition-all duration-500 ease-out"
              style={{ width: `${(currentStep / 6) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Conteúdo do Passo Atual com Grid Principal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Painel Central / Visual (8 colunas) */}
        <div className="lg:col-span-8 space-y-4">
          {/* PASSO 1: WhatsApp & Lead */}
          {currentStep === 1 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Canal de Entrada: WhatsApp Oficial WA</h2>
                    <p className="text-xs text-slate-400">Lead qualificado em tempo real via IA</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Status: Novo Lead Detectado
                </span>
              </div>

              {/* Chat do WhatsApp */}
              <div className="bg-slate-950 rounded-xl p-4 border border-slate-800 space-y-3 font-sans">
                {/* Mensagem Cliente */}
                <div className="flex items-start gap-2.5 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    DC
                  </div>
                  <div className="bg-slate-800 text-slate-200 p-3.5 rounded-2xl rounded-tl-sm text-sm border border-slate-700/60 shadow-sm">
                    <p className="font-semibold text-xs text-primary-400 mb-1">Dra. Camila - Clínica Odonto Sorriso</p>
                    <p>
                      Olá, WA Ar Condicionado! Tudo bem? Comprei 1 Split Daikin Inverter de 12.000 BTUs para o meu consultório 2 aqui no Itaim Bibi (Rua Joaquim Floriano, 450) e preciso da instalação com tubulação de cobre e suporte.
                    </p>
                    <p className="mt-1.5">
                      Também preciso de limpeza química no Fujitsu da recepção porque o cheiro está ruim. Vocês conseguem me mandar uma proposta?
                    </p>
                    <span className="block text-right text-[10px] text-slate-400 mt-1">10:14 • WhatsApp</span>
                  </div>
                </div>

                {/* Resposta Automática da IA WA */}
                <div className="flex items-start gap-2.5 max-w-[85%] ml-auto flex-row-reverse">
                  <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                    WA
                  </div>
                  <div className="bg-primary-950/80 text-slate-100 p-3.5 rounded-2xl rounded-tr-sm text-sm border border-primary-800/80 shadow-sm">
                    <p className="font-semibold text-xs text-sky-400 mb-1 flex items-center gap-1">
                      <Bot className="w-3.5 h-3.5" /> Central IA da WA Ar Condicionado
                    </p>
                    <p>
                      Olá, Dra. Camila! Seja muito bem-vinda à WA Climatização. Já localizamos seu endereço no Itaim Bibi.
                    </p>
                    <p className="mt-1.5">
                      Nossa inteligência técnica já estruturou seu orçamento completo com materiais homologados Daikin, vácuo controlado e desconto no PIX!
                    </p>
                    <span className="block text-right text-[10px] text-primary-300 mt-1">10:14 • Entregue ✓✓</span>
                  </div>
                </div>
              </div>

              {/* Dados Estruturados Extraídos */}
              <div className="bg-slate-800/60 border border-slate-700/70 rounded-xl p-4">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-primary-400" /> Metadados Capturados pelo Sistema
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Cliente / Empresa</span>
                    <span className="font-semibold text-white">Dra. Camila (Clínica Sorriso)</span>
                  </div>
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Endereço de Atendimento</span>
                    <span className="font-semibold text-white">Rua Joaquim Floriano, 450 - Itaim</span>
                  </div>
                  <div className="bg-slate-900/80 p-2.5 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Equipamentos & Serviços</span>
                    <span className="font-semibold text-sky-400">1x Instalação 12k + 1x Limpeza</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/30 transition"
                >
                  Avançar para Geração do Orçamento <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 2: Orçamento Inteligente */}
          {currentStep === 2 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Orçamento Oficial #ORC-2026-042</h2>
                    <p className="text-xs text-slate-400">Precificação automatizada com tabela de serviços e peças</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/10 text-sky-400 border border-sky-500/20">
                  Margem Líquida: 54,2%
                </span>
              </div>

              {/* Tabela de Itens e Peças */}
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-800/80 text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="p-3">Descrição do Item / Serviço</th>
                      <th className="p-3">Qtd</th>
                      <th className="p-3">Unitário</th>
                      <th className="p-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 text-slate-300">
                    <tr className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <span className="font-semibold text-white block">Instalação Split Inverter 12.000 BTUs</span>
                        <span className="text-[10px] text-slate-400">Mão de obra técnica qualificada Daikin</span>
                      </td>
                      <td className="p-3">1 un</td>
                      <td className="p-3 font-mono">R$ 650,00</td>
                      <td className="p-3 font-mono text-right font-semibold text-white">R$ 650,00</td>
                    </tr>
                    <tr className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <span className="font-semibold text-white block">Higienização Química Antibacteriana</span>
                        <span className="text-[10px] text-slate-400">Limpeza profunda com produto ANVISA</span>
                      </td>
                      <td className="p-3">1 un</td>
                      <td className="p-3 font-mono">R$ 220,00</td>
                      <td className="p-3 font-mono text-right font-semibold text-white">R$ 220,00</td>
                    </tr>
                    <tr className="hover:bg-slate-800/40">
                      <td className="p-3">
                        <span className="font-semibold text-white block">Kit Instalação (3m Cobre 1/4 e 3/8 + Suporte)</span>
                        <span className="text-[10px] text-slate-400">Insumos previstos para saída da Van 02</span>
                      </td>
                      <td className="p-3">1 kit</td>
                      <td className="p-3 font-mono">R$ 180,00</td>
                      <td className="p-3 font-mono text-right font-semibold text-white">R$ 180,00</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totalizador Financeiro */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <span className="text-xs text-slate-400 block">Condição de Pagamento</span>
                  <span className="text-xs font-medium text-emerald-400 flex items-center gap-1 mt-0.5">
                    <DollarSign className="w-3.5 h-3.5" /> 5% de Desconto no PIX à Vista
                  </span>
                  <span className="text-[11px] text-slate-500 block">Ou em até 3x de R$ 350,00 sem juros no cartão</span>
                </div>

                <div className="text-right">
                  <div className="text-xs text-slate-400 line-through">Subtotal: R$ 1.050,00</div>
                  <div className="text-2xl font-bold text-emerald-400 font-mono">
                    R$ 997,50 <span className="text-xs font-normal text-slate-400">no PIX</span>
                  </div>
                  <div className="text-[10px] text-slate-500">Validade: 7 dias úteis</div>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  onClick={() => setCurrentStep(3)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/30 transition"
                >
                  Disparar Link da Proposta para o Cliente <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 3: Aprovação Digital */}
          {currentStep === 3 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Visualização do Cliente: Proposta Digital</h2>
                    <p className="text-xs text-slate-400">Tela que a Dra. Camila abre no próprio celular</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    proposalApproved
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                  }`}
                >
                  {proposalApproved ? '✅ Aprovada pelo Cliente' : 'Aguardando Aprovação'}
                </span>
              </div>

              {/* Mockup do Celular do Cliente */}
              <div className="max-w-md mx-auto bg-slate-950 rounded-3xl p-5 border-4 border-slate-700 shadow-2xl relative">
                {/* Notch */}
                <div className="w-32 h-4 bg-slate-800 rounded-full mx-auto mb-4"></div>

                {/* Cabeçalho da Proposta */}
                <div className="text-center pb-4 border-b border-slate-800">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-400 uppercase tracking-wider mb-1">
                    <Building2 className="w-4 h-4" /> WA Ar Condicionado
                  </div>
                  <h3 className="text-base font-bold text-white">Proposta Comercial Oficial</h3>
                  <p className="text-[11px] text-slate-400">Destinada a: Dra. Camila (Clínica Sorriso)</p>
                </div>

                {/* Resumo no celular */}
                <div className="my-4 space-y-2.5 text-xs">
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
                    <div>
                      <span className="font-semibold text-white block">Instalação Daikin + Higienização</span>
                      <span className="text-[10px] text-slate-400">Materiais, vácuo e garantia de 12 meses</span>
                    </div>
                    <span className="font-bold text-emerald-400 font-mono">R$ 997,50</span>
                  </div>

                  <div className="bg-emerald-950/40 p-3 rounded-xl border border-emerald-800/50 text-[11px] text-emerald-300">
                    ⭐ Garantia WA: 12 meses na instalação + Seguro contra vazamento
                  </div>
                </div>

                {/* Botão de Aprovação Interativo */}
                {!proposalApproved ? (
                  <button
                    onClick={() => setProposalApproved(true)}
                    className="w-full py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white shadow-lg shadow-emerald-600/30 transition transform hover:scale-[1.02]"
                  >
                    👉 Toque Aqui para Aprovar a Proposta
                  </button>
                ) : (
                  <div className="bg-emerald-900/40 border border-emerald-500/50 rounded-xl p-3.5 text-center space-y-1 animate-pulse">
                    <div className="text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                      <Check className="w-4 h-4" /> Proposta Aprovada com Sucesso!
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Convertida em Ordem de Serviço: <strong className="text-white">OS-2026-089</strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentStep(2)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  onClick={() => {
                    setProposalApproved(true);
                    setCurrentStep(4);
                  }}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/30 transition"
                >
                  Avançar para Central de Despacho <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 4: Central & Despacho */}
          {currentStep === 4 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Central de Operações: Despacho & Rota GPS</h2>
                    <p className="text-xs text-slate-400">Rastreamento da Van 02 e Check-in com tolerância de 20m</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Status: Check-in Realizado
                </span>
              </div>

              {/* Dados do Técnico & Veículo */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Técnico Escalado</span>
                  <span className="font-bold text-white text-sm">Carlos Silva</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">CFT nº 104928 • Nível III</span>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Veículo / Estoque Móvel</span>
                  <span className="font-bold text-white text-sm">Van 02 (Placa BRA-2026)</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Galpão Central ➔ Itaim Bibi</span>
                </div>
                <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px] uppercase">Ordem de Serviço</span>
                  <span className="font-bold text-primary-400 text-sm">OS-2026-089</span>
                  <span className="text-[10px] text-emerald-400 block mt-0.5">Agendada para Hoje, 10:45</span>
                </div>
              </div>

              {/* Mockup de Rota GPS */}
              <div className="bg-slate-950 rounded-xl p-5 border border-slate-800 space-y-4">
                <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                    <span className="font-semibold text-slate-200">Telemetria da Van em Tempo Real</span>
                  </div>
                  <span className="text-slate-400 font-mono">Distância: 4.8 km • 14 minutos</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      1
                    </div>
                    <div>
                      <p className="font-semibold text-slate-300">10:30 • Saída do Galpão Central</p>
                      <p className="text-[11px] text-slate-500">Técnico Carlos conferiu ferramentas e peças na Van 02</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      2
                    </div>
                    <div>
                      <p className="font-semibold text-slate-300">10:44 • Chegada no Itaim Bibi</p>
                      <p className="text-[11px] text-slate-500">Rua Joaquim Floriano, 450 - Estacionamento liberado</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 border border-emerald-500/30">
                      ✓
                    </div>
                    <div>
                      <p className="font-semibold text-emerald-400">10:45 • Check-in com Geofence Confirmado</p>
                      <p className="text-[11px] text-slate-400 font-mono">Lat: -23.5832, Long: -46.6781 (Precisão: 8 metros)</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentStep(3)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  onClick={() => setCurrentStep(5)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/30 transition"
                >
                  Avançar para Execução do Técnico <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 5: Execução & App do Técnico */}
          {currentStep === 5 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Execução em Campo: App Mobile do Técnico</h2>
                    <p className="text-xs text-slate-400">Checklist normativo, medições técnicas e assinatura digital</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-500/10 text-teal-400 border border-teal-500/20">
                  Status: Em Execução Final
                </span>
              </div>

              {/* Checklist Técnico */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-400" /> Checklist Técnico Obrigatório (Norma ABNT 16655)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Teste de Vácuo Profundo</span>
                      <span className="text-[10px] text-slate-400">Atingido: 380 microns (Alvo &lt; 500)</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">OK ✓</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Pressão do Fluido R410A</span>
                      <span className="text-[10px] text-slate-400">Medido: 125 PSI (Modo Frio)</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">OK ✓</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Superaquecimento e Delta T</span>
                      <span className="text-[10px] text-slate-400">Delta T = 12°C (Faixa 10°C a 14°C)</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">OK ✓</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Higienização Bactericida</span>
                      <span className="text-[10px] text-slate-400">Aplicado nos filtros e serpentina</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">OK ✓</span>
                  </div>
                </div>
              </div>

              {/* Registro Fotográfico Antes & Depois */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-teal-400" /> Registro Fotográfico Obrigatório
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-center">
                    <div className="h-28 bg-slate-800 rounded-lg flex flex-col items-center justify-center text-slate-400 text-xs p-2 border border-dashed border-slate-700">
                      <span className="font-semibold text-amber-400">Foto 1: ANTES</span>
                      <span className="text-[10px] text-slate-400 mt-1">Serpentina com poeira e sem isolamento</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-2 block font-mono">Arquivo: antes_os089.jpg (Geotag)</span>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-center">
                    <div className="h-28 bg-emerald-950/40 rounded-lg flex flex-col items-center justify-center text-emerald-300 text-xs p-2 border border-emerald-700/50">
                      <span className="font-semibold text-emerald-400">Foto 2: DEPOIS</span>
                      <span className="text-[10px] text-emerald-200 mt-1">Instalação com isolamento elastomérico & dreno embutido</span>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-2 block font-mono">Arquivo: depois_os089.jpg (Geotag)</span>
                  </div>
                </div>
              </div>

              {/* Assinatura Digital */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-300">Assinatura Digital do Cliente no Celular</span>
                  <span className="text-[10px] text-slate-500 font-mono">Hash SHA-256: a8f94e2...d019</span>
                </div>
                <div
                  onClick={() => setSignedByClient(!signedByClient)}
                  className="h-20 bg-slate-900 rounded-lg border border-slate-700 flex items-center justify-center cursor-pointer hover:border-teal-500 transition relative overflow-hidden"
                >
                  <span className="font-serif italic text-2xl text-teal-400 select-none tracking-widest">
                    Dra. Camila S.
                  </span>
                  <span className="absolute bottom-1 right-2 text-[9px] text-slate-500">
                    Toque para alternar assinatura
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentStep(4)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  onClick={() => setCurrentStep(6)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-primary-600 hover:bg-primary-500 text-white shadow-lg shadow-primary-600/30 transition"
                >
                  Finalizar OS & Baixar Estoque <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* PASSO 6: Baixa no Estoque & Certificado */}
          {currentStep === 6 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-md space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                    <Package className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">Conclusão: Baixa de Estoque & Certificado</h2>
                    <p className="text-xs text-slate-400">Estoque da van atualizado e garantia emitida ao cliente</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  OS-2026-089 Concluída ✓
                </span>
              </div>

              {/* Painel de Baixa no Estoque */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-emerald-400" /> Baixa Automática no Estoque Móvel (Van 02)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Tubo de Cobre 1/4 + 3/8</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xs text-rose-400 line-through">15 metros</span>
                      <span className="text-base font-bold text-emerald-400 font-mono">12 metros</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Baixa de 3m registrada na OS</span>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Fluido Refrigerante R410A</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xs text-rose-400 line-through">4,8 kg</span>
                      <span className="text-base font-bold text-emerald-400 font-mono">4,2 kg</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">Carga de 600g completada</span>
                  </div>

                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Suporte Reforçado 450mm</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-xs text-rose-400 line-through">4 pares</span>
                      <span className="text-base font-bold text-emerald-400 font-mono">3 pares</span>
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">1 par instalado no consultório</span>
                  </div>
                </div>
              </div>

              {/* Certificado de Garantia Emitido */}
              <div className="bg-slate-950 rounded-xl p-5 border border-emerald-900/40 relative overflow-hidden">
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {/* QR Code Mockup */}
                  <div className="w-24 h-24 bg-white rounded-xl p-2 flex flex-col items-center justify-center shrink-0 shadow-lg">
                    <QrCode className="w-16 h-16 text-slate-900" />
                    <span className="text-[8px] font-bold text-slate-800 mt-0.5">WA-0089</span>
                  </div>

                  {/* Informações da Garantia */}
                  <div className="space-y-1.5 text-center sm:text-left">
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-300">
                      <Award className="w-3.5 h-3.5" /> Certificado de Garantia Ativo (12 Meses)
                    </div>
                    <h3 className="text-base font-bold text-white">Daikin Inverter 12.000 BTUs • Consultório 2</h3>
                    <p className="text-xs text-slate-400">
                      Próxima manutenção preventiva programada: <strong className="text-slate-200">Novembro / 2027</strong>
                    </p>
                    <div className="flex items-center gap-1 text-amber-400 text-xs justify-center sm:justify-start pt-1">
                      <Star className="w-4 h-4 fill-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400" />
                      <Star className="w-4 h-4 fill-amber-400" />
                      <span className="text-slate-300 text-xs ml-1 font-semibold">Avaliação da Dra. Camila: 5.0</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentStep(5)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
                >
                  <ArrowLeft className="w-4 h-4" /> Voltar
                </button>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition"
                >
                  <RotateCcw className="w-4 h-4" /> Reiniciar Simulação da Jornada
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Coluna Lateral de "Insights do Dono" (4 colunas) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3 pb-3 border-b border-slate-800">
              <span className="w-6 h-6 rounded-lg bg-primary-500/20 text-primary-400 flex items-center justify-center text-xs">
                💡
              </span>
              Visão do Dono da WA
            </h3>

            {currentStep === 1 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  O cliente mandou um WhatsApp normal. O sistema entendeu o que ele precisa, cadastrou o endereço no Itaim Bibi e separou as máquinas certas.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Acabou o técnico anotando endereço errado em bloquinho ou esquecendo de responder cliente ocupado.
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Resposta em menos de 1 minuto aumenta o fechamento de propostas em até 40%.
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  A proposta foi gerada respeitando os custos reais: mão de obra qualificada + materiais de primeira linha com margem de 54%.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Evita dar desconto de boca que come o seu lucro no final do mês. O PIX dá 5% certinho e garante dinheiro no caixa na hora.
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Margem líquida protegida sem erros humanos de cálculo.
                </div>
              </div>
            )}

            {currentStep === 3 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  A Dra. Camila abriu o link no celular dela, viu a marca bonita da WA e aprovou com um clique. Na mesma hora virou Ordem de Serviço.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Acabou o "envia PDF, cliente imprime, assina, escaneia e devolve".
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Proposta aceita em minutos, pronta para a equipe de campo executar.
                </div>
              </div>
            )}

            {currentStep === 4 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  A Central despachou o técnico Carlos com a Van 02. Quando ele encostou na frente da clínica, o GPS confirmou o check-in.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Você nunca mais precisa ligar para o técnico perguntando "Onde você está?". Você vê tudo na tela em tempo real.
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Pontualidade comprovada e segurança jurídica de que a equipe esteve lá.
                </div>
              </div>
            )}

            {currentStep === 5 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  O técnico seguiu o checklist no celular (vácuo &lt; 500 microns, pressão do gás), tirou fotos do antes e depois e pegou a assinatura da cliente.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Evita cliente reclamando semanas depois dizendo que o serviço estragou a parede ou que não foi feito vácuo.
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Padrão de concessionária Daikin com zero retrabalho e garantia blindada.
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <p>
                  <strong className="text-white">O que acabou de acontecer?</strong>
                  <br />
                  Assim que o técnico deu concluído, 3m de cobre e 600g de gás foram descontados da Van 02 automaticamente. O certificado com QR Code foi emitido.
                </p>
                <p>
                  <strong className="text-white">O que você evita com isso?</strong>
                  <br />
                  Evita o "sumiço" de peças e materiais na van. O estoque bate centavo por centavo com as ordens de serviço executadas.
                </p>
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 font-medium">
                  Ganho: Controle total do estoque e cliente fidelizado para a revisão anual preventiva.
                </div>
              </div>
            )}
          </div>

          {/* Links Rápidos para as Telas Reais */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-md">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Experimentar nas Telas do Sistema
            </h4>
            <div className="space-y-2 text-xs">
              <Link
                href="/orcamentos"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition"
              >
                <span>Tela de Orçamentos</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </Link>
              <Link
                href="/ordens-servico"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition"
              >
                <span>Ordens de Serviço & Despacho</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </Link>
              <Link
                href="/estoque"
                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition"
              >
                <span>Estoque (Galpão vs. Vans)</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
