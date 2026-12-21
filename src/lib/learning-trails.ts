// =============================================================================
// NÚCLEO PEDAGÓGICO: TRILHAS DE APRENDIZAGEM (BASE MISSÃO EVA)
// Compartilhado pelos templates Reforço Escolar (educacao) e Psicóloga (saude_estetica)
// =============================================================================

export type LearningFormat = 'micropassos' | 'visual' | 'narrativa' | 'auditivo';
export type DifficultyLevel = 'iniciante' | 'intermediario' | 'avancado';
export type TrailStage = 'aula' | 'casa';
export type ParentTag = 'foco_fluido' | 'precisou_ajuda' | 'dispersou';
export type ChildFeeling = 'gostei' | 'mais_ou_menos' | 'cansou';
export type TimeOfDay = 'manha' | 'tarde' | 'noite';
export type SpeechRate = 0.85 | 1 | 1.15;

export interface VisualSchemaItem {
  emoji: string;
  label: string;
  highlight?: boolean;
}

export interface VisualSchema {
  title?: string;
  items: VisualSchemaItem[];
}

export interface VisualGridItem {
  id: string;
  emoji: string;
  label: string;
  isTarget?: boolean;
}

export interface SequenceItem {
  id: string;
  emoji: string;
  label: string;
}

export interface MissionStep {
  id: string;
  kind?: 'choice' | 'visual_grid' | 'sequence';
  prompt: string;
  contextText?: string;
  highlightWord?: string;
  visualSchema?: VisualSchema;
  options?: string[];
  correctIndex?: number;
  gridItems?: VisualGridItem[];
  sequenceItems?: SequenceItem[];
  correctOrder?: string[];
  hint: string;
  explanation: string;
}

export interface Mission {
  id: string;
  title: string;
  subject: string;
  format: LearningFormat;
  estimatedMinutes: number;
  badgeIcon: string;
  badgeName: string;
  description: string;
  difficultyLevel?: DifficultyLevel;
  moduleLabel?: string;
  cognitiveDomain?: string;
  scientificBasis?: string;
  schoolTransferTip?: string;
  steps: MissionStep[];
  homeSteps?: MissionStep[];
  homeTitle?: string;
  homeParentGoal?: string;
  isReview?: boolean;
  sourceMissionId?: string;
  scheduledFor?: string;
  completedClassAt?: string;
  completedHomeAt?: string;
  completedAt?: string;
}

export interface StepTelemetry {
  id: string;
  stepId: string;
  missionId: string;
  missionTitle: string;
  format: LearningFormat;
  stage?: TrailStage;
  isReview: boolean;
  timestamp: string;
  firstAttemptCorrect: boolean;
  attempts: number;
  timeToFirstActionMs: number;
  durationMs: number;
  isFastGuess: boolean;
  hintUsed: boolean;
  audioReplays: number;
  optionChanges: number;
  parentTags: ParentTag[];
}

export interface SessionCheckIn {
  id: string;
  missionId: string;
  missionTitle: string;
  format: LearningFormat;
  stage?: TrailStage;
  isReview: boolean;
  timestamp: string;
  childFeeling?: ChildFeeling;
  parentTags: ParentTag[];
  timeOfDay?: TimeOfDay;
  parentNote?: string;
}

export interface EarnedBadge {
  id: string;
  missionId: string;
  stage?: TrailStage;
  name: string;
  icon: string;
  format: LearningFormat;
  earnedAt: string;
}

export const FORMAT_META: Record<
  LearningFormat,
  {
    label: string;
    shortDesc: string;
    trickTitle: string;
    trickDescription: string;
    homeTip: string;
    emoji: string;
    bgCard: string;
    border: string;
    badgeBg: string;
    textAccent: string;
    buttonBg: string;
  }
> = {
  micropassos: {
    label: 'Micropassos',
    shortDesc: 'Um passo curto por vez, com exemplo calmo antes do desafio.',
    trickTitle: 'Truque dos Pedacinhos',
    trickDescription:
      'Quando um problema parece grande, a gente olha um exemplo curtinho e resolve um pedaço de cada vez.',
    homeTip:
      'Na lição de casa, cubra o resto da folha com um papel em branco e façam 1 exemplo resolvido juntos antes de tentar sozinha.',
    emoji: '🪜',
    bgCard: 'bg-sky-50/70',
    border: 'border-sky-200',
    badgeBg: 'bg-sky-100 text-sky-800',
    textAccent: 'text-sky-800',
    buttonBg: 'bg-sky-600 hover:bg-sky-700 text-white',
  },
  visual: {
    label: 'Visual',
    shortDesc: 'Esquemas claros, agrupamentos e associações com ícones.',
    trickTitle: 'Truque do Mapa Visual',
    trickDescription:
      'Usar desenhos, cores e grupos ajuda o cérebro a enxergar a resposta mais rápido sem se perder no texto.',
    homeTip:
      'Na lição de casa, incentive a grifar palavras-chave com marca-texto, desenhar esquemas ou usar objetos para contar e comparar.',
    emoji: '🎨',
    bgCard: 'bg-emerald-50/70',
    border: 'border-emerald-200',
    badgeBg: 'bg-emerald-100 text-emerald-800',
    textAccent: 'text-emerald-800',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  },
  narrativa: {
    label: 'Narrativa',
    shortDesc: 'Mini-histórias envolventes com descobertas e decisões.',
    trickTitle: 'Truque da História',
    trickDescription:
      'Transformar a matéria em uma pequena história com personagens faz o cérebro lembrar com muito mais facilidade.',
    homeTip:
      'Na lição de casa, transformem contas ou textos em mini-histórias com personagens favoritos e peçam para recontar o que entendeu.',
    emoji: '📖',
    bgCard: 'bg-amber-50/70',
    border: 'border-amber-200',
    badgeBg: 'bg-amber-100 text-amber-800',
    textAccent: 'text-amber-800',
    buttonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  auditivo: {
    label: 'Auditivo',
    shortDesc: 'Escuta guiada em voz alta com controle de velocidade.',
    trickTitle: 'Truque do Ouvido Atento',
    trickDescription:
      'Ouvir o enunciado com calma (e repetir na cabeça) ajuda a não pular palavras importantes.',
    homeTip:
      'Na lição de casa, leia o enunciado em voz alta juntos ou peça para ler em voz baixa para si mesma antes de responder.',
    emoji: '🎧',
    bgCard: 'bg-violet-50/70',
    border: 'border-violet-200',
    badgeBg: 'bg-violet-100 text-violet-800',
    textAccent: 'text-violet-800',
    buttonBg: 'bg-violet-600 hover:bg-violet-700 text-white',
  },
};

export const PARENT_TAG_META: Record<ParentTag, { label: string; emoji: string; activeClass: string }> = {
  foco_fluido: { label: 'Foco fluido', emoji: '🌿', activeClass: 'bg-emerald-100 border-emerald-400 text-emerald-900' },
  precisou_ajuda: { label: 'Precisou de ajuda', emoji: '🤝', activeClass: 'bg-amber-100 border-amber-400 text-amber-900' },
  dispersou: { label: 'Dispersou', emoji: '☁️', activeClass: 'bg-sky-100 border-sky-400 text-sky-900' },
};

export const CHILD_FEELING_META: Record<ChildFeeling, { label: string; emoji: string; activeClass: string }> = {
  gostei: { label: 'Achei legal e fácil', emoji: '😊', activeClass: 'bg-emerald-100 border-emerald-500 text-emerald-950' },
  mais_ou_menos: { label: 'Mais ou menos', emoji: '😐', activeClass: 'bg-amber-100 border-amber-500 text-amber-950' },
  cansou: { label: 'Me cansou um pouco', emoji: '😮‍💨', activeClass: 'bg-sky-100 border-sky-500 text-sky-950' },
};

export const SEED_MISSIONS: Mission[] = [
  {
    id: 'missao-mat-micropassos',
    title: 'A Escada das Dezenas',
    subject: 'Matemática',
    format: 'micropassos',
    estimatedMinutes: 6,
    badgeIcon: '🧮',
    badgeName: 'Mestra dos Passinhos',
    description: 'Resolva somas e subtrações passo a passo, juntando dezenas e unidades com calma.',
    steps: [
      {
        id: 'mp-1',
        contextText: 'Exemplo resolvido: Para somar 14 + 5, primeiro olhamos as unidades: 4 + 5 = 9. Depois juntamos com o 10: 10 + 9 = 19.',
        prompt: 'Agora é sua vez! Seguindo esse mesmo jeito, quanto é 23 + 5?',
        options: ['27', '28', '29'],
        correctIndex: 1,
        hint: 'Olhe só os últimos números primeiro: quanto é 3 + 5? Depois junte com o 20.',
        explanation: 'Isso mesmo! 3 + 5 = 8, e juntando com o 20 chegamos em 28.',
      },
      {
        id: 'mp-2',
        contextText: 'Exemplo resolvido: Para somar 30 + 16, somamos as dezenas primeiro: 30 + 10 = 40. Depois colocamos o 6: 46.',
        prompt: 'Usando esse passo a passo, quanto é 40 + 15?',
        options: ['55', '45', '65'],
        correctIndex: 0,
        hint: 'Primeiro junte 40 + 10. Depois acrescente o 5 que sobrou.',
        explanation: 'Perfeito! 40 + 10 = 50, e com mais 5 fica 55.',
      },
      {
        id: 'mp-3',
        contextText: 'Exemplo resolvido: Para tirar 4 de 19, fazemos 9 - 4 = 5. Então 19 - 4 = 15.',
        prompt: 'Com calma, quanto é 28 - 5?',
        options: ['22', '23', '24'],
        correctIndex: 1,
        hint: 'Pense só no finalzinho: 8 menos 5. O número 20 continua igual.',
        explanation: 'Muito bem! 8 - 5 = 3, então 28 - 5 = 23.',
      },
    ],
  },
  {
    id: 'missao-cie-visual',
    title: 'Detetive da Natureza',
    subject: 'Ciências',
    format: 'visual',
    estimatedMinutes: 5,
    badgeIcon: '🦋',
    badgeName: 'Olhar de Exploradora',
    description: 'Observe os grupos de animais e plantas para descobrir quem pertence a cada família.',
    steps: [
      {
        id: 'vis-1',
        prompt: 'Observe os animais abaixo. Qual deles NÃO nasce de ovo?',
        visualSchema: {
          title: 'Observe o grupo:',
          items: [
            { emoji: '🐢', label: 'Tartaruga' },
            { emoji: '🐶', label: 'Cachorro', highlight: true },
            { emoji: '🐥', label: 'Pintinho' },
          ],
        },
        options: ['Tartaruga', 'Cachorro', 'Pintinho'],
        correctIndex: 1,
        hint: 'Pense em qual desses animais cresce na barriga da mamãe e mama quando é filhote.',
        explanation: 'Acertou! O cachorro é um mamífero e nasce da barriga da mamãe.',
      },
      {
        id: 'vis-2',
        prompt: 'Para uma plantinha crescer forte, qual trio ela precisa receber?',
        visualSchema: {
          title: 'Mapa da Plantinha 🌱',
          items: [
            { emoji: '☀️', label: 'Luz do sol' },
            { emoji: '💧', label: 'Água' },
            { emoji: '🪴', label: 'Terra boa' },
          ],
        },
        options: ['Sol, água e terra', 'Sombra, gelo e plástico', 'Vento forte, sal e areia seca'],
        correctIndex: 0,
        hint: 'Olhe para os três desenhos no mapa da plantinha.',
        explanation: 'Exatamente! A luz do sol, a água e a terra ajudam a planta a crescer.',
      },
      {
        id: 'vis-3',
        prompt: 'Olhe o ciclo da borboleta. O que vem logo depois da lagarta?',
        visualSchema: {
          title: 'Ciclo da Borboleta',
          items: [
            { emoji: '🥚', label: '1. Ovo' },
            { emoji: '🐛', label: '2. Lagarta' },
            { emoji: '❓', label: '3. Casulo' },
            { emoji: '🦋', label: '4. Borboleta' },
          ],
        },
        options: ['Casulo (crisálida)', 'Semente', 'Ninho de galhos'],
        correctIndex: 0,
        hint: 'A lagarta faz uma casinha bem quietinha para se transformar.',
        explanation: 'Muito bem! A lagarta forma o casulo (crisálida) antes de virar borboleta.',
      },
    ],
  },
  {
    id: 'missao-por-narrativa',
    title: 'O Mistério da Mochila Azul',
    subject: 'Português',
    format: 'narrativa',
    estimatedMinutes: 7,
    badgeIcon: '📚',
    badgeName: 'Contadora de Histórias',
    description: 'Leia pequenas cenas de uma aventura no parque e descubra pistas nas palavras.',
    steps: [
      {
        id: 'nar-1',
        contextText: 'Léo encontrou uma mochila azul perto do escorregador. Na capa do caderno estava escrito: "Aventuras da Nina".',
        prompt: 'De quem era a mochila azul que Léo encontrou?',
        options: ['Do Léo', 'Da Nina', 'Da professora'],
        correctIndex: 1,
        hint: 'Releia a última frase da história para ver o nome escrito no caderno.',
        explanation: 'Isso mesmo! O nome "Nina" na capa mostrou de quem era a mochila.',
      },
      {
        id: 'nar-2',
        contextText: 'Quando Léo entregou a mochila azul, Nina deu um sorriso enorme: "Que alívio! Achei que tinha perdido meus desenhos!"',
        prompt: 'O que significa a palavra "alívio" na fala da Nina?',
        options: ['Ficar calma de novo depois de uma preocupação', 'Ficar com muita fome', 'Querer correr bem rápido'],
        correctIndex: 0,
        hint: 'Antes ela estava preocupada; quando achou a mochila, esse aperto passou.',
        explanation: 'Perfeito! Sentir alívio é ficar tranquila de novo quando tudo se resolve.',
      },
    ],
  },
  {
    id: 'missao-aud-escuta',
    title: 'Rádio da Floresta',
    subject: 'Compreensão Auditiva',
    format: 'auditivo',
    estimatedMinutes: 6,
    badgeIcon: '🎧',
    badgeName: 'Ouvido de Coruja',
    description: 'Aperte "Ouvir" para escutar recados curtos da floresta e responda com atenção.',
    steps: [
      {
        id: 'aud-1',
        contextText: 'Atenção, ouvintes da floresta! Hoje às três horas da tarde vai começar o piquenique das frutas perto do lago grande.',
        prompt: 'Onde vai acontecer o piquenique das frutas?',
        options: ['Perto do lago grande', 'No topo da montanha', 'Dentro da caverna'],
        correctIndex: 0,
        hint: 'Você pode apertar "Ouvir" de novo e prestar atenção no lugar mencionado.',
        explanation: 'Ótima escuta! O recado avisou que o piquenique será perto do lago grande.',
      },
      {
        id: 'aud-2',
        contextText: 'Recado da Dona Esquilo: eu guardei três nozes na cesta amarela e duas nozes na cesta verde para o lanche.',
        prompt: 'Quantas nozes Dona Esquilo guardou no total?',
        options: ['4 nozes', '5 nozes', '6 nozes'],
        correctIndex: 1,
        hint: 'Escute os dois números do recado: três na cesta amarela e duas na cesta verde.',
        explanation: 'Acertou em cheio! 3 + 2 = 5 nozes guardadas.',
      },
    ],
  },
];

export function buildD1ReviewMission(source: Mission): Mission {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return {
    id: `rev-${source.id}-${Date.now()}`,
    title: `Revisão D+1: ${source.title}`,
    subject: source.subject,
    format: source.format,
    estimatedMinutes: 3,
    badgeIcon: '⭐',
    badgeName: `Memória Viva · ${FORMAT_META[source.format].label}`,
    description: '2 a 3 perguntas rápidas para fixar o que você descobriu ontem!',
    steps: source.steps.slice(0, 3),
    isReview: true,
    sourceMissionId: source.id,
    scheduledFor: tomorrow,
  };
}

export function computeLearningInsights(
  telemetry: StepTelemetry[],
  checkIns: SessionCheckIn[]
) {
  const formats: LearningFormat[] = ['micropassos', 'visual', 'narrativa', 'auditivo'];
  const byFormat = formats.map((f) => {
    const items = telemetry.filter((t) => t.format === f);
    const initial = items.filter((t) => !t.isReview);
    const rev = items.filter((t) => t.isReview);
    const cis = checkIns.filter((c) => c.format === f);
    const acc = (arr: StepTelemetry[]) =>
      arr.length ? Math.round((arr.filter((x) => x.firstAttemptCorrect).length / arr.length) * 100) : null;
    const avgFirstMs = items.length
      ? Math.round(items.reduce((s, x) => s + x.timeToFirstActionMs, 0) / items.length)
      : null;
    const fastGuesses = items.filter((x) => x.isFastGuess).length;
    const hints = items.filter((x) => x.hintUsed).length;
    const dispersouCount = cis.filter((c) => c.parentTags.includes('dispersou')).length;
    return {
      format: f,
      count: items.length,
      initialAcc: acc(initial),
      reviewAcc: acc(rev),
      avgFirstSec: avgFirstMs !== null ? (avgFirstMs / 1000).toFixed(1) : '—',
      fastGuesses,
      hints,
      dispersouCount,
      lastFeeling: cis[cis.length - 1]?.childFeeling || null,
    };
  });

  const tested = byFormat.filter((b) => b.count > 0);
  const best = tested.sort((a, b) => (b.initialAcc || 0) - (a.initialAcc || 0))[0] || null;
  const untested = byFormat.filter((b) => b.count === 0).map((b) => FORMAT_META[b.format].label);
  const totalFast = telemetry.filter((t) => t.isFastGuess).length;
  const totalDispersou = checkIns.filter((c) => c.parentTags.includes('dispersou')).length;

  const nextSteps: string[] = [];
  if (best) {
    nextSteps.push(
      `Formato com melhor resposta até agora: ${FORMAT_META[best.format].label} (${best.initialAcc ?? 0}% na 1ª tentativa). Dica em casa: ${FORMAT_META[best.format].homeTip}`
    );
  }
  if (totalFast >= 2) {
    nextSteps.push(
      `Foram detectadas ${totalFast} respostas muito rápidas (< 1,5s). Incentive a criança a usar o botão "Ouvir" ou ler em voz baixa antes de tocar na alternativa.`
    );
  }
  if (totalDispersou >= 1) {
    nextSteps.push(
      `Sinal de dispersão registrado pelos pais (${totalDispersou}x). Prefira blocos curtos (5–6 min) no período do dia de maior disposição e use o modo Foco.`
    );
  }
  if (untested.length > 0) {
    nextSteps.push(`Formatos ainda não testados: ${untested.join(', ')}. Experimente 1 missão de cada para completar o mapa.`);
  }

  return { byFormat, best, nextSteps };
}

// =============================================================================
// ACOMPANHAMENTO LONGITUDINAL (1 A 3+ ANOS): NÍVEIS N1–N5, TENDÊNCIA E MARCOS
// =============================================================================

export type SkillTrend = 'evolucao' | 'estavel' | 'involucao';
export type MilestoneKind = 'marco' | 'subiu_nivel' | 'alerta_involucao' | 'laudo_devolutiva';

export interface SkillLevelEntry {
  skillKey: string;
  label: string;
  level: 1 | 2 | 3 | 4 | 5;
  trend: SkillTrend;
  note?: string;
  updatedAt: string;
}

export interface LongitudinalMilestone {
  id: string;
  date: string; // YYYY-MM-DD
  cycle: string; // ex: "2026 · T4"
  kind: MilestoneKind;
  title: string;
  note?: string;
  author?: string;
}

export interface LongitudinalProfile {
  skills: SkillLevelEntry[];
  milestones: LongitudinalMilestone[];
}

export const LEVEL_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'N1 · Base',
  2: 'N2 · Guiado',
  3: 'N3 · Autônomo',
  4: 'N4 · Consolidado',
  5: 'N5 · Avançado',
};

export const TREND_META: Record<SkillTrend, { label: string; badge: string }> = {
  evolucao: { label: '🟢 Evolução', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  estavel: { label: '🟡 Estável', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  involucao: { label: '🔴 Alerta de Involução', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export function getCurrentCycleLabel(date = new Date()): string {
  const q = Math.floor(date.getMonth() / 3) + 1;
  return `${date.getFullYear()} · T${q}`;
}

export function getDefaultSkills(): SkillLevelEntry[] {
  const now = new Date().toISOString();
  return [
    { skillKey: 'atencao_seletiva', label: 'Atenção Seletiva Visual', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'interpretacao', label: 'Interpretação de Enunciados', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'memoria_semantica', label: 'Memória Semântica (D+1)', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'matematica', label: 'Matemática / Cálculo', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'leitura', label: 'Leitura & Compreensão', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'regulacao_emocional', label: 'Regulação Emocional & Calma', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'ingles', label: 'Inglês Leve', level: 1, trend: 'estavel', updatedAt: now },
  ];
}
