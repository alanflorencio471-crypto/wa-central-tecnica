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

// =============================================================================
// REPOSITÓRIO CURRICULAR COMPLETO: 1º AO 5º ANO (ENSINO FUNDAMENTAL I)
// Permite usar durante a sessão de aula com o aluno OU enviar para casa
// =============================================================================

export type SchoolGradeKey = '1_ano' | '2_ano' | '3_ano' | '4_ano' | '5_ano';

export interface GradeCurriculumPack {
  gradeKey: SchoolGradeKey;
  gradeLabel: string;
  ageRange: string;
  summary: string;
  missions: Mission[];
}

export const GRADE_CURRICULUM_POOL: GradeCurriculumPack[] = [
  {
    gradeKey: '1_ano',
    gradeLabel: '1º Ano (1ª Série)',
    ageRange: '6 a 7 anos',
    summary: 'Alfabetização inicial, sons e letras, contagem e somas até 10, rotina escolar.',
    missions: [
      {
        id: 'g1-sons-letras',
        title: '1º Ano · Sons e Letras Iniciais',
        subject: 'Português · Alfabetização',
        format: 'auditivo',
        badgeIcon: '🔤',
        badgeName: 'Detetive das Letras',
        estimatedMinutes: 5,
        description: 'Identificar o som inicial das palavras com apoio auditivo e figuras.',
        steps: [
          {
            id: 'g1-sl-1',
            kind: 'visual_grid',
            contextText: 'Toque em "Ouvir" e fale o nome das figuras. Encontre as 2 que começam com a letra M!',
            highlightWord: 'letra M',
            prompt: 'Toque nas 2 figuras que começam com M:',
            hint: 'Fale devagar: MA-ÇÃ... MA-CA-CO!',
            explanation: 'Muito bem! MAÇÃ e MACACO começam com o som de M!',
            gridItems: [
              { id: 'm1', emoji: '🍎', label: 'Maçã', isTarget: true },
              { id: 'm2', emoji: '⚽', label: 'Bola', isTarget: false },
              { id: 'm3', emoji: '🐒', label: 'Macaco', isTarget: true },
              { id: 'm4', emoji: '☀️', label: 'Sol', isTarget: false },
              { id: 'm5', emoji: '🐶', label: 'Cão', isTarget: false },
              { id: 'm6', emoji: '🏠', label: 'Casa', isTarget: false },
            ],
          },
          {
            id: 'g1-sl-2',
            kind: 'choice',
            contextText: 'Ouça o som no final da palavra: MÃO.',
            highlightWord: 'MÃO',
            prompt: 'Qual palavra RIMA com MÃO?',
            hint: 'Procure a palavra que também termina com -ÃO!',
            explanation: 'Perfeito! MÃO rima com PÃO!',
            options: ['🍞 PÃO', '🐱 GATO', '🌺 FLOR'],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g1-contando-10',
        title: '1º Ano · Somas até 10 com Calma',
        subject: 'Matemática · Senso Numérico',
        format: 'micropassos',
        badgeIcon: '🖐️',
        badgeName: 'Amigo dos Números',
        estimatedMinutes: 5,
        description: 'Contagem concreta, soma simples até 10 e ordem crescente.',
        steps: [
          {
            id: 'g1-c-1',
            kind: 'choice',
            contextText: 'Ana tem 3 morangos (🍓🍓🍓) e ganhou MAIS 2 morangos (🍓🍓).',
            highlightWord: 'MAIS 2',
            prompt: 'Quantos morangos Ana tem ao todo (3 + 2)?',
            hint: 'Conte todas as frutinhas: 1, 2, 3... 4, 5!',
            explanation: 'Isso mesmo! 3 + 2 = 5 morangos!',
            options: ['4 morangos', '5 morangos', '6 morangos'],
            correctIndex: 1,
          },
          {
            id: 'g1-c-2',
            kind: 'sequence',
            contextText: 'Coloque os números em fila do MENOR para o MAIOR!',
            prompt: 'Toque do menor para o maior:',
            hint: 'Começa no 2 e termina no 10!',
            explanation: 'Fila certinha: 2 → 5 → 8 → 10!',
            sequenceItems: [
              { id: 'n8', emoji: '8️⃣', label: 'Número 8' },
              { id: 'n2', emoji: '2️⃣', label: 'Número 2' },
              { id: 'n10', emoji: '🔟', label: 'Número 10' },
              { id: 'n5', emoji: '5️⃣', label: 'Número 5' },
            ],
            correctOrder: ['n2', 'n5', 'n8', 'n10'],
          },
        ],
      },
      {
        id: 'g1-rotina-mochila',
        title: '1º Ano · Minha Mochila Organizada',
        subject: 'Autonomia & Rotina',
        format: 'narrativa',
        badgeIcon: '🎒',
        badgeName: 'Mochila Pronta',
        estimatedMinutes: 4,
        description: 'Organização de rotina antes de ir para a escola.',
        steps: [
          {
            id: 'g1-r-1',
            kind: 'sequence',
            contextText: 'Vamos arrumar tudo na ordem certa antes de sair para a aula!',
            prompt: 'Toque do 1º ao 3º passo:',
            hint: 'Primeiro guardamos o caderno, depois fechamos o zíper e por último colocamos nas costas!',
            explanation: 'Arrasou! Rotina em ordem deixa a manhã tranquila.',
            sequenceItems: [
              { id: 'r3', emoji: '🚶', label: 'Colocar a mochila nas costas' },
              { id: 'r1', emoji: '📓', label: 'Guardar o caderno e o estojo' },
              { id: 'r2', emoji: '🔒', label: 'Fechar o zíper da mochila' },
            ],
            correctOrder: ['r1', 'r2', 'r3'],
          },
        ],
      },
    ],
  },
  {
    gradeKey: '2_ano',
    gradeLabel: '2º Ano (2ª Série)',
    ageRange: '7 a 8 anos',
    summary: 'Leitura de frases, palavras-chave em enunciados, dezenas até 100 e ciências.',
    missions: [
      {
        id: 'g2-palavra-chave',
        title: '2º Ano · Detetive do Enunciado',
        subject: 'Português & Interpretação',
        format: 'visual',
        badgeIcon: '🔍',
        badgeName: 'Caçador de Pistas',
        estimatedMinutes: 5,
        description: 'Achar a palavra-chave da pergunta antes de responder.',
        steps: [
          {
            id: 'g2-pk-1',
            kind: 'choice',
            contextText: 'Atenção na palavra destacada: Qual destes meios de transporte anda NA ÁGUA?',
            highlightWord: 'NA ÁGUA',
            prompt: 'Qual deles anda NA ÁGUA?',
            hint: 'A pista é NA ÁGUA — qual navega no rio ou no mar?',
            explanation: 'Perfeito! Ler a palavra-chave segura a pressa e garante o acerto.',
            options: ['🚲 Bicicleta', '⛵ Barco', '🚌 Ônibus'],
            correctIndex: 1,
          },
          {
            id: 'g2-pk-2',
            kind: 'visual_grid',
            contextText: 'Encontre no quadro os 3 seres VIVOS (que nascem, crescem e respiram)!',
            highlightWord: 'VIVOS',
            prompt: 'Toque nos 3 seres vivos:',
            hint: 'Plantas e animais são seres vivos; objetos não!',
            explanation: 'Excelente! Árvore, cachorro e borboleta são seres vivos.',
            gridItems: [
              { id: 'v1', emoji: '🌳', label: 'Árvore', isTarget: true },
              { id: 'v2', emoji: '🪑', label: 'Cadeira', isTarget: false },
              { id: 'v3', emoji: '🐶', label: 'Cachorro', isTarget: true },
              { id: 'v4', emoji: '🪨', label: 'Pedra', isTarget: false },
              { id: 'v5', emoji: '🦋', label: 'Borboleta', isTarget: true },
              { id: 'v6', emoji: '✏️', label: 'Lápis', isTarget: false },
            ],
          },
        ],
      },
      {
        id: 'g2-dezenas-100',
        title: '2º Ano · Dezenas e Unidades sem Pressa',
        subject: 'Matemática · Sistema Decimal',
        format: 'micropassos',
        badgeIcon: '🪜',
        badgeName: 'Mestre das Dezenas',
        estimatedMinutes: 5,
        description: 'Compor dezenas e unidades e resolver problemas de soma e subtração.',
        steps: [
          {
            id: 'g2-d-1',
            kind: 'choice',
            contextText: 'Cada caixa fechada tem 1 DEZENA (10 lápis). Pedro tem 2 caixas fechadas + 4 lápis soltos.',
            highlightWord: '2 caixas fechadas + 4',
            prompt: 'Quantos lápis Pedro tem no total (20 + 4)?',
            hint: '2 dezenas valem 20. Com mais 4 unidades fica...',
            explanation: 'Muito bem! 2 dezenas (20) + 4 unidades = 24!',
            options: ['14 lápis', '24 lápis', '42 lápis'],
            correctIndex: 1,
          },
          {
            id: 'g2-d-2',
            kind: 'choice',
            contextText: 'Sofia tinha 15 adesivos e COLOU 5 no caderno. Quantos sobraram na cartela?',
            highlightWord: 'COLOU 5',
            prompt: 'Quanto é 15 - 5?',
            hint: 'Tire as 5 unidades do número 15 — sobra apenas a dezena!',
            explanation: 'Certinho! 15 - 5 = 10 adesivos.',
            options: ['10 adesivos', '12 adesivos', '20 adesivos'],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g2-ingles-cores',
        title: '2º Ano · Cores e Animais em Inglês',
        subject: 'Inglês Leve',
        format: 'auditivo',
        badgeIcon: '🌈',
        badgeName: 'Explorador Bilíngue',
        estimatedMinutes: 4,
        description: 'Vocabulário básico em inglês com associação visual e áudio calmo.',
        steps: [
          {
            id: 'g2-en-1',
            kind: 'visual_grid',
            contextText: 'GREEN significa VERDE em inglês! Encontre os 2 itens GREEN:',
            highlightWord: 'GREEN',
            prompt: 'Toque nos 2 itens GREEN (verdes):',
            hint: 'Procure o sapinho verde e a folha verde!',
            explanation: 'Great job! GREEN = Verde!',
            gridItems: [
              { id: 'e1', emoji: '🐸', label: 'GREEN Frog', isTarget: true },
              { id: 'e2', emoji: '🍎', label: 'RED Apple', isTarget: false },
              { id: 'e3', emoji: '🌿', label: 'GREEN Leaf', isTarget: true },
              { id: 'e4', emoji: '🌻', label: 'YELLOW Flower', isTarget: false },
              { id: 'e5', emoji: '🐋', label: 'BLUE Whale', isTarget: false },
              { id: 'e6', emoji: '🍊', label: 'ORANGE Fruit', isTarget: false },
            ],
          },
        ],
      },
    ],
  },
  {
    gradeKey: '3_ano',
    gradeLabel: '3º Ano (3ª Série)',
    ageRange: '8 a 9 anos',
    summary: 'Ortografia (M antes de P/B, R/RR), tabuada visual (2, 3, 5) e problemas em 2 etapas.',
    missions: [
      {
        id: 'g3-ortografia-mpb',
        title: '3º Ano · Detetive da Ortografia (M antes de P e B)',
        subject: 'Português · Ortografia',
        format: 'visual',
        badgeIcon: '✍️',
        badgeName: 'Olho Ortográfico',
        estimatedMinutes: 5,
        description: 'Regra prática do M antes de P e B com caça-palavras corretas.',
        steps: [
          {
            id: 'g3-o-1',
            kind: 'visual_grid',
            contextText: 'Regra de ouro: antes de P e B usamos sempre a letra M! Encontre as 3 palavras escritas CERTO:',
            highlightWord: 'antes de P e B usamos sempre a letra M',
            prompt: 'Toque nas 3 palavras corretas:',
            hint: 'Olhe a letra que vem antes do P ou do B — precisa ser M!',
            explanation: 'Perfeito! CAMPO, BOMBEIRO e TAMBOR usam M antes de P e B.',
            gridItems: [
              { id: 'o1', emoji: '🌾', label: 'CAMPO', isTarget: true },
              { id: 'o2', emoji: '❌', label: 'CANPO', isTarget: false },
              { id: 'o3', emoji: '🚒', label: 'BOMBEIRO', isTarget: true },
              { id: 'o4', emoji: '❌', label: 'BONBEIRO', isTarget: false },
              { id: 'o5', emoji: '🥁', label: 'TAMBOR', isTarget: true },
              { id: 'o6', emoji: '❌', label: 'TANBOR', isTarget: false },
            ],
          },
        ],
      },
      {
        id: 'g3-tabuada-visual',
        title: '3º Ano · Multiplicação sem Decoreba',
        subject: 'Matemática · Multiplicação',
        format: 'micropassos',
        badgeIcon: '✖️',
        badgeName: 'Construtor da Tabuada',
        estimatedMinutes: 6,
        description: 'Compreender multiplicação como grupos iguais e sequência de múltiplos.',
        steps: [
          {
            id: 'g3-t-1',
            kind: 'choice',
            contextText: 'Multiplicar é somar grupos iguais! Temos 3 cestas com 4 maçãs em cada cesta (4 + 4 + 4).',
            highlightWord: '3 cestas com 4 maçãs',
            prompt: 'Quanto é 3 × 4?',
            hint: 'Some 4 + 4 = 8, e depois 8 + 4 = ...',
            explanation: 'Isso! 3 grupos de 4 = 12 maçãs (3 × 4 = 12).',
            options: ['7 maçãs', '12 maçãs', '16 maçãs'],
            correctIndex: 1,
          },
          {
            id: 'g3-t-2',
            kind: 'sequence',
            contextText: 'Conte de 5 em 5 para subir a trilha da tabuada do 5!',
            prompt: 'Toque na ordem certa de 5 em 5:',
            hint: '5, depois +5 dá 10, +5 dá 15, +5 dá 20!',
            explanation: 'Dominou a tabuada do 5: 5 → 10 → 15 → 20!',
            sequenceItems: [
              { id: 'm15', emoji: '🖐️', label: '15' },
              { id: 'm5', emoji: '🖐️', label: '5' },
              { id: 'm20', emoji: '🖐️', label: '20' },
              { id: 'm10', emoji: '🖐️', label: '10' },
            ],
            correctOrder: ['m5', 'm10', 'm15', 'm20'],
          },
        ],
      },
      {
        id: 'g3-problema-2passos',
        title: '3º Ano · Problema de Troco em 2 Passos',
        subject: 'Matemática · Problemas',
        format: 'micropassos',
        badgeIcon: '🪙',
        badgeName: 'Mestre do Troco',
        estimatedMinutes: 5,
        description: 'Resolver compra + troco dividindo em 2 etapas simples.',
        steps: [
          {
            id: 'g3-p-1',
            kind: 'choice',
            contextText: 'Leo comprou um suco de R$ 6 e um pão de queijo de R$ 5. Pagou com uma nota de R$ 20.',
            highlightWord: 'suco de R$ 6 e um pão de queijo de R$ 5',
            prompt: 'Passo 1: Quanto Leo gastou ao todo na compra (6 + 5)?',
            hint: 'Primeiro some apenas os dois lanches: 6 + 5.',
            explanation: 'Ótimo! Passo 1 concluído: a compra deu R$ 11.',
            options: ['R$ 10', 'R$ 11', 'R$ 12'],
            correctIndex: 1,
          },
          {
            id: 'g3-p-2',
            kind: 'choice',
            contextText: 'A compra deu R$ 11 e Leo entregou uma nota de R$ 20.',
            highlightWord: 'nota de R$ 20',
            prompt: 'Passo 2: Quanto ele recebeu de TROCO (20 - 11)?',
            hint: 'Conte quanto falta do 11 para chegar no 20!',
            explanation: 'Perfeito! Do 11 até o 20 faltam R$ 9 de troco!',
            options: ['R$ 8', 'R$ 9', 'R$ 11'],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
  {
    gradeKey: '4_ano',
    gradeLabel: '4º Ano (4ª Série)',
    ageRange: '9 a 10 anos',
    summary: 'Frações visuais, divisão exata, ideia principal vs. detalhe no texto.',
    missions: [
      {
        id: 'g4-fracoes-pizza',
        title: '4º Ano · Pizzaria das Frações',
        subject: 'Matemática · Frações',
        format: 'visual',
        badgeIcon: '🍕',
        badgeName: 'Chef das Frações',
        estimatedMinutes: 6,
        description: 'Entender numerador e denominador visualmente.',
        steps: [
          {
            id: 'g4-f-1',
            kind: 'choice',
            contextText: 'Uma pizza foi cortada em 4 FATIAS IGUAIS e Marina comeu 1 fatia.',
            highlightWord: '4 FATIAS IGUAIS',
            prompt: 'Qual fração representa a fatia que Marina comeu?',
            hint: 'Embaixo vai o total de partes (4) e em cima quantas ela comeu (1)!',
            explanation: 'Exato! 1/4 (um quarto) da pizza.',
            options: ['1/2 (metade)', '1/4 (um quarto)', '3/4 (três quartos)'],
            correctIndex: 1,
          },
          {
            id: 'g4-f-2',
            kind: 'choice',
            contextText: 'Se a pizza tinha 4 fatias e Marina comeu 1, SOBRARAM 3 fatias na caixa.',
            highlightWord: 'SOBRARAM 3',
            prompt: 'Qual fração da pizza SOBROU na caixa?',
            hint: 'Sobraram 3 partes de um total de 4 partes!',
            explanation: 'Show! Sobraram 3/4 (três quartos) da pizza.',
            options: ['3/4', '1/3', '4/3'],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g4-ideia-principal',
        title: '4º Ano · Ideia Principal vs. Detalhe',
        subject: 'Português · Leitura Crítica',
        format: 'narrativa',
        badgeIcon: '📰',
        badgeName: 'Leitor Estrategista',
        estimatedMinutes: 5,
        description: 'Separar o assunto central de um parágrafo dos exemplos secundários.',
        steps: [
          {
            id: 'g4-ip-1',
            kind: 'choice',
            contextText: 'As abelhas são essenciais para a natureza. Ao visitar flores como girassóis e laranjeiras, elas levam o pólen e ajudam a produzir grande parte dos alimentos que comemos.',
            highlightWord: 'essenciais para a natureza',
            prompt: 'Qual é a IDEIA PRINCIPAL desse texto?',
            hint: 'Procure a frase que resume o texto todo, e não só o exemplo de uma flor.',
            explanation: 'Muito bem! Girassóis e laranjeiras são exemplos; a ideia central é a importância das abelhas na produção de alimentos.',
            options: [
              'As abelhas são fundamentais para polinizar plantas e gerar alimentos',
              'Os girassóis são flores amarelas muito bonitas',
              'As laranjeiras precisam de bastante chuva',
            ],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g4-divisao-grupos',
        title: '4º Ano · Divisão Justa em Equipes',
        subject: 'Matemática · Divisão',
        format: 'micropassos',
        badgeIcon: '➗',
        badgeName: 'Mestre da Divisão',
        estimatedMinutes: 5,
        description: 'Relacionar divisão com a tabuada inversa.',
        steps: [
          {
            id: 'g4-dv-1',
            kind: 'choice',
            contextText: 'A professora vai repartir IGUALMENTE 24 livros entre 4 mesas da sala.',
            highlightWord: 'IGUALMENTE 24 livros entre 4',
            prompt: 'Quantos livros cada mesa vai receber (24 ÷ 4)?',
            hint: 'Pense na tabuada do 4: 4 vezes quanto dá 24?',
            explanation: 'Certeiro! 4 × 6 = 24, então 24 ÷ 4 = 6 livros por mesa.',
            options: ['5 livros', '6 livros', '8 livros'],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
  {
    gradeKey: '5_ano',
    gradeLabel: '5º Ano (5ª Série)',
    ageRange: '10 a 11 anos',
    summary: 'Porcentagem visual (50%, 25%, 10%), inferência leitora e estratégia de prova.',
    missions: [
      {
        id: 'g5-porcentagem-visual',
        title: '5º Ano · Porcentagem sem Mistério (50%, 25%, 10%)',
        subject: 'Matemática · Porcentagem',
        format: 'micropassos',
        badgeIcon: '📊',
        badgeName: 'Estrategista dos 100%',
        estimatedMinutes: 6,
        description: 'Calcular porcentagens rápidas usando metade, metade da metade e divisão por 10.',
        steps: [
          {
            id: 'g5-pc-1',
            kind: 'choice',
            contextText: 'Truque mental: 50% é sempre a METADE, e 25% é a METADE DA METADE! Um jogo custa R$ 80 e está com 25% de desconto.',
            highlightWord: '25% de desconto',
            prompt: 'Passo 1: Qual é o valor do desconto (25% de R$ 80)?',
            hint: 'Metade de 80 é 40 (50%). A metade de 40 é...',
            explanation: 'Perfeito! Metade de 80 = 40; metade de 40 = R$ 20 de desconto!',
            options: ['R$ 10', 'R$ 20', 'R$ 40'],
            correctIndex: 1,
          },
          {
            id: 'g5-pc-2',
            kind: 'choice',
            contextText: 'O jogo custava R$ 80 e teve R$ 20 de desconto.',
            prompt: 'Passo 2: Qual será o preço FINAL a pagar (80 - 20)?',
            hint: 'Tire o desconto de R$ 20 do preço original de R$ 80.',
            explanation: 'Excelente! Preço final: R$ 60. Você resolveu porcentagem de cabeça!',
            options: ['R$ 55', 'R$ 60', 'R$ 65'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g5-inferencia-causa',
        title: '5º Ano · Pistas Implícitas & Inferência',
        subject: 'Português · Interpretação Avançada',
        format: 'narrativa',
        badgeIcon: '🕵️',
        badgeName: 'Leitor de Entrelinhas',
        estimatedMinutes: 5,
        description: 'Descobrir informações que o texto mostra por pistas sem dizer diretamente.',
        steps: [
          {
            id: 'g5-in-1',
            kind: 'choice',
            contextText: 'Assim que abriu a janela, Tiago guardou o skate, vestiu a capa impermeável e pegou o guarda-chuva antes de sair.',
            highlightWord: 'guardou o skate, vestiu a capa impermeável',
            prompt: 'Mesmo sem o texto dizer a palavra, o que podemos concluir sobre o tempo lá fora?',
            hint: 'Olhe as 3 pistas juntas: desistiu do skate + capa impermeável + guarda-chuva.',
            explanation: 'Leitura de entrelinhas perfeita! As pistas mostram que estava chovendo ou prestes a chover.',
            options: [
              'Estava fazendo um sol muito forte de verão',
              'Estava chovendo (ou começando a chover)',
              'Tiago ia participar de um campeonato de natação',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g5-plano-prova',
        title: '5º Ano · Estratégia Calma para Dia de Prova',
        subject: 'Funções Executivas & Estudo',
        format: 'micropassos',
        badgeIcon: '🏆',
        badgeName: 'Mestre das Provas',
        estimatedMinutes: 5,
        description: 'Organização de tempo e controle de ansiedade durante avaliações escolares.',
        steps: [
          {
            id: 'g5-pp-1',
            kind: 'sequence',
            contextText: 'Monte a estratégia inteligente que evita travar em uma questão difícil na prova!',
            prompt: 'Toque do 1º ao 4º passo:',
            hint: 'Comece respirando e lendo com atenção, garanta as questões que já sabe, depois volte nas difíceis e revise no final!',
            explanation: 'Estratégia de campeão! Nunca travar na mais difícil primeiro protege sua calma e seu tempo.',
            sequenceItems: [
              { id: 'p3', emoji: '🧩', label: 'Voltar com calma nas questões mais difíceis' },
              { id: 'p1', emoji: '🫧', label: 'Respirar fundo e grifar as palavras-chave' },
              { id: 'p4', emoji: '✅', label: 'Conferir se não deixou nenhuma em branco' },
              { id: 'p2', emoji: '⚡', label: 'Resolver primeiro as questões que já domina' },
            ],
            correctOrder: ['p1', 'p2', 'p3', 'p4'],
          },
        ],
      },
    ],
  },
];

export function getGradePack(gradeKey: string): GradeCurriculumPack {
  return GRADE_CURRICULUM_POOL.find((g) => g.gradeKey === gradeKey) || GRADE_CURRICULUM_POOL[0];
}
