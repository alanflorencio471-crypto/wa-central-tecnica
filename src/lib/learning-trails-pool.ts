import type { Mission, SkillLevelEntry } from './learning-trails';

export type TrailProfileKey =
  | 'base_escolar'
  | 'tdah_atencao'
  | 'leitura_dislexia'
  | 'matematica_discalculia'
  | 'ansiedade_regulacao';

export interface TrailProfilePreset {
  key: TrailProfileKey;
  title: string;
  subtitle: string;
  badge: string;
  recommendedFor: string;
  defaultSpeechRate: 0.85 | 1 | 1.15;
  learningProfile: {
    summary: string;
    strengths: string[];
    focus_areas: string[];
    accommodations: string[];
  };
  missions: Mission[];
}

export const TRAIL_PROFILES_POOL: TrailProfilePreset[] = [
  {
    key: 'base_escolar',
    title: 'Base Escolar Geral (Sem Laudo)',
    subtitle: 'Atenção, interpretação, matemática e leitura equilibradas',
    badge: '📚 Sem Laudo',
    recommendedFor: 'Qualquer aluno de reforço escolar para ganhar autonomia e hábito de estudo.',
    defaultSpeechRate: 1,
    learningProfile: {
      summary: 'Reforço Escolar Geral · Autonomia e Hábito de Estudo',
      strengths: [
        'Capacidade de aprender por múltiplos formatos (visual, áudio, passos e história)',
        'Evolução consistente com revisões curtas D+1',
      ],
      focus_areas: [
        'Leitura atenta de enunciados antes de responder',
        'Organização do raciocínio em etapas',
      ],
      accommodations: [
        'Blocos curtos de 5 a 8 minutos por missão',
        'Revisão D+1 automática para fixação sem decoreba',
      ],
    },
    missions: [
      {
        id: 'pool-base-enunciado',
        title: 'Tradutor de Enunciados',
        subject: 'Interpretação + Matemática',
        format: 'micropassos',
        badgeIcon: '🧭',
        badgeName: 'Mestre dos Enunciados',
        estimatedMinutes: 5,
        description: 'Identifica a palavra-chave do enunciado antes de calcular.',
        steps: [
          {
            id: 'pb-1',
            kind: 'choice',
            contextText: 'Lucas tinha 7 figurinhas e GANHOU MAIS 5 no recreio. Quantas figurinhas ele tem agora?',
            highlightWord: 'GANHOU MAIS',
            prompt: 'Passo 1: O que a expressão "GANHOU MAIS" pede para fazer?',
            hint: 'Quando ganhamos mais, a quantidade aumenta (juntar) ou diminui (tirar)?',
            explanation: 'Perfeito! Identificar a pista antes da conta evita erros por pressa.',
            options: ['➕ Juntar (somar)', '➖ Tirar (subtrair)', '🔄 Trocar'],
            correctIndex: 0,
          },
          {
            id: 'pb-2',
            kind: 'choice',
            contextText: 'Agora resolva com calma: 7 figurinhas + 5 figurinhas.',
            prompt: 'Passo 2: Quanto é 7 + 5?',
            hint: 'Guarde 7 na cabeça e conte mais 5: 8, 9, 10, 11, 12!',
            explanation: 'Excelente! 7 + 5 = 12 figurinhas.',
            options: ['11 figurinhas', '12 figurinhas', '13 figurinhas'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-base-visual',
        title: 'Caça-Detalhes do Jardim',
        subject: 'Atenção Visual',
        format: 'visual',
        badgeIcon: '🔍',
        badgeName: 'Olho Atento',
        estimatedMinutes: 4,
        description: 'Treino de atenção seletiva visual em grade tátil.',
        steps: [
          {
            id: 'pbv-1',
            kind: 'visual_grid',
            contextText: 'Varra linha por linha e encontre os 2 objetos que NÃO são frutas!',
            prompt: 'Toque nos 2 intrusos:',
            hint: 'Procure objetos da escola misturados com as frutas.',
            explanation: 'Muito bem! Você separou os detalhes certinhos.',
            gridItems: [
              { id: 'f1', emoji: '🍎', label: 'Maçã', isTarget: false },
              { id: 'f2', emoji: '✏️', label: 'Lápis', isTarget: true },
              { id: 'f3', emoji: '🍌', label: 'Banana', isTarget: false },
              { id: 'f4', emoji: '🍇', label: 'Uva', isTarget: false },
              { id: 'f5', emoji: '📚', label: 'Livro', isTarget: true },
              { id: 'f6', emoji: '🍓', label: 'Morango', isTarget: false },
            ],
          },
        ],
      },
      {
        id: 'pool-base-ordem',
        title: 'Ciclo da Natureza em Ordem',
        subject: 'Ciências & Sequência',
        format: 'narrativa',
        badgeIcon: '🌱',
        badgeName: 'Organizador Lógico',
        estimatedMinutes: 4,
        description: 'Ordenação lógica de etapas de um processo.',
        steps: [
          {
            id: 'pbo-1',
            kind: 'sequence',
            contextText: 'Coloque em ordem como uma plantinha cresce!',
            prompt: 'Toque da 1ª até a 3ª etapa:',
            hint: 'Começa na semente, vira brotinho e depois abre a flor.',
            explanation: 'Perfeito! Semente → Brotinho → Flor.',
            sequenceItems: [
              { id: 'flor', emoji: '🌻', label: 'A flor se abre' },
              { id: 'semente', emoji: '🌰', label: 'Semente na terra' },
              { id: 'broto', emoji: '🌱', label: 'Nasce o brotinho' },
            ],
            correctOrder: ['semente', 'broto', 'flor'],
          },
        ],
      },
    ],
  },
  {
    key: 'tdah_atencao',
    title: 'TDAH · Atenção & Funções Executivas',
    subtitle: '1 foco por tela, caça-detalhes, micropassos e Pausa da Calma',
    badge: '🎯 TDAH / Foco',
    recommendedFor: 'Crianças com perfil desatento, impulsivo ou dificuldade de sustentar foco em tarefas longas.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Perfil Atencional / Funções Executivas · Blocos Curtos e Estruturados',
      strengths: [
        'Bom raciocínio em tarefas curtas, lúdicas e com regra clara',
        'Responde muito bem a pistas visuais e repetição espaçada (D+1)',
      ],
      focus_areas: [
        'Atenção sustentada e seletiva a detalhes visuais',
        'Impulsividade na leitura de enunciados e organização em etapas',
      ],
      accommodations: [
        '1 foco por tela em blocos de 4–6 minutos com Pausa da Calma',
        'Destacar palavra-chave antes de responder e usar Revisão D+1',
      ],
    },
    missions: [
      {
        id: 'pool-tdah-detetive',
        title: 'Detetive de Detalhes',
        subject: 'Atenção Seletiva Visual',
        format: 'visual',
        badgeIcon: '🔍',
        badgeName: 'Olho de Detetive',
        estimatedMinutes: 5,
        description: 'Varredura visual linha por linha para treinar foco seletivo sem pressa.',
        steps: [
          {
            id: 'pt-1',
            kind: 'visual_grid',
            contextText: 'Olhe linha por linha, bem devagar. Encontre as 3 borboletas!',
            prompt: 'Toque nas 3 borboletas (🦋):',
            hint: 'Existe uma borboleta em cada linha!',
            explanation: 'Olho de detetive! Olhar linha por linha evita pular detalhes.',
            gridItems: [
              { id: 'g1', emoji: '🌻', label: 'Flor', isTarget: false },
              { id: 'g2', emoji: '🦋', label: 'Borboleta', isTarget: true },
              { id: 'g3', emoji: '🐝', label: 'Abelha', isTarget: false },
              { id: 'g4', emoji: '🦋', label: 'Borboleta', isTarget: true },
              { id: 'g5', emoji: '🐞', label: 'Joaninha', isTarget: false },
              { id: 'g6', emoji: '🌿', label: 'Folha', isTarget: false },
              { id: 'g7', emoji: '🌼', label: 'Margarida', isTarget: false },
              { id: 'g8', emoji: '🐝', label: 'Abelha', isTarget: false },
              { id: 'g9', emoji: '🦋', label: 'Borboleta', isTarget: true },
            ],
          },
          {
            id: 'pt-2',
            kind: 'choice',
            contextText: 'Leia com calma a pista em destaque: Qual animal TEM ASAS?',
            highlightWord: 'TEM ASAS',
            prompt: 'Qual deles TEM ASAS?',
            hint: 'A pista é TEM ASAS — qual pode voar?',
            explanation: 'Isso! Ler a palavra-chave primeiro segura a impulsividade.',
            options: ['🐶 Cachorro', '🦜 Papagaio', '🐢 Tartaruga'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-tdah-rotina',
        title: 'Rotina de Calma em Ordem',
        subject: 'Funções Executivas',
        format: 'narrativa',
        badgeIcon: '🎒',
        badgeName: 'Mestre da Rotina',
        estimatedMinutes: 4,
        description: 'Treina planejamento em 3 passos diante de um imprevisto.',
        steps: [
          {
            id: 'ptr-1',
            kind: 'sequence',
            contextText: 'Lia não achava o caderno e ficou nervosa. Monte a ordem certa que a ajudou!',
            prompt: 'Toque nos 3 passos na ordem certa:',
            hint: '1º respirar, 2º abrir a mochila, 3º achar o caderno!',
            explanation: 'Excelente! Esse mesmo passo a passo funciona quando qualquer tarefa parecer difícil.',
            sequenceItems: [
              { id: 's3', emoji: '📓', label: 'Achou o caderno atrás do estojo' },
              { id: 's1', emoji: '🫧', label: 'Respirou fundo com calma' },
              { id: 's2', emoji: '🎒', label: 'Abriu a mochila azul' },
            ],
            correctOrder: ['s1', 's2', 's3'],
          },
        ],
      },
    ],
  },
  {
    key: 'leitura_dislexia',
    title: 'Leitura & Escrita (Apoio à Dislexia)',
    subtitle: 'Apoio auditivo lento (0.85x), consciência fonológica e pouco texto',
    badge: '📖 Leitura / Áudio',
    recommendedFor: 'Crianças com troca de letras, leitura silabada ou cansaço ao ler textos longos.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Apoio à Leitura & Escrita · Foco Auditivo e Visual Limpo',
      strengths: [
        'Boa compreensão oral quando o texto é ouvido em ritmo calmo',
        'Raciocínio preservado quando reduzimos a sobrecarga de leitura',
      ],
      focus_areas: [
        'Decodificação de palavras parecidas e consciência fonológica',
        'Segurança na leitura de enunciados curtos',
      ],
      accommodations: [
        'Usar sempre o botão "Ouvir" em velocidade 0.85x',
        'Frases curtas com destaque da palavra-chave e zero punição por erro',
      ],
    },
    missions: [
      {
        id: 'pool-disl-rima',
        title: 'Caça-Rimas pelo Som',
        subject: 'Consciência Fonológica',
        format: 'auditivo',
        badgeIcon: '🎵',
        badgeName: 'Ouvido Musical',
        estimatedMinutes: 5,
        description: 'Treina atenção aos sons finais das palavras com apoio de áudio.',
        steps: [
          {
            id: 'pd-1',
            kind: 'choice',
            contextText: 'Toque em "Ouvir" e preste atenção no som final da palavra: GATO.',
            highlightWord: 'GATO',
            prompt: 'Qual palavra RIMA com GATO?',
            hint: 'Fale em voz alta: GA-TO... PA-TO! O final é igual!',
            explanation: 'Perfeito! GATO e PATO terminam com o mesmo som (-ATO).',
            options: ['🦆 PATO', '🐶 CACHORRO', '🐟 PEIXE'],
            correctIndex: 0,
          },
          {
            id: 'pd-2',
            kind: 'visual_grid',
            contextText: 'Encontre os 2 desenhos que começam com o som da letra B!',
            prompt: 'Toque nos 2 itens que começam com B:',
            hint: 'Fale o nome de cada figura bem devagar: BO-LA, BA-NA-NA...',
            explanation: 'Arrasou! BOLA e BANANA começam com o som do B.',
            gridItems: [
              { id: 'b1', emoji: '⚽', label: 'Bola', isTarget: true },
              { id: 'b2', emoji: '🍎', label: 'Maçã', isTarget: false },
              { id: 'b3', emoji: '🍌', label: 'Banana', isTarget: true },
              { id: 'b4', emoji: '☀️', label: 'Sol', isTarget: false },
              { id: 'b5', emoji: '🏠', label: 'Casa', isTarget: false },
              { id: 'b6', emoji: '🚗', label: 'Carro', isTarget: false },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 'matematica_discalculia',
    title: 'Matemática & Raciocínio (Apoio à Discalculia)',
    subtitle: 'Decomposição visual, escada de dezenas e ordem numérica',
    badge: '🔢 Matemática',
    recommendedFor: 'Crianças com dificuldade em senso numérico, contas mentais ou problemas matemáticos.',
    defaultSpeechRate: 1,
    learningProfile: {
      summary: 'Apoio ao Raciocínio Matemático · Passos Concretos e Visuais',
      strengths: [
        'Compreende bem quando a conta é quebrada em etapas pequenas e visuais',
      ],
      focus_areas: [
        'Senso numérico, ordem crescente/decrescente e decomposição de dezenas',
        'Tradução de problemas em operações',
      ],
      accommodations: [
        'Dividir cada cálculo em 2 micropassos (unidades → dezenas)',
        'Permitir apoio visual/dedos sem pressa de tempo',
      ],
    },
    missions: [
      {
        id: 'pool-mat-escada',
        title: 'A Escada das Dezenas',
        subject: 'Matemática sem Pressa',
        format: 'micropassos',
        badgeIcon: '🪜',
        badgeName: 'Escalador dos Números',
        estimatedMinutes: 5,
        description: 'Decomposição de somas em passinhos + ordenação numérica.',
        steps: [
          {
            id: 'pm-1',
            kind: 'choice',
            contextText: 'Vamos somar 14 + 5 em dois passinhos. Primeiro olhe só para 4 + 5.',
            highlightWord: '4 + 5',
            prompt: 'Passo 1: Quanto é 4 + 5?',
            hint: '4 dedos em uma mão + 5 dedos na outra mão.',
            explanation: 'Muito bem! 4 + 5 = 9.',
            options: ['8', '9', '10'],
            correctIndex: 1,
          },
          {
            id: 'pm-2',
            kind: 'sequence',
            contextText: 'Suba a escada dos números do MENOR para o MAIOR!',
            prompt: 'Toque do menor para o maior:',
            hint: 'Comece no 8 e termine no 25!',
            explanation: 'Escada completa: 8 → 14 → 19 → 25!',
            sequenceItems: [
              { id: 'n19', emoji: '🔢', label: '19' },
              { id: 'n8', emoji: '🔢', label: '8' },
              { id: 'n25', emoji: '🔢', label: '25' },
              { id: 'n14', emoji: '🔢', label: '14' },
            ],
            correctOrder: ['n8', 'n14', 'n19', 'n25'],
          },
        ],
      },
    ],
  },
  {
    key: 'ansiedade_regulacao',
    title: 'Ansiedade Escolar & Regulação Emocional',
    subtitle: 'Pausa da Calma, histórias de enfrentamento e ritmo sem pressão',
    badge: '🫧 Calma & Emoções',
    recommendedFor: 'Crianças com autocobrança elevada, medo de errar, frustração ou bloqueio em matérias.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Apoio à Regulação Emocional · Ambiente Seguro e Sem Pressão',
      strengths: [
        'Alto potencial quando se sente acolhida e sem cobrança de velocidade',
      ],
      focus_areas: [
        'Tolerância à frustração, autocobrança e redução de bloqueio em tarefas novas',
      ],
      accommodations: [
        'Usar a Pausa da Calma (respiração 3-2-4) sempre que sentir aperto ou pressa',
        'Feedback 100% não-punitivo e celebração de pequenas conquistas',
      ],
    },
    missions: [
      {
        id: 'pool-ans-ingles',
        title: 'Inglês sem Pressão',
        subject: 'Inglês Leve',
        format: 'auditivo',
        badgeIcon: '🌈',
        badgeName: 'Explorador Calmo',
        estimatedMinutes: 4,
        description: 'Pequenas doses visuais de inglês para transformar medo em curiosidade.',
        steps: [
          {
            id: 'pa-1',
            kind: 'visual_grid',
            contextText: 'Em inglês, BLUE significa AZUL! Encontre os 2 itens BLUE (azuis):',
            highlightWord: 'BLUE',
            prompt: 'Toque nos 2 itens BLUE:',
            hint: 'Procure a baleia azul e o coração azul!',
            explanation: 'Yay! BLUE = Azul! Sem pressa fica leve e divertido.',
            gridItems: [
              { id: 'e1', emoji: '🐋', label: 'BLUE Whale', isTarget: true },
              { id: 'e2', emoji: '🍎', label: 'RED Apple', isTarget: false },
              { id: 'e3', emoji: '🌻', label: 'YELLOW Sun', isTarget: false },
              { id: 'e4', emoji: '💙', label: 'BLUE Heart', isTarget: true },
              { id: 'e5', emoji: '🐸', label: 'GREEN Frog', isTarget: false },
              { id: 'e6', emoji: '🍓', label: 'RED Berry', isTarget: false },
            ],
          },
        ],
      },
    ],
  },
];

export function getPoolProfile(key: string): TrailProfilePreset {
  return TRAIL_PROFILES_POOL.find((p) => p.key === key) || TRAIL_PROFILES_POOL[0];
}

/**
 * Analisador determinístico de laudo/relato pedagógico (fallback instantâneo caso IA externa não esteja configurada)
 */
export function analyzeReportTextLocally(rawText: string): {
  recommendedProfileKey: TrailProfileKey;
  learningProfile: TrailProfilePreset['learningProfile'];
  suggestedSkills: SkillLevelEntry[];
  detectedSignals: string[];
} {
  const lower = rawText.toLowerCase();
  const signals: string[] = [];

  const hasTdah = /tdah|desatent|aten[cç][aã]o|impulsiv|f90|bpa|hiperativ/.test(lower);
  const hasDislexia = /dislex|fonol[oó]g|troca de letras|leitura silab|ortograf/.test(lower);
  const hasDiscalculia = /discalcul|aritm[eé]t|c[aá]lculo|matem[aá]t|num[eé]ric/.test(lower);
  const hasAnsiedade = /ansied|tag|scared|autocobran|regula[cç][aã]o emocional|frustra/.test(lower);

  if (hasTdah) signals.push('Sinais atencionais / funções executivas');
  if (hasDislexia) signals.push('Apoio à leitura / consciência fonológica');
  if (hasDiscalculia) signals.push('Apoio ao raciocínio matemático');
  if (hasAnsiedade) signals.push('Regulação emocional / ansiedade escolar');

  const recommendedProfileKey: TrailProfileKey = hasTdah
    ? 'tdah_atencao'
    : hasDislexia
    ? 'leitura_dislexia'
    : hasDiscalculia
    ? 'matematica_discalculia'
    : hasAnsiedade
    ? 'ansiedade_regulacao'
    : 'base_escolar';

  const preset = getPoolProfile(recommendedProfileKey);
  const now = new Date().toISOString();
  const suggestedSkills: SkillLevelEntry[] = [
    { skillKey: 'atencao_seletiva', label: 'Atenção Seletiva Visual', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'interpretacao', label: 'Interpretação de Enunciados', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'memoria_semantica', label: 'Memória Semântica (D+1)', level: 1, trend: 'estavel', updatedAt: now },
    { skillKey: 'matematica', label: 'Matemática / Cálculo', level: hasDiscalculia ? 1 : 2, trend: 'estavel', updatedAt: now },
    { skillKey: 'leitura', label: 'Leitura & Compreensão', level: hasDislexia ? 1 : 2, trend: 'estavel', updatedAt: now },
    { skillKey: 'regulacao_emocional', label: 'Regulação Emocional & Calma', level: hasAnsiedade ? 1 : 2, trend: 'estavel', updatedAt: now },
  ];

  return {
    recommendedProfileKey,
    learningProfile: {
      ...preset.learningProfile,
      summary:
        signals.length > 0
          ? `Perfil sugerido a partir do documento · ${signals.slice(0, 2).join(' + ')}`
          : preset.learningProfile.summary,
    },
    suggestedSkills,
    detectedSignals: signals.length > 0 ? signals : ['Perfil geral de reforço e autonomia'],
  };
}
