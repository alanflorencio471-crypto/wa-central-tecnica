import fs from 'fs';
import path from 'path';

const SCREENSHOTS_DIR = 'C:\\Projetos\\WAArcondicionado\\screenshots';

function getBase64(filename) {
  const file = path.join(SCREENSHOTS_DIR, filename);
  return 'data:image/png;base64,' + fs.readFileSync(file).toString('base64');
}

console.log('📦 Carregando screenshots reais...');
const b64_1 = getBase64('1_site_cliente.png');
const b64_2 = getBase64('2_orcamento.png');
const b64_3 = getBase64('3_proposta.png');
const b64_4 = getBase64('4_ordens_servico.png');
const b64_5 = getBase64('5_rastreio.png');
const b64_6 = getBase64('6_estoque.png');

console.log('✨ Gerando templates com imagens reais e motor de voz neural humanizada...');

function generateHTML(imgPrefix, isBase64 = false) {
  const img1 = isBase64 ? b64_1 : `${imgPrefix}/1_site_cliente.png`;
  const img2 = isBase64 ? b64_2 : `${imgPrefix}/2_orcamento.png`;
  const img3 = isBase64 ? b64_3 : `${imgPrefix}/3_proposta.png`;
  const img4 = isBase64 ? b64_4 : `${imgPrefix}/4_ordens_servico.png`;
  const img5 = isBase64 ? b64_5 : `${imgPrefix}/5_rastreio.png`;
  const img6 = isBase64 ? b64_6 : `${imgPrefix}/6_estoque.png`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Vídeo Institucional com Telas Reais | W.A. Climatização</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    @keyframes kenburns {
      0% { transform: scale(1) translateY(0); }
      50% { transform: scale(1.04) translateY(-1%); }
      100% { transform: scale(1) translateY(0); }
    }
    @keyframes glowPulse {
      0%, 100% { opacity: 0.3; transform: scale(1); }
      50% { opacity: 0.7; transform: scale(1.05); }
    }
    .ken-burns { animation: kenburns 16s ease-in-out infinite; }
    .glow-pulse { animation: glowPulse 5s ease-in-out infinite; }
    /* Mockup de Laptop / Tela do Sistema */
    .laptop-frame {
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 40px rgba(56, 189, 248, 0.15);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 14px;
      overflow: hidden;
      background: #020617;
    }
    .laptop-header {
      background: #0f172a;
      padding: 6px 12px;
      display: flex;
      align-items: center;
      gap: 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .dot { width: 8px; height: 8px; rounded-full; border-radius: 9999px; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 font-sans antialiased overflow-x-hidden selection:bg-cyan-500 selection:text-white">

  <div class="max-w-5xl mx-auto p-3 sm:p-5 my-2">
    
    <!-- Player de Vídeo Institucional 16:9 -->
    <div class="relative bg-slate-950 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden aspect-[16/9] flex flex-col justify-between group">
      
      <!-- Fundo Luminoso com Efeito Neon -->
      <div class="absolute -top-32 -left-32 w-96 h-96 bg-cyan-600/20 rounded-full blur-3xl pointer-events-none glow-pulse"></div>
      <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none glow-pulse"></div>

      <!-- Topbar do Vídeo -->
      <div class="relative z-20 flex items-center justify-between p-3 sm:p-5 bg-gradient-to-b from-slate-950/95 via-slate-950/70 to-transparent">
        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 text-white font-bold text-base shrink-0">
            ❄️
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-black text-xs sm:text-sm tracking-wider uppercase text-white">W.A. Climatização</span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                TELAS REAIS DO SISTEMA
              </span>
            </div>
            <span id="sceneBadgeText" class="text-[10px] text-slate-400 block font-mono">
              Cena 1 de 7 • Apresentação Institucional
            </span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <!-- Seletor de Áudio / Música -->
          <button id="btnMusicToggle" onclick="toggleMusic()" class="flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 transition" title="Trilha Sonora Corporativa">
            <span id="musicIcon">🎵</span>
            <span id="musicText" class="hidden sm:inline">Trilha Sonora</span>
          </button>

          <!-- Seletor de Voz Natural -->
          <button id="btnVoiceToggle" onclick="toggleVoice()" class="flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-semibold bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 transition">
            <span id="voiceIcon">🎙️</span>
            <span id="voiceText">Voz: Natural HD</span>
          </button>

          <span id="timeDisplay" class="px-2.5 py-1 rounded-xl text-[11px] font-mono bg-slate-900 border border-slate-800 text-slate-300">
            00:00 / 02:20
          </span>
        </div>
      </div>

      <!-- Palco Central: Exibição da Tela Real com Efeito Vídeo -->
      <div id="sceneContainer" class="relative z-10 flex-1 flex items-center justify-center p-3 sm:p-6 overflow-hidden">
        <!-- Injetado dinamicamente via JS -->
      </div>

      <!-- Barra de Controle Inferior (Player de Vídeo) -->
      <div class="relative z-20 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent p-3 sm:p-5 space-y-2.5">
        
        <!-- Barra de Progresso do Vídeo -->
        <div class="relative w-full h-2 bg-slate-800/90 rounded-full cursor-pointer overflow-hidden group/bar" onclick="seekVideo(event)">
          <div id="progressBar" class="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-500 via-sky-400 to-emerald-400 rounded-full transition-all duration-300 ease-out" style="width: 0%"></div>
        </div>

        <!-- Controles: Play, Cenas e Navegação -->
        <div class="flex items-center justify-between gap-2 sm:gap-4">
          <div class="flex items-center gap-2">
            <button id="btnPlayPause" onclick="togglePlay()" class="w-10 h-10 rounded-2xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 flex items-center justify-center font-bold transition shadow-lg shadow-cyan-500/30 transform hover:scale-105 shrink-0">
              ▶
            </button>
            <button onclick="prevScene()" class="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-[11px] font-semibold flex items-center gap-1">
              ⏮ Anterior
            </button>
            <button onclick="nextScene()" class="px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-[11px] font-semibold flex items-center gap-1">
              Próxima ⏭
            </button>
          </div>

          <!-- Marcadores de Capítulos das Telas Reais -->
          <div class="hidden md:flex items-center gap-1">
            <button onclick="goToScene(0)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="0">1. Abertura</button>
            <button onclick="goToScene(1)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="1">2. Site Cliente</button>
            <button onclick="goToScene(2)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="2">3. Orçamentos</button>
            <button onclick="goToScene(3)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="3">4. Proposta PIX</button>
            <button onclick="goToScene(4)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="4">5. Despacho OS</button>
            <button onclick="goToScene(5)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="5">6. Rastreio</button>
            <button onclick="goToScene(6)" class="scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition" data-scene="6">7. Estoque</button>
          </div>

          <div class="flex items-center gap-1.5">
            <button onclick="restartVideo()" class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-[11px]" title="Reiniciar Vídeo">
              🔄 Repetir
            </button>
          </div>
        </div>

      </div>

    </div>

    <!-- Caixa de Narração com Indicador de Voz Humana -->
    <div class="mt-3.5 p-3.5 sm:p-4 bg-slate-900/90 border border-slate-800 rounded-2xl flex items-start gap-3 shadow-lg">
      <div class="w-8 h-8 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
        💬
      </div>
      <div class="flex-1">
        <div class="flex items-center justify-between mb-0.5">
          <span class="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
            Narração Institucional para Apresentação ao Cliente
          </span>
          <span id="voiceBadge" class="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            Voz Humana Ativa
          </span>
        </div>
        <p id="subtitles" class="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
          Clique no botão Play ▶ para iniciar a apresentação institucional em vídeo com as telas reais e narração.
        </p>
      </div>
    </div>

  </div>

  <script>
    // Imagens reais em alta resolução
    const IMAGES = {
      site: "${img1}",
      orcamento: "${img2}",
      proposta: "${img3}",
      ordens: "${img4}",
      rastreio: "${img5}",
      estoque: "${img6}"
    };

    const SCENES = [
      {
        id: 0,
        title: "W.A. Climatização & Central Técnica",
        badge: "Abertura Institucional • Tecnologia & Padrão Fabricante",
        duration: 20,
        voice: "Bem-vindo à W.A. Climatização. Nós não apenas instalamos e mantemos ar-condicionado. Nós transformamos o atendimento técnico em uma experiência digital, ágil e 100% auditável para a sua empresa.",
        html: \`
          <div class="max-w-2xl mx-auto space-y-4 text-center">
            <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              ⚡ Tecnologia • Rastreabilidade • Padrão Fabricante Daikin
            </div>
            <h1 class="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight">
              A Excelência Técnica que sua Empresa Merece.
            </h1>
            <p class="text-slate-300 text-xs sm:text-base leading-relaxed max-w-xl mx-auto">
              Esqueça atrasos, ordens de serviço no papel e orçamentos sem transparência. Veja a seguir o nosso software em ação no mundo real.
            </p>
            <div class="pt-2 flex flex-wrap justify-center gap-2">
              <span class="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">🏢 Clínicas & Empresas</span>
              <span class="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-cyan-400">❄️ Padrão Concessionária Daikin</span>
              <span class="px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-xs text-emerald-400">📱 100% Digital & em Tempo Real</span>
            </div>
          </div>
        \`
      },
      {
        id: 1,
        title: "Site Comercial Oficial: Entrada do Lead do Cliente",
        badge: "Tela 1 • Formulário Comercial Real no Site Oficial",
        duration: 20,
        voice: "Tudo começa no site oficial da W.A. Climatização. O cliente preenche o formulário informando sua empresa e necessidade. Nossa inteligência comercial captura os dados instantaneamente sem risco de perda de pedidos.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">http://wa-arcondicionado.com.br — Formulário Oficial</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.site}" class="w-full h-auto object-cover ken-burns" alt="Site Oficial do Cliente" />
                <div class="absolute bottom-2 left-2 bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-cyan-500/40 text-[11px] text-cyan-300 font-semibold shadow-lg">
                  📍 Dra. Camila • Clínica Odonto Sorriso (Itaim Bibi)
                </div>
              </div>
            </div>
          </div>
        \`
      },
      {
        id: 2,
        title: "Central Comercial: Gestão de Orçamentos com IA",
        badge: "Tela 2 • Sistema Real de Orçamentos e Precificação",
        duration: 20,
        voice: "Na Central Técnica, o pedido da Dra. Camila já vira o Orçamento oficial número 42. Com tabela de serviços padronizada, materiais da van inclusos e margem de lucro protegida em 54 por cento.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">Central W.A. • Gestão de Orçamentos (#ORC-2026-042)</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.orcamento}" class="w-full h-auto object-cover ken-burns" alt="Tela Real de Orçamentos" />
                <div class="absolute bottom-2 right-2 bg-emerald-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-emerald-500/40 text-[11px] text-emerald-300 font-bold shadow-lg">
                  💰 Total: R$ 997,50 com Desconto no PIX
                </div>
              </div>
            </div>
          </div>
        \`
      },
      {
        id: 3,
        title: "Proposta Comercial Digital com PIX Instantâneo",
        badge: "Tela 3 • Visualização Real do Cliente no Smartphone",
        duration: 20,
        voice: "O cliente recebe a proposta digital no próprio celular com a marca oficial da W.A. Climatização. Ele aprova com apenas um clique e copia a chave PIX para garantir o desconto de 5 por cento.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">Proposta Digital • W.A. Climatização</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.proposta}" class="w-full h-auto object-cover ken-burns" alt="Proposta Digital do Cliente" />
                <div class="absolute top-3 right-3 bg-emerald-500/90 text-slate-950 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg">
                  ✓ Aprovado pelo Cliente
                </div>
              </div>
            </div>
          </div>
        \`
      },
      {
        id: 4,
        title: "Central de Despacho & Ordens de Serviço em Campo",
        badge: "Tela 4 • Painel de Controle de Ordens de Serviço e Equipes",
        duration: 20,
        voice: "Assim que a proposta é aceita, ela se torna automaticamente a Ordem de Serviço número 89. Nossa Central escala o Técnico Carlos Silva na Van zero dois com peças e ferramentas prontas.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">Central de Ordens de Serviço • OS-2026-089</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.ordens}" class="w-full h-auto object-cover ken-burns" alt="Ordens de Serviço em Campo" />
                <div class="absolute bottom-2 left-2 bg-slate-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-cyan-500/40 text-[11px] text-cyan-300 font-semibold shadow-lg">
                  🚐 Técnico: Carlos Silva (Van 02) • Em Andamento
                </div>
              </div>
            </div>
          </div>
        \`
      },
      {
        id: 5,
        title: "Acompanhamento em Tempo Real para o Cliente",
        badge: "Tela 5 • Portal do Cliente com Linha do Tempo e Check-in",
        duration: 20,
        voice: "Pelo WhatsApp, o cliente recebe um link para acompanhar tudo ao vivo: o deslocamento da van, o check-in por geolocalização e as etapas do serviço até a emissão do laudo técnico.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">Portal do Cliente • Acompanhamento em Tempo Real</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.rastreio}" class="w-full h-auto object-cover ken-burns" alt="Rastreamento do Cliente" />
                <div class="absolute top-3 right-3 bg-cyan-500/90 text-slate-950 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-lg">
                  ● Atendimento ao Vivo
                </div>
              </div>
            </div>
          </div>
        \`
      },
      {
        id: 6,
        title: "Estoque Móvel Auditável: Galpão Central vs. Van",
        badge: "Tela 6 • Baixa Automática de Peças e Insumos",
        duration: 20,
        voice: "A garantia de gestão perfeita: cada metro de tubo de cobre e grama de gás refrigerante utilizado é baixado na hora do estoque da van. Zero desperdício e inventário sempre conciliado com a nota fiscal.",
        html: \`
          <div class="w-full max-w-3xl mx-auto">
            <div class="laptop-frame">
              <div class="laptop-header">
                <span class="dot bg-rose-500"></span>
                <span class="dot bg-amber-500"></span>
                <span class="dot bg-emerald-500"></span>
                <span class="text-[10px] text-slate-400 ml-2 font-mono">Módulo de Estoque Auditável • Galpão vs. Vans</span>
              </div>
              <div class="relative overflow-hidden max-h-[300px] sm:max-h-[360px]">
                <img src="\${IMAGES.estoque}" class="w-full h-auto object-cover ken-burns" alt="Tela Real de Estoque" />
                <div class="absolute bottom-2 right-2 bg-emerald-950/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-emerald-500/40 text-[11px] text-emerald-300 font-bold shadow-lg">
                  📦 Saldo Auditado: Galpão (492) / Van (96)
                </div>
              </div>
            </div>
          </div>
        \`
      }
    ];

    let currentSceneIndex = 0;
    let isPlaying = false;
    let voiceEnabled = true;
    let musicEnabled = true;
    let sceneTimer = null;
    let audioCtx = null;
    let musicInterval = null;

    // Motor de Síntese Musical Corporativa Suave (Web Audio API)
    function initMusic() {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
    }

    function playSoftChord(freqs, duration = 3.5) {
      if (!musicEnabled || !audioCtx) return;
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const now = audioCtx.currentTime;
      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.04, now);
      masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      masterGain.connect(audioCtx.destination);

      freqs.forEach(f => {
        const osc = audioCtx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.connect(masterGain);
        osc.start(now);
        osc.stop(now + duration);
      });
    }

    function startBackgroundMusic() {
      initMusic();
      const chords = [
        [261.63, 329.63, 392.00, 493.88], // C maj7
        [220.00, 261.63, 329.63, 392.00], // A min7
        [174.61, 220.00, 261.63, 329.63], // F maj7
        [196.00, 246.94, 293.66, 349.23], // G7
      ];
      let chordIndex = 0;
      if (musicInterval) clearInterval(musicInterval);
      playSoftChord(chords[0]);
      musicInterval = setInterval(() => {
        if (!musicEnabled || !isPlaying) return;
        chordIndex = (chordIndex + 1) % chords.length;
        playSoftChord(chords[chordIndex]);
      }, 4000);
    }

    function stopBackgroundMusic() {
      if (musicInterval) clearInterval(musicInterval);
    }

    // Seletor Inteligente de Voz Natural Humanizada
    function getBestNaturalVoice() {
      if (!('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices();
      if (!voices || voices.length === 0) return null;

      // 1. Vozes Neurais / Naturais em Português do Brasil (Edge / Chrome)
      const naturalVoices = voices.filter(v => v.lang.startsWith('pt') && (
        v.name.includes('Natural') || v.name.includes('Online') || v.name.includes('Neural') || v.name.includes('Francisca') || v.name.includes('Antonio') || v.name.includes('Google')
      ));
      if (naturalVoices.length > 0) return naturalVoices[0];

      // 2. Qualquer voz pt-BR
      const ptBr = voices.filter(v => v.lang === 'pt-BR');
      if (ptBr.length > 0) return ptBr[0];

      // 3. Qualquer voz pt
      const anyPt = voices.filter(v => v.lang.startsWith('pt'));
      if (anyPt.length > 0) return anyPt[0];

      return voices[0];
    }

    function speakHumanVoice(text) {
      if (!voiceEnabled || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      const chosenVoice = getBestNaturalVoice();
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        document.getElementById('voiceBadge').textContent = 'Voz: ' + chosenVoice.name.replace('Microsoft ', '').replace('Online (Natural) - Portuguese (Brazil)', 'Natural HD');
      }

      utterance.lang = 'pt-BR';
      utterance.rate = 0.94; // Cadência humana pausada e firme
      utterance.pitch = 1.0; // Tom natural
      utterance.volume = 1.0;

      window.speechSynthesis.speak(utterance);
    }

    function renderScene(index) {
      currentSceneIndex = index;
      const scene = SCENES[index];
      const container = document.getElementById('sceneContainer');
      const subtitles = document.getElementById('subtitles');
      const badgeText = document.getElementById('sceneBadgeText');

      container.innerHTML = scene.html;
      subtitles.textContent = scene.voice;
      badgeText.textContent = 'Cena ' + (index + 1) + ' de 7 • ' + scene.badge;

      // Atualiza botões de capítulo
      document.querySelectorAll('.scene-tab').forEach((tab, i) => {
        if (i === index) {
          tab.className = "scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition bg-cyan-500 text-slate-950 border-cyan-400 shadow-sm";
        } else if (i < index) {
          tab.className = "scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition bg-slate-800 text-slate-300 border-slate-700";
        } else {
          tab.className = "scene-tab px-2 py-1 rounded-lg text-[10px] font-semibold border transition bg-slate-900/60 text-slate-500 border-slate-800";
        }
      });

      // Atualiza barra de progresso
      const percent = (index / (SCENES.length - 1)) * 100;
      document.getElementById('progressBar').style.width = percent + '%';

      // Atualiza temporizador
      const currentSeconds = index * 20;
      const min = String(Math.floor(currentSeconds / 60)).padStart(2, '0');
      const sec = String(currentSeconds % 60).padStart(2, '0');
      document.getElementById('timeDisplay').textContent = min + ':' + sec + ' / 02:20';

      if (isPlaying) {
        speakHumanVoice(scene.voice);
      }
    }

    function togglePlay() {
      isPlaying = !isPlaying;
      const btn = document.getElementById('btnPlayPause');
      if (isPlaying) {
        btn.textContent = "⏸";
        btn.title = "Pausar Vídeo";
        startBackgroundMusic();
        startScenePlayback();
      } else {
        btn.textContent = "▶";
        btn.title = "Reproduzir Vídeo";
        stopScenePlayback();
        stopBackgroundMusic();
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      }
    }

    function startScenePlayback() {
      stopScenePlayback();
      speakHumanVoice(SCENES[currentSceneIndex].voice);
      sceneTimer = setTimeout(() => {
        if (currentSceneIndex < SCENES.length - 1) {
          currentSceneIndex++;
          renderScene(currentSceneIndex);
          if (isPlaying) startScenePlayback();
        } else {
          isPlaying = false;
          document.getElementById('btnPlayPause').textContent = "▶";
          stopScenePlayback();
          stopBackgroundMusic();
        }
      }, SCENES[currentSceneIndex].duration * 1000);
    }

    function stopScenePlayback() {
      if (sceneTimer) clearTimeout(sceneTimer);
    }

    function nextScene() {
      if (currentSceneIndex < SCENES.length - 1) {
        currentSceneIndex++;
        renderScene(currentSceneIndex);
        if (isPlaying) startScenePlayback();
      }
    }

    function prevScene() {
      if (currentSceneIndex > 0) {
        currentSceneIndex--;
        renderScene(currentSceneIndex);
        if (isPlaying) startScenePlayback();
      }
    }

    function goToScene(index) {
      renderScene(index);
      if (isPlaying) startScenePlayback();
    }

    function restartVideo() {
      stopScenePlayback();
      currentSceneIndex = 0;
      renderScene(0);
      if (isPlaying) startScenePlayback();
    }

    function toggleVoice() {
      voiceEnabled = !voiceEnabled;
      const text = document.getElementById('voiceText');
      if (voiceEnabled) {
        text.textContent = "Voz: Natural HD";
        if (isPlaying) speakHumanVoice(SCENES[currentSceneIndex].voice);
      } else {
        text.textContent = "Voz: Desligada";
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      }
    }

    function toggleMusic() {
      musicEnabled = !musicEnabled;
      const text = document.getElementById('musicText');
      if (musicEnabled) {
        text.textContent = "Trilha Sonora";
        if (isPlaying) startBackgroundMusic();
      } else {
        text.textContent = "Sem Trilha";
        stopBackgroundMusic();
      }
    }

    function seekVideo(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percent = clickX / rect.width;
      const targetIndex = Math.min(SCENES.length - 1, Math.max(0, Math.floor(percent * SCENES.length)));
      goToScene(targetIndex);
    }

    // Inicialização ao carregar vozes
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        const v = getBestNaturalVoice();
        if (v) {
          document.getElementById('voiceBadge').textContent = 'Voz: ' + v.name.replace('Microsoft ', '').replace('Online (Natural) - Portuguese (Brazil)', 'Natural HD');
        }
      };
    }

    renderScene(0);
  </script>
</body>
</html>`;
}

// 1. Escreve a apresentacao_institucional.html no diretório de artefatos com imagens Base64
console.log('1. Gerando artefato completo apresentacao_institucional.html (Base64)...');
const artifactHtml = generateHTML('', true);
fs.writeFileSync('C:\\Users\\Visitante\\.gemini\\antigravity\\brain\\71e498e2-843e-42aa-b241-94bbb8b113cc\\apresentacao_institucional.html', artifactHtml);

// 2. Escreve a apresentacao.html no site estático (porta 5000) usando /screenshots
console.log('2. Gerando C:\\Projetos\\WAArcondicionado\\apresentacao.html...');
const staticHtml = generateHTML('screenshots', false);
fs.writeFileSync('C:\\Projetos\\WAArcondicionado\\apresentacao.html', staticHtml);

console.log('🎉 Geração concluída com sucesso!');
