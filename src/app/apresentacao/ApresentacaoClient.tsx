'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Music,
  Sparkles,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

interface Scene {
  id: number;
  title: string;
  badge: string;
  duration: number;
  voiceText: string;
  imageSrc?: string;
  imageAlt?: string;
  tagline: string;
  renderCustom?: () => React.ReactNode;
}

export function ApresentacaoClient() {
  const [currentScene, setCurrentScene] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [activeVoiceName, setActiveVoiceName] = useState<string>('Voz Natural HD');
  const [progressPercent, setProgressPercent] = useState<number>(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const musicIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const scenes: Scene[] = [
    {
      id: 0,
      title: 'W.A. Climatização & Central Técnica',
      badge: 'Abertura Institucional • Tecnologia & Padrão Fabricante',
      duration: 20,
      voiceText:
        'Bem-vindo à W.A. Climatização. Nós não apenas instalamos e mantemos ar-condicionado. Nós transformamos o atendimento técnico em uma experiência digital, ágil e 100% auditável para a sua empresa.',
      tagline: 'Padrão Concessionária Daikin com Gestão em Campo 100% Digital',
      renderCustom: () => (
        <div className="max-w-2xl mx-auto space-y-4 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
            <Sparkles className="w-3.5 h-3.5" /> Tecnologia • Rastreabilidade • Padrão Fabricante Daikin
          </div>
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
            A Excelência Técnica que sua Empresa Merece.
          </h1>
          <p className="text-slate-300 text-xs sm:text-base leading-relaxed max-w-xl mx-auto">
            Esqueça atrasos, ordens de serviço no papel e orçamentos sem transparência. Veja a seguir o nosso software em ação no mundo real.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
              🏢 Clínicas & Empresas
            </span>
            <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-cyan-400">
              ❄️ Padrão Concessionária Daikin
            </span>
            <span className="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-emerald-400">
              📱 100% Digital & em Tempo Real
            </span>
          </div>
        </div>
      ),
    },
    {
      id: 1,
      title: 'Site Comercial Oficial: Entrada do Lead do Cliente',
      badge: 'Tela 1 • Formulário Comercial Real no Site Oficial',
      duration: 20,
      imageSrc: '/screenshots/1_site_cliente.png',
      imageAlt: 'Site Oficial da W.A. Climatização',
      tagline: '📍 Dra. Camila • Clínica Odonto Sorriso (Itaim Bibi)',
      voiceText:
        'Tudo começa no site oficial da W.A. Climatização. O cliente preenche o formulário informando sua empresa e necessidade. Nossa inteligência comercial captura os dados instantaneamente sem risco de perda de pedidos.',
    },
    {
      id: 2,
      title: 'Central Comercial: Gestão de Orçamentos com IA',
      badge: 'Tela 2 • Sistema Real de Orçamentos e Precificação',
      duration: 20,
      imageSrc: '/screenshots/2_orcamento.png',
      imageAlt: 'Gestão Real de Orçamentos',
      tagline: '💰 Total: R$ 997,50 com Desconto no PIX (Margem 54% protegida)',
      voiceText:
        'Na Central Técnica, o pedido da Dra. Camila já vira o Orçamento oficial número 42. Com tabela de serviços padronizada, materiais da van inclusos e margem de lucro protegida em 54 por cento.',
    },
    {
      id: 3,
      title: 'Proposta Comercial Digital com PIX Instantâneo',
      badge: 'Tela 3 • Visualização Real do Cliente no Smartphone',
      duration: 20,
      imageSrc: '/screenshots/3_proposta.png',
      imageAlt: 'Proposta Digital W.A. Climatização',
      tagline: '✓ Aprovado com 1 Toque pelo Cliente • Chave PIX Dinâmica',
      voiceText:
        'O cliente recebe a proposta digital no próprio celular com a marca oficial da W.A. Climatização. Ele aprova com apenas um clique e copia a chave PIX para garantir o desconto de 5 por cento.',
    },
    {
      id: 4,
      title: 'Central de Despacho & Ordens de Serviço em Campo',
      badge: 'Tela 4 • Painel de Controle de Ordens de Serviço e Equipes',
      duration: 20,
      imageSrc: '/screenshots/4_ordens_servico.png',
      imageAlt: 'Central de Ordens de Serviço',
      tagline: '🚐 Técnico: Carlos Silva (Van 02) • OS-2026-089 Em Andamento',
      voiceText:
        'Assim que a proposta é aceita, ela se torna automaticamente a Ordem de Serviço número 89. Nossa Central escala o Técnico Carlos Silva na Van zero dois com peças e ferramentas prontas.',
    },
    {
      id: 5,
      title: 'Acompanhamento em Tempo Real para o Cliente',
      badge: 'Tela 5 • Portal do Cliente com Linha do Tempo e Check-in',
      duration: 20,
      imageSrc: '/screenshots/5_rastreio.png',
      imageAlt: 'Portal de Acompanhamento ao Vivo',
      tagline: '● Atendimento ao Vivo • Check-in GPS validado com precisão',
      voiceText:
        'Pelo WhatsApp, o cliente recebe um link para acompanhar tudo ao vivo: o deslocamento da van, o check-in por geolocalização e as etapas do serviço até a emissão do laudo técnico.',
    },
    {
      id: 6,
      title: 'Estoque Móvel Auditável: Galpão Central vs. Van',
      badge: 'Tela 6 • Baixa Automática de Peças e Insumos',
      duration: 20,
      imageSrc: '/screenshots/6_estoque.png',
      imageAlt: 'Gestão de Estoque Auditável',
      tagline: '📦 Saldo Auditado: Galpão (492) / Van do Técnico (96)',
      voiceText:
        'A garantia de gestão perfeita: cada metro de tubo de cobre e grama de gás refrigerante utilizado é baixado na hora do estoque da van. Zero desperdício e inventário sempre conciliado com a nota fiscal.',
    },
  ];

  // Trilha Sonora Corporativa via Web Audio API
  function initAudio() {
    if (!audioCtxRef.current && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
  }

  function playSoftChord(freqs: number[], duration = 3.5) {
    if (!musicEnabled || !audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') ctx.resume();

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.04, now);
    masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    masterGain.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(masterGain);
      osc.start(now);
      osc.stop(now + duration);
    });
  }

  function startBackgroundMusic() {
    initAudio();
    const chords = [
      [261.63, 329.63, 392.0, 493.88], // C maj7
      [220.0, 261.63, 329.63, 392.0], // A min7
      [174.61, 220.0, 261.63, 329.63], // F maj7
      [196.0, 246.94, 293.66, 349.23], // G7
    ];
    let chordIndex = 0;
    if (musicIntervalRef.current) clearInterval(musicIntervalRef.current);
    playSoftChord(chords[0]);
    musicIntervalRef.current = setInterval(() => {
      if (!musicEnabled || !isPlaying) return;
      chordIndex = (chordIndex + 1) % chords.length;
      playSoftChord(chords[chordIndex]);
    }, 4000);
  }

  function stopBackgroundMusic() {
    if (musicIntervalRef.current) clearInterval(musicIntervalRef.current);
  }

  // Motor de Voz Natural Humana
  function getBestNaturalVoice(): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const naturalVoices = voices.filter(
      (v) =>
        v.lang.startsWith('pt') &&
        (v.name.includes('Natural') ||
          v.name.includes('Online') ||
          v.name.includes('Neural') ||
          v.name.includes('Francisca') ||
          v.name.includes('Antonio') ||
          v.name.includes('Google'))
    );
    if (naturalVoices.length > 0) return naturalVoices[0];

    const ptBr = voices.filter((v) => v.lang === 'pt-BR');
    if (ptBr.length > 0) return ptBr[0];

    const anyPt = voices.filter((v) => v.lang.startsWith('pt'));
    if (anyPt.length > 0) return anyPt[0];

    return voices[0];
  }

  function speakHumanVoice(text: string) {
    if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const chosen = getBestNaturalVoice();
    if (chosen) {
      utterance.voice = chosen;
      setActiveVoiceName(chosen.name.replace('Microsoft ', '').replace('Online (Natural) - Portuguese (Brazil)', 'Natural HD'));
    }

    utterance.lang = 'pt-BR';
    utterance.rate = 0.94; // Cadência humana pausada e firme
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  }

  useEffect(() => {
    setProgressPercent((currentScene / (scenes.length - 1)) * 100);
    if (voiceEnabled && isPlaying) {
      speakHumanVoice(scenes[currentScene].voiceText);
    }
  }, [currentScene, voiceEnabled, isPlaying]);

  useEffect(() => {
    if (isPlaying) {
      startBackgroundMusic();
      timerRef.current = setTimeout(() => {
        if (currentScene < scenes.length - 1) {
          setCurrentScene((prev) => prev + 1);
        } else {
          setIsPlaying(false);
          stopBackgroundMusic();
        }
      }, scenes[currentScene].duration * 1000);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopBackgroundMusic();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      stopBackgroundMusic();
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

  const s = scenes[currentScene];

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-12">
      {/* Moldura de Vídeo Cinematográfica 16:9 */}
      <div className="relative bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden min-h-[420px] sm:aspect-[16/9] flex flex-col justify-between">
        
        {/* Topbar do Vídeo */}
        <div className="relative z-20 flex items-center justify-between p-3 sm:p-5 bg-gradient-to-b from-slate-950/95 via-slate-950/70 to-transparent">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold shadow-lg shadow-cyan-500/20">
              ❄️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xs sm:text-sm tracking-wider uppercase text-white">
                  W.A. Climatização
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  TELAS REAIS DO SISTEMA
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block font-mono">
                Cena {currentScene + 1} de {scenes.length} • {s.badge}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setMusicEnabled(!musicEnabled)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition"
            >
              <Music className={`w-3.5 h-3.5 ${musicEnabled ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span className="hidden sm:inline">{musicEnabled ? 'Trilha Sonora' : 'Sem Trilha'}</span>
            </button>

            <button
              onClick={() => setVoiceEnabled(!voiceEnabled)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 transition"
            >
              {voiceEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" /> Voz: Natural HD
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" /> Voz: Muda
                </>
              )}
            </button>

            <span className="px-2.5 py-1 rounded-xl text-[11px] font-mono bg-slate-900 border border-slate-800 text-slate-300">
              0{Math.floor((currentScene * 20) / 60)}:{(currentScene * 20) % 60 < 10 ? '0' : ''}
              {(currentScene * 20) % 60} / 02:20
            </span>
          </div>
        </div>

        {/* Palco da Cena Real */}
        <div className="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
          {s.renderCustom ? (
            s.renderCustom()
          ) : (
            <div className="w-full max-w-3xl mx-auto">
              <div className="rounded-2xl border border-slate-700/80 shadow-2xl overflow-hidden bg-slate-950">
                <div className="bg-slate-900 px-3 py-1.5 flex items-center gap-1.5 border-b border-slate-800">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-[10px] text-slate-400 ml-2 font-mono">{s.title}</span>
                </div>
                <div className="relative overflow-hidden max-h-[290px] sm:max-h-[350px]">
                  {s.imageSrc && (
                    <img
                      src={s.imageSrc}
                      alt={s.imageAlt || s.title}
                      className="w-full h-auto object-cover transform hover:scale-105 transition duration-700"
                    />
                  )}
                  <div className="absolute bottom-2 left-2 bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-cyan-500/40 text-[11px] text-cyan-300 font-semibold shadow-lg">
                    {s.tagline}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Controles do Player */}
        <div className="relative z-20 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent p-3 sm:p-5 space-y-2.5">
          {/* Barra de Progresso */}
          <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center font-bold transition shadow-lg shadow-cyan-500/30 transform hover:scale-105"
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-slate-950" /> : <Play className="w-5 h-5 fill-slate-950 ml-0.5" />}
              </button>
              <button
                onClick={handlePrev}
                disabled={currentScene === 0}
                className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition text-[11px] font-semibold flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Anterior
              </button>
              <button
                onClick={handleNext}
                disabled={currentScene === scenes.length - 1}
                className="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition text-[11px] font-semibold flex items-center gap-1"
              >
                Próxima <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Capítulos */}
            <div className="hidden md:flex items-center gap-1">
              {scenes.map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setCurrentScene(sc.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition ${
                    currentScene === sc.id
                      ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  {sc.id + 1}
                </button>
              ))}
            </div>

            <button
              onClick={handleRestart}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-[11px] flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Repetir
            </button>
          </div>
        </div>
      </div>

      {/* Caixa de Narração com Indicador de Voz Humana */}
      <div className="p-3.5 sm:p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-start gap-3 shadow-lg">
        <div className="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
          💬
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-0.5">
            <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
              Narração Institucional para Apresentação ao Cliente
            </span>
            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {activeVoiceName}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
            {s.voiceText}
          </p>
        </div>
      </div>
    </div>
  );
}
