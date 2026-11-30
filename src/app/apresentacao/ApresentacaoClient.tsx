'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Sparkles,
  CheckCircle2,
  Phone,
  MessageSquare,
  Bot,
  Truck,
  Wrench,
  Package,
  Award,
  ChevronRight,
  ChevronLeft,
  Tv,
} from 'lucide-react';

interface Scene {
  id: number;
  title: string;
  badge: string;
  duration: number; // in seconds
  voiceText: string;
  render: () => React.ReactNode;
}

export function ApresentacaoClient() {
  const [currentScene, setCurrentScene] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const scenes: Scene[] = [
    {
      id: 0,
      title: 'W.A. Climatização & Central Técnica',
      badge: 'A Nova Era da Climatização Corporativa',
      duration: 18,
      voiceText:
        'Bem-vindo à W.A. Climatização. Nós não apenas instalamos e mantemos ar-condicionado. Nós transformamos o atendimento técnico em uma experiência digital, ágil e cem por cento auditável para sua empresa.',
      render: () => (
        <div className="max-w-2xl mx-auto space-y-4 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            <Sparkles className="w-3.5 h-3.5" /> Tecnologia • Rastreabilidade • Padrão Fabricante
          </div>
          <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight leading-tight">
            A Excelência Técnica que sua Empresa Merece.
          </h1>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-xl mx-auto">
            Esqueça atrasos, ordens de serviço no papel e orçamentos sem transparência. Conheça o ecossistema integrado da W.A. Climatização.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2.5">
            <span className="px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs font-medium text-slate-300">
              🏢 Clínicas & Escritórios
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs font-medium text-slate-300">
              ❄️ Padrão Concessionária Daikin
            </span>
            <span className="px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs font-medium text-slate-300">
              📱 100% Digital & Auditável
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      title: 'Entrada Ágil: Atendimento Instantâneo via IA',
      badge: 'Etapa 1 • Captação & Inteligência Comercial',
      duration: 20,
      voiceText:
        'Tudo começa no primeiro contato do cliente. Esqueça orçamentos demorados. Nossa inteligência comercial identifica o cliente, seu endereço e suas máquinas em segundos, gerando um orçamento preciso e sem margem de erro.',
      render: () => (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto text-left w-full">
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
              <span className="font-bold text-white flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> WhatsApp Oficial da W.A.
              </span>
              <span className="text-emerald-400 font-mono text-[11px]">10:14 • Ao Vivo</span>
            </div>
            <div className="bg-slate-900 p-3 rounded-xl text-xs text-slate-200 border border-slate-800">
              <strong className="text-cyan-400 block mb-1">Dra. Camila (Clínica Odonto):</strong>
              "Olá, W.A.! Preciso instalar 1 Split Daikin 12.000 BTUs no consultório 2 no Itaim Bibi e higienizar outro aparelho da recepção."
            </div>
            <div className="bg-cyan-950/60 p-3 rounded-xl text-xs text-cyan-200 border border-cyan-800/50">
              <strong className="text-cyan-300 block mb-1 flex items-center gap-1">
                <Bot className="w-3 h-3" /> Central IA da W.A.:
              </strong>
              "Olá, Dra. Camila! Endereço e máquinas catalogados. Proposta oficial estruturada em 10 segundos!"
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block mb-2">
                ⚡ Metadados Extraídos com Precisão
              </span>
              <ul className="text-xs space-y-2 text-slate-300">
                <li className="flex items-center justify-between bg-slate-900 p-2 rounded-lg">
                  <span className="text-slate-400">Cliente:</span>{' '}
                  <strong className="text-white">Dra. Camila • Clínica Odonto</strong>
                </li>
                <li className="flex items-center justify-between bg-slate-900 p-2 rounded-lg">
                  <span className="text-slate-400">Local:</span>{' '}
                  <strong className="text-white">Rua Joaquim Floriano, 450</strong>
                </li>
                <li className="flex items-center justify-between bg-slate-900 p-2 rounded-lg">
                  <span className="text-slate-400">Demanda:</span>{' '}
                  <strong className="text-cyan-400">Instalação 12k + Higienização</strong>
                </li>
              </ul>
            </div>
            <div className="mt-3 text-center text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 py-1.5 rounded-lg border border-emerald-500/20">
              ✓ Tempo de resposta comercial: 12 segundos
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: 'Proposta Digital & Pagamento com PIX',
      badge: 'Etapa 2 • Aprovação sem Papelada',
      duration: 20,
      voiceText:
        'O cliente recebe uma proposta digital elegante no WhatsApp. Com apenas um clique no próprio celular, ele aprova o orçamento e realiza o pagamento via PIX com desconto. A proposta se converte imediatamente em uma Ordem de Serviço na nossa Central.',
      render: () => (
        <div className="max-w-md mx-auto bg-slate-950 rounded-2xl p-5 border border-slate-800 text-left space-y-3 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-white">Proposta Oficial #ORC-2026-042</span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">
              5% OFF NO PIX
            </span>
          </div>
          <div className="space-y-1.5 text-xs text-slate-300">
            <div className="flex justify-between py-1 border-b border-slate-900">
              <span>Instalação Daikin Inverter 12k</span> <span className="font-mono text-white">R$ 650,00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-900">
              <span>Higienização Química Antibacteriana</span>{' '}
              <span className="font-mono text-white">R$ 220,00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-900">
              <span>Kit Instalação (3m Cobre + Suporte)</span>{' '}
              <span className="font-mono text-white">R$ 180,00</span>
            </div>
            <div className="flex justify-between pt-2 text-sm font-bold text-emerald-400">
              <span>Total com Desconto PIX:</span> <span className="font-mono text-base">R$ 997,50</span>
            </div>
          </div>
          <div className="p-3 bg-emerald-900/30 border border-emerald-500/40 rounded-xl text-center space-y-1">
            <span className="text-xs font-bold text-emerald-300 block">✓ Aprovado com 1 Toque pelo Cliente</span>
            <span className="text-[10px] text-slate-400">
              Convertido automaticamente na Ordem de Serviço OS-2026-089
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      title: 'Central de Despacho & Frota Conectada',
      badge: 'Etapa 3 • Logística Inteligente & GPS',
      duration: 20,
      voiceText:
        'Nossa Central de Operações localiza o técnico mais próximo. A Van zero dois é despachada com ferramentas calibradas e peças originais. Ao chegar ao local, o check-in é validado por satélite via GPS, garantindo pontualidade britânica.',
      render: () => (
        <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3">
            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block">
              Equipe Escalada em Tempo Real
            </span>
            <div className="flex items-center gap-3 bg-slate-900 p-3 rounded-xl border border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white text-sm">
                CS
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Carlos Silva • Nível III</h4>
                <p className="text-[10px] text-slate-400">CFT: 104928 • Van 02 (BRA-2026)</p>
              </div>
            </div>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Distância da Rota:</span>{' '}
                <strong className="text-white">4.8 km (14 min)</strong>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-400">Destino:</span>{' '}
                <strong className="text-white">Itaim Bibi (Clínica Odonto)</strong>
              </div>
            </div>
          </div>

          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">
                  Telemetria & Geofence
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2 text-xs">
                <p className="text-slate-300">🟢 10:30 • Saída do Galpão Central</p>
                <p className="text-slate-300">🟢 10:44 • Chegada ao endereço</p>
                <p className="text-emerald-400 font-bold">🟢 10:45 • Check-in GPS Confirmado</p>
                <p className="text-[10px] text-slate-500 font-mono">Lat: -23.5832, Long: -46.6781 (Precisão: 8m)</p>
              </div>
            </div>
            <span className="text-[10px] text-slate-400 text-center mt-2">
              Segurança jurídica e comprovação de pontualidade
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 4,
      title: 'Execução Técnica Padrão Concessionária',
      badge: 'Etapa 4 • Checklist Rigoroso & Assinatura',
      duration: 20,
      voiceText:
        'Em campo, o técnico segue o checklist rigoroso da fabricante Daikin. Medição de vácuo, pressão do gás e fotos de antes e depois. Ao final, o cliente assina digitalmente no vidro do smartphone, sem qualquer papelada.',
      render: () => (
        <div className="max-w-2xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-center space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Vácuo Profundo</span>
            <div className="text-2xl font-bold font-mono text-cyan-400">380 μ</div>
            <span className="text-[10px] text-emerald-400 font-medium block">Padrão Daikin &lt; 500 μ ✓</span>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-center space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Pressão R410A</span>
            <div className="text-2xl font-bold font-mono text-emerald-400">125 PSI</div>
            <span className="text-[10px] text-emerald-400 font-medium block">Balanceamento Exato ✓</span>
          </div>

          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-center space-y-1">
            <span className="text-[10px] text-slate-400 uppercase font-bold">Delta Térmico</span>
            <div className="text-2xl font-bold font-mono text-sky-400">12°C</div>
            <span className="text-[10px] text-emerald-400 font-medium block">Rendimento Máximo ✓</span>
          </div>

          <div className="md:col-span-3 bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="text-emerald-400">📷</span>
              <span>Registro Fotográfico Antes & Depois gravado na nuvem</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-cyan-400">✍️</span>
              <span className="font-serif italic text-sm text-cyan-300">Dra. Camila S. (Assinatura Digital)</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 5,
      title: 'Estoque Móvel 100% Auditável',
      badge: 'Etapa 5 • Baixa Automática sem Furos',
      duration: 20,
      voiceText:
        'A mágica da gestão: assim que o serviço é finalizado, todas as peças e insumos utilizados são debitados automaticamente do estoque da van. Zero desperdício, zero extravios e total transparência financeira.',
      render: () => (
        <div className="max-w-2xl mx-auto space-y-3 text-left">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Tubo de Cobre 1/4 + 3/8</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xs text-rose-400 line-through">15m</span>
                <span className="text-lg font-bold text-emerald-400 font-mono">12m</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">3m debitados na OS-089</span>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Fluido Refrigerante R410A</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xs text-rose-400 line-through">4,8 kg</span>
                <span className="text-lg font-bold text-emerald-400 font-mono">4,2 kg</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">600g debitados na OS-089</span>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Suporte Reforçado 450mm</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-xs text-rose-400 line-through">4 pares</span>
                <span className="text-lg font-bold text-emerald-400 font-mono">3 pares</span>
              </div>
              <span className="text-[10px] text-slate-500 block mt-0.5">1 par instalado no local</span>
            </div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-center text-xs text-slate-300">
            🔒 O inventário bate centavo por centavo entre o <strong>Galpão Central</strong> e as{' '}
            <strong>Vans de Atendimento</strong>.
          </div>
        </div>
      ),
    },
    {
      id: 6,
      title: 'Garantia Digital com QR Code & Fidelização',
      badge: 'Etapa 6 • Pós-Venda & Confiança Permanente',
      duration: 20,
      voiceText:
        'Para fechar, o cliente recebe seu Certificado de Garantia oficial com QR Code e histórico da máquina na nuvem. W.A. Climatização: a tecnologia que sua empresa merece com a confiança que você exige.',
      render: () => (
        <div className="max-w-xl mx-auto space-y-4 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
            🎖️ Certificado de Garantia Oficial de 12 Meses Ativo
          </div>
          <div className="bg-slate-950 p-5 rounded-2xl border border-emerald-900/40 flex flex-col sm:flex-row items-center gap-4 text-left shadow-2xl">
            <div className="w-20 h-20 bg-white rounded-xl p-1.5 flex flex-col items-center justify-center shrink-0">
              <span className="text-3xl">🏁</span>
              <span className="text-[8px] font-bold text-slate-900">QR-WA-0089</span>
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Etiqueta Inteligente Fixada no Aparelho</h4>
              <p className="text-xs text-slate-400">
                Qualquer técnico ou o próprio cliente lê o QR Code e acessa o histórico de manutenções e o laudo
                ANVISA.
              </p>
              <div className="flex items-center gap-1 text-amber-400 text-xs pt-1">
                ⭐⭐⭐⭐⭐ <span className="text-slate-300 font-bold ml-1">Avaliação do Cliente: 5.0</span>
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-400">
            W.A. Climatização • Telefone & WhatsApp Comercial: <strong>(19) 97101-1131</strong> • Indaiatuba & Região
          </div>
        </div>
      ),
    },
  ];

  function speakText(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    setProgressPercent((currentScene / (scenes.length - 1)) * 100);
    if (voiceEnabled && isPlaying) {
      speakText(scenes[currentScene].voiceText);
    }
  }, [currentScene, voiceEnabled, isPlaying]);

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setTimeout(() => {
        if (currentScene < scenes.length - 1) {
          setCurrentScene((prev) => prev + 1);
        } else {
          setIsPlaying(false);
        }
      }, scenes[currentScene].duration * 1000);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, currentScene]);

  function togglePlay() {
    setIsPlaying(!isPlaying);
  }

  function handleNext() {
    if (currentScene < scenes.length - 1) {
      setCurrentScene(currentScene + 1);
    }
  }

  function handlePrev() {
    if (currentScene > 0) {
      setCurrentScene(currentScene - 1);
    }
  }

  function handleRestart() {
    setCurrentScene(0);
    setIsPlaying(true);
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-12">
      {/* Moldura de Vídeo Cinematográfico (16:9) */}
      <div className="relative bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden aspect-[16/9] flex flex-col justify-between">
        {/* Topbar do Vídeo */}
        <div className="relative z-20 flex items-center justify-between p-4 md:p-6 bg-gradient-to-b from-slate-950/90 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/20">
              ❄️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm md:text-base tracking-wider uppercase text-white">
                  W.A. Climatização
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  VÍDEO INSTITUCIONAL
                </span>
              </div>
              <span className="text-[11px] text-slate-400 block font-mono">
                {scenes[currentScene].badge}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 transition backdrop-blur-sm"
            >
              {voiceEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-cyan-400" /> Narração: Ligada
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-slate-400" /> Narração: Muda
                </>
              )}
            </button>
            <span className="px-3 py-1.5 rounded-xl text-xs font-mono bg-slate-950/70 border border-slate-800 text-slate-300">
              0{Math.floor((currentScene * 20) / 60)}:{(currentScene * 20) % 60 < 10 ? '0' : ''}
              {(currentScene * 20) % 60} / 02:20
            </span>
          </div>
        </div>

        {/* Palco da Cena */}
        <div className="relative z-10 flex-1 flex items-center justify-center p-6 md:p-8">
          {scenes[currentScene].render()}
        </div>

        {/* Controles do Player */}
        <div className="relative z-20 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent p-4 md:p-6 space-y-3">
          {/* Barra de Progresso */}
          <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center font-bold transition shadow-lg shadow-cyan-500/30 transform hover:scale-105"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-slate-950" /> : <Play className="w-5 h-5 fill-slate-950 ml-0.5" />}
              </button>
              <button
                onClick={handlePrev}
                disabled={currentScene === 0}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition text-xs font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Anterior
              </button>
              <button
                onClick={handleNext}
                disabled={currentScene === scenes.length - 1}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition text-xs font-semibold flex items-center gap-1"
              >
                Próxima <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Capítulos */}
            <div className="hidden sm:flex items-center gap-1.5">
              {scenes.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentScene(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                    currentScene === s.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {s.id + 1}
                </button>
              ))}
            </div>

            <button
              onClick={handleRestart}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-xs flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Repetir
            </button>
          </div>
        </div>
      </div>

      {/* Legenda Institucional */}
      <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-2xl flex items-start gap-3 shadow-lg">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
          💬
        </div>
        <div>
          <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider block mb-0.5">
            Narração Institucional (Apresentação ao Cliente)
          </span>
          <p className="text-sm text-slate-200 leading-relaxed font-sans">
            {scenes[currentScene].voiceText}
          </p>
        </div>
      </div>
    </div>
  );
}
