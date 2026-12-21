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
    title: 'Hábitos de Estudo & Autonomia (Sem Laudo)',
    subtitle: 'Leitura de comando, prática de recuperação ativa e síntese de ideias',
    badge: '📚 Sem Laudo',
    recommendedFor: 'Qualquer aluno de reforço ou acompanhamento para estruturar hábito de estudo e autonomia.',
    defaultSpeechRate: 1,
    learningProfile: {
      summary: 'Psicopedagogia Preventiva · Autonomia e Estratégias de Estudo',
      strengths: [
        'Capacidade de aprender por múltiplos canais (visual, auditivo, passos e narrativa)',
        'Consolidação consistente com revisões espaçadas D+1',
      ],
      focus_areas: [
        'Decodificação atenta de comandos antes da execução',
        'Estudo ativo por recordação em vez de releitura passiva',
      ],
      accommodations: [
        'Blocos estruturados de 6 a 8 minutos com objetivo explícito',
        'Revisão D+1 automática para retenção de longo prazo',
      ],
    },
    missions: [
      {
        id: 'pool-base-enunciado',
        title: 'Aula 1 · Tradutor de Comandos & Palavras-Pista',
        subject: 'Psicopedagogia · Compreensão',
        format: 'micropassos',
        difficultyLevel: 'iniciante',
        badgeIcon: '🧭',
        badgeName: 'Tradutor de Comandos',
        estimatedMinutes: 6,
        cognitiveDomain: 'Decodificação Estratégica de Problemas (Heurística de Polya)',
        scientificBasis: 'Resolução de Problemas (George Polya) · Metacognição (Flavell)',
        schoolTransferTip:
          'Antes de fazer qualquer conta no caderno, grife a palavra que indica a transformação (ganhou, perdeu, repartiu, diferença).',
        description: 'Ensina a identificar a operação exigida pelo enunciado antes de olhar para os números.',
        steps: [
          {
            id: 'pb-1',
            kind: 'choice',
            contextText:
              'Marina tinha 18 figurinhas no álbum e TROCOU 5 repetidas por 5 novas com a prima. Quantas figurinhas ela tem agora no álbum?',
            highlightWord: 'TROCOU 5 repetidas por 5 novas',
            prompt: 'Passo 1: Se ela entregou 5 e recebeu 5 no lugar, o total de figurinhas dela:',
            hint: 'Saiu 5 e entrou 5! A quantidade total aumentou, diminuiu ou continuou igual?',
            explanation: 'Perfeito! Quem lê correndo soma 18 + 5 + 5, mas você entendeu o sentido de TROCAR (continua 18!).',
            options: ['Aumentou para 28', 'Continuou exatamente 18', 'Diminuiu para 13'],
            correctIndex: 1,
          },
          {
            id: 'pb-2',
            kind: 'choice',
            contextText:
              'Agora compare: "Lucas tem 14 livros e Sofia tem 9 livros. Quantos livros Lucas tem A MAIS que Sofia?"',
            highlightWord: 'A MAIS que',
            prompt: 'Pegadinha clássica: a expressão "quantos A MAIS" em uma comparação pede qual conta?',
            hint: 'Queremos saber a DIFERENÇA entre 14 e 9, não juntar os livros dos dois!',
            explanation: 'Excelente! "Quantos a mais" compara dois valores, então fazemos SUBTRAÇÃO (14 - 9 = 5).',
            options: ['Soma (14 + 9)', 'Subtração para achar a diferença (14 - 9)', 'Multiplicação (14 × 9)'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-base-recuperacao',
        title: 'Aula 2 · Estudo Ativo: Recordar Sem Olhar',
        subject: 'Psicopedagogia · Memória',
        format: 'narrativa',
        difficultyLevel: 'intermediario',
        badgeIcon: '🧠',
        badgeName: 'Memória Ativa',
        estimatedMinutes: 7,
        cognitiveDomain: 'Prática de Recuperação Ativa (Retrieval Practice)',
        scientificBasis: 'Estratégias de Estudo de Alta Evidência (Dunlosky et al., 2013 · Roediger & Karpicke)',
        schoolTransferTip:
          'Depois de ler uma página do livro da escola, feche o livro por 30 segundos e explique em voz alta 2 coisas que acabou de ler.',
        description: 'Treina recuperar informações da memória logo após a leitura, superando a ilusão da releitura passiva.',
        steps: [
          {
            id: 'pbr-1',
            kind: 'choice',
            contextText:
              'Leia com atenção este mini-texto informativo:\n"Os mamíferos marinhos, como baleias e golfinhos, vivem na água, mas precisam subir à superfície para respirar ar pelos pulmões, diferente dos peixes que usam brânquias."',
            highlightWord: 'pulmões',
            prompt: 'Pense sem reler correndo: por que baleias e golfinhos precisam subir à superfície?',
            hint: 'Lembre da diferença entre eles e os peixes: qual órgão eles usam para respirar?',
            explanation: 'Ótima retenção! Eles respiram ar pelos pulmões (enquanto peixes usam brânquias).',
            options: [
              'Porque respiram pela pele fora da água',
              'Porque respiram ar pelos pulmões',
              'Porque usam brânquias apenas no sol',
            ],
            correctIndex: 1,
          },
          {
            id: 'pbr-2',
            kind: 'sequence',
            contextText: 'Monte o ciclo de Estudo Ativo comprovado pela ciência para estudar para provas:',
            prompt: 'Ordene do 1º ao 4º passo:',
            hint: 'Ler um trecho curto → Fechar o livro → Explicar com suas palavras → Conferir o que faltou.',
            explanation: 'Perfeito! Fechar o livro e tentar lembrar fixa 3x mais que só passar marca-texto.',
            sequenceItems: [
              { id: 's1', emoji: '📖', label: '1. Ler 1 tópico curto com foco' },
              { id: 's2', emoji: '📕', label: '2. Fechar o caderno/livro' },
              { id: 's3', emoji: '🗣️', label: '3. Explicar com as próprias palavras' },
              { id: 's4', emoji: '✅', label: '4. Abrir e conferir se esqueceu algo' },
            ],
            correctOrder: ['s1', 's2', 's3', 's4'],
          },
        ],
      },
      {
        id: 'pool-base-sintese',
        title: 'Aula 3 · Síntese: Ideia Central vs. Detalhe',
        subject: 'Psicopedagogia · Síntese',
        format: 'visual',
        difficultyLevel: 'avancado',
        badgeIcon: '📝',
        badgeName: 'Mestre da Síntese',
        estimatedMinutes: 7,
        cognitiveDomain: 'Compreensão Macroestrutural & Seleção de Informação Relevante',
        scientificBasis: 'Modelo de Compreensão Textual (Kintsch & van Dijk)',
        schoolTransferTip:
          'Ao fazer resumo, nunca copie o parágrafo inteiro: escolha no máximo 3 palavras-chave por parágrafo.',
        description: 'Desenvolve a capacidade de separar a tese principal de um texto dos exemplos acessórios.',
        steps: [
          {
            id: 'pbs-1',
            kind: 'choice',
            contextText:
              '"Dormir bem é essencial para fixar o que estudamos. Durante o sono profundo, o cérebro organiza as memórias do dia, como fórmulas, histórias e novas palavras, descartando o que não importa."',
            highlightWord: 'organiza as memórias',
            prompt: 'Se você pudesse anotar APENAS 1 frase no seu resumo de estudo, qual guarda a ideia central?',
            hint: 'Escolha a afirmação que explica o papel principal do sono na aprendizagem.',
            explanation: 'Síntese cirúrgica! Fórmulas e histórias eram apenas exemplos do que o cérebro organiza.',
            options: [
              'O sono profundo consolida e organiza na memória o que aprendemos no dia',
              'Fórmulas e histórias novas são estudadas na escola',
              'Dormir serve apenas para descansar as pernas',
            ],
            correctIndex: 0,
          },
        ],
      },
    ],
  },
  {
    key: 'tdah_atencao',
    title: 'TDAH · Controle Atencional & Autorregulação',
    subtitle: 'Filtro anti-ruído, micro-metas de iniciação e dupla checagem anti-impulso',
    badge: '🎯 TDAH / Foco',
    recommendedFor: 'Crianças com desatenção, impulsividade ou dificuldade de iniciar e revisar tarefas escolares.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Intervenção em TDAH & Funções Executivas (Barkley · PIAFEx)',
      strengths: [
        'Excelente engajamento quando a meta é curta, clara e com retorno imediato',
        'Boa capacidade criativa quando o ambiente reduz estímulos concorrentes',
      ],
      focus_areas: [
        'Filtragem de distratores visuais e verbais próximos ao alvo',
        'Freio inibitório antes da resposta e iniciação de tarefas longas',
      ],
      accommodations: [
        '1 foco por tela em janelas de 5–7 min com Pausa da Calma',
        'Circular sinais matemáticos e palavras negativas antes de responder',
      ],
    },
    missions: [
      {
        id: 'pool-tdah-detetive',
        title: 'Aula 1 · Filtro Anti-Ruído: Alvo vs. Distratores Próximos',
        subject: 'Atenção Seletiva',
        format: 'visual',
        difficultyLevel: 'iniciante',
        badgeIcon: '🔍',
        badgeName: 'Filtro Laser',
        estimatedMinutes: 6,
        cognitiveDomain: 'Atenção Seletiva Visual com Inibição de Distratores Semelhantes',
        scientificBasis: 'Attention Process Training (Sohlberg & Mateer) · PIAFEx (Seabra & Dias)',
        schoolTransferTip:
          'Na folha da prova, cubra as questões de baixo com uma folha em branco para seus olhos focarem só na questão atual.',
        description: 'Treina localizar códigos-alvo exatos em meio a distratores visualmente parecidos.',
        steps: [
          {
            id: 'pt-1',
            kind: 'visual_grid',
            contextText: 'Varra da esquerda para a direita. Encontre APENAS os 3 códigos "A2B" (ignore AB2, A28 e 42B):',
            highlightWord: 'A2B',
            prompt: 'Toque nos 3 cartões com "A2B":',
            hint: 'Confira caractere por caractere: letra A, número 2, letra B.',
            explanation: 'Foco laser! Diferenciar A2B de A28 e AB2 treina o filtro contra erros de cópia na sala.',
            gridItems: [
              { id: 'g1', emoji: '🏷️', label: 'AB2', isTarget: false },
              { id: 'g2', emoji: '🏷️', label: 'A2B', isTarget: true },
              { id: 'g3', emoji: '🏷️', label: 'A28', isTarget: false },
              { id: 'g4', emoji: '🏷️', label: '42B', isTarget: false },
              { id: 'g5', emoji: '🏷️', label: 'A2B', isTarget: true },
              { id: 'g6', emoji: '🏷️', label: 'AB2', isTarget: false },
              { id: 'g7', emoji: '🏷️', label: 'A28', isTarget: false },
              { id: 'g8', emoji: '🏷️', label: 'A2B', isTarget: true },
              { id: 'g9', emoji: '🏷️', label: '42B', isTarget: false },
            ],
          },
        ],
      },
      {
        id: 'pool-tdah-rotina',
        title: 'Aula 2 · Micro-Metas: Destravando o Começo da Lição',
        subject: 'Iniciação Executiva',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '🪜',
        badgeName: 'Destravador de Tarefas',
        estimatedMinutes: 6,
        cognitiveDomain: 'Iniciação de Tarefa & Externalização de Etapas (Russell Barkley)',
        scientificBasis: 'Modelo de Autorregulação do TDAH (Russell Barkley) · Dawson & Guare',
        schoolTransferTip:
          'Quando der preguiça ou bloqueio para começar a lição, combine consigo mesmo: "Vou fazer SÓ os primeiros 3 minutos". Começar destrava o cérebro!',
        description: 'Ensina a transformar uma obrigação pesada em micro-passos externos fáceis de iniciar.',
        steps: [
          {
            id: 'ptr-1',
            kind: 'sequence',
            contextText: ' A folha tem 10 exercícios e parece longa demais. Ordene a técnica das Micro-Metas:',
            prompt: 'Coloque os 4 passos na ordem certa:',
            hint: 'Tirar distrações → Cobrir o resto da folha → Resolver só 2 questões → Fazer pausa curta.',
            explanation: 'Excelente! Esconder o excesso e focar em 2 questões por vez reduz a sobrecarga executiva.',
            sequenceItems: [
              { id: 's1', emoji: '📵', label: '1. Afastar celular e brinquedos da mesa' },
              { id: 's2', emoji: '📄', label: '2. Dobrar/cobrir a folha deixando só 2 questões' },
              { id: 's3', emoji: '✏️', label: '3. Resolver essas 2 questões com calma' },
              { id: 's4', emoji: '🫧', label: '4. Respirar 30s e avançar para o próximo par' },
            ],
            correctOrder: ['s1', 's2', 's3', 's4'],
          },
        ],
      },
      {
        id: 'pool-tdah-checagem',
        title: 'Aula 3 · Dupla Checagem Anti-Impulso (Sinais & Negativas)',
        subject: 'Controle Inibitório',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🛑',
        badgeName: 'Guardião da Revisão',
        estimatedMinutes: 7,
        cognitiveDomain: 'Controle Inibitório & Monitoramento Pós-Resposta',
        scientificBasis: 'Funções Executivas (Adele Diamond, 2013)',
        schoolTransferTip:
          'Nunca entregue uma conta sem fazer a "Checagem do Sinal": aponte o lápis para o + ou - e confira se fez a operação certa.',
        description: 'Treina detectar armadilhas de sinal trocado e palavras negativas antes de confirmar a resposta.',
        steps: [
          {
            id: 'ptc-1',
            kind: 'choice',
            contextText:
              'Confira esta folha antes de entregar:\nQuestão A: 20 - 5 = 15\nQuestão B: 12 - 4 = 16\nQuestão C: 9 + 3 = 12',
            highlightWord: 'Questão B',
            prompt: 'Em qual questão aconteceu um erro típico de impulsividade (somou em vez de subtrair)?',
            hint: 'Olhe o sinal de menos (-) em cada questão e confira o resultado!',
            explanation: 'Na mosca! Na Questão B estava 12 - 4 (que dá 8), mas a pressa fez somar 12 + 4 = 16.',
            options: ['Questão A', 'Questão B (fez 12 + 4 em vez de 12 - 4)', 'Questão C'],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
  {
    key: 'leitura_dislexia',
    title: 'Dislexia · Consciência Fonológica & Fluência Leitora',
    subtitle: ' Manipulação fonêmica, pares surdo/sonoro (F/V, P/B, T/D) e leitura fatiada',
    badge: '📖 Leitura / Fonologia',
    recommendedFor: 'Crianças com trocas fonológicas/ortográficas, leitura silabada ou fadiga em textos.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Intervenção Fonológica e Leitura Fatiada (Capovilla & Seabra · Snowling)',
      strengths: [
        'Compreensão oral e raciocínio lógico preservados quando o texto tem apoio de áudio',
        'Ótima resposta ao fatiamento visual de frases curtas',
      ],
      focus_areas: [
        'Consciência fonêmica e discriminação de consoantes surdas/sonoras (F/V, P/B, T/D)',
        'Fluência e retenção de sentido na leitura de frases',
      ],
      accommodations: [
        'Áudio em velocidade calma (0.85x) com leitura acompanhada',
        'Janelas curtas de texto com espaçamento amplo e zero exposição a leitura sob pressão',
      ],
    },
    missions: [
      {
        id: 'pool-disl-rima',
        title: 'Aula 1 · Consciência Fonológica: Sílabas e Sons Finais',
        subject: 'Fonologia · Nível 1',
        format: 'auditivo',
        difficultyLevel: 'iniciante',
        badgeIcon: '🎵',
        badgeName: 'Ouvido Fonológico',
        estimatedMinutes: 6,
        cognitiveDomain: 'Consciência Silábica e Fonêmica (Rota Fonológica)',
        scientificBasis: 'Intervenção Fonológica na Dislexia (Capovilla & Seabra · José Morais)',
        schoolTransferTip:
          'Quando for escrever uma palavra longa no caderno, bata palmas devagar para cada sílaba antes de escrever.',
        description: 'Treina percepção auditiva de rimas, sílabas mediais e segmentação sonora com áudio 0.85x.',
        steps: [
          {
            id: 'pd-1',
            kind: 'choice',
            contextText: 'Ouça em voz alta: se tirarmos a primeira sílaba (CA) da palavra CA-VA-LO, que palavra nova aparece?',
            highlightWord: 'tirarmos a primeira sílaba (CA)',
            prompt: 'CA-VA-LO sem o "CA" vira:',
            hint: 'Fale só as duas últimas sílabas: VA-LO!',
            explanation: 'Muito bem! Manipular pedaços sonoros das palavras fortalece a rota fonológica da leitura.',
            options: ['VALO', 'CALO', 'CAVO'],
            correctIndex: 0,
          },
          {
            id: 'pd-2',
            kind: 'choice',
            contextText: 'Ouça com atenção as palavras: JANELA — PANELA — CANELA.',
            highlightWord: 'NELA',
            prompt: 'O que essas três palavras têm exatamente em comum?',
            hint: 'Escute o finalzinho das três palavras!',
            explanation: 'Perfeito! Só muda o primeiro som (J / P / C) e todo o resto (-ANELA) permanece igual.',
            options: [
              'Começam com a mesma letra',
              'Terminam com o mesmo bloco sonoro (-ANELA)',
              'Têm apenas duas letras',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-disl-pares-minimos',
        title: 'Aula 2 · Pares Surdo/Sonoro: F/V, P/B e T/D',
        subject: 'Ortografia Fonológica',
        format: 'auditivo',
        difficultyLevel: 'intermediario',
        badgeIcon: '🔤',
        badgeName: 'Detetive dos Sons',
        estimatedMinutes: 7,
        cognitiveDomain: 'Discriminação Fonêmica de Pares Mínimos (Traço de Sonoridade)',
        scientificBasis: 'Remediation of Dyslexia (Margaret Snowling & Charles Hulme)',
        schoolTransferTip:
          'Coloque os dedos de leve na garganta: em V, B e D a garganta vibra; em F, P e T sai só o ventinho sem vibrar!',
        description: 'Diferencia pares clássicos de troca na leitura e escrita (FACA/VACA, POTE/BOTE, TIA/DIA).',
        steps: [
          {
            id: 'pdm-1',
            kind: 'choice',
            contextText:
              'Complete a frase escolhendo a palavra cujo som e sentido encaixam:\n"O vento forte apagou a chama da ______ de aniversário."',
            highlightWord: 'chama',
            prompt: 'Qual palavra completa a frase corretamente (cuidado com F vs. V)?',
            hint: 'FELA (com F) não existe aqui; em cima do bolo acendemos a VELA (com V vibrante)!',
            explanation: 'Excelente! Sentir a diferença entre F (sopro) e V (vibração) elimina trocas na escrita.',
            options: ['FELA', 'VELA', 'TELA'],
            correctIndex: 1,
          },
          {
            id: 'pdm-2',
            kind: 'visual_grid',
            contextText: 'Varra com calma usando o áudio se quiser: marque APENAS as 3 palavras escritas CORRETAMENTE:',
            prompt: 'Toque nas 3 palavras reais e corretas:',
            hint: 'Cuidado com trocas entre P/B e T/D (ex.: PIPOCA vs BIBOCA, DENTE vs TENTE no contexto do sorriso).',
            explanation: 'Muito bom! PIPOCA, SAPATO e CADERNO estão grafadas com precisão.',
            gridItems: [
              { id: 'd1', emoji: '🍿', label: 'PIPOCA', isTarget: true },
              { id: 'd2', emoji: '❌', label: 'PIBOCA', isTarget: false },
              { id: 'd3', emoji: '👞', label: 'SAPATO', isTarget: true },
              { id: 'd4', emoji: '❌', label: 'SABADO_ERR', isTarget: false },
              { id: 'd5', emoji: '📓', label: 'CADERNO', isTarget: true },
              { id: 'd6', emoji: '❌', label: 'CATERNO', isTarget: false },
            ],
          },
        ],
      },
      {
        id: 'pool-disl-leitura-fatiada',
        title: 'Aula 3 · Leitura Fatiada por Blocos de Sentido',
        subject: 'Fluência & Compreensão',
        format: 'visual',
        difficultyLevel: 'avancado',
        badgeIcon: '📖',
        badgeName: 'Leitor Fluente',
        estimatedMinutes: 7,
        cognitiveDomain: 'Segmentação Prosódica & Memória de Trabalho Verbal na Leitura',
        scientificBasis: 'Fluência Leitora e Prosódia (Rasinski · National Reading Panel)',
        schoolTransferTip:
          'Em textos longos da escola, faça barrinhas leves a lápis separando os blocos de sentido ("Na manhã seguinte / o jovem explorador / encontrou o mapa").',
        description: 'Reduz o cansaço visual lendo frases divididas em janelas naturais de sentido.',
        steps: [
          {
            id: 'pdl-1',
            kind: 'choice',
            contextText:
              'Leia em 3 pausas calmas:\n[Logo depois da chuva]  /  [as crianças saíram ao pátio]  /  [para observar o arco-íris.]',
            highlightWord: 'Logo depois da chuva',
            prompt: 'QUANDO as crianças saíram ao pátio?',
            hint: 'A resposta está inteira no primeiro bloco entre colchetes!',
            explanation: 'Perfeito! Fatiar a frase em 3 blocos impede que o começo seja esquecido ao chegar no ponto final.',
            options: [
              'Antes da chuva começar',
              'Logo depois que a chuva passou',
              'Durante a noite sem chuva',
            ],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
  {
    key: 'matematica_discalculia',
    title: 'Discalculia · Senso Numérico & Problemas',
    subtitle: 'Decomposição decimal, estimativa na reta numérica e esquema Parte-Todo',
    badge: '🔢 Matemática',
    recommendedFor: 'Crianças com dificuldade em grandezas numéricas, cálculo mental ou interpretação de problemas.',
    defaultSpeechRate: 1,
    learningProfile: {
      summary: 'Intervenção em Senso Numérico e Esquemas Matemáticos (Dehaene · Fuchs)',
      strengths: [
        'Evolui rapidamente quando quantidades abstratas ganham representação visual concreta',
      ],
      focus_areas: [
        'Compreensão de valor posicional (dezena vs. unidade) e estimativa de grandeza',
        'Modelagem de problemas verbais sem cair em palavras-gatilho enganosas',
      ],
      accommodations: [
        'Decompor cálculos em etapas visuais explícitas (dezenas separadas de unidades)',
        'Estimar se o resultado faz sentido antes de aceitar a conta',
      ],
    },
    missions: [
      {
        id: 'pool-mat-escada',
        title: 'Aula 1 · Valor Posicional: Dezenas vs. Unidades',
        subject: 'Senso Numérico',
        format: 'micropassos',
        difficultyLevel: 'iniciante',
        badgeIcon: '🪜',
        badgeName: 'Arquiteto dos Números',
        estimatedMinutes: 6,
        cognitiveDomain: 'Processamento de Magnitude & Sistema Decimal Posicional',
        scientificBasis: 'The Number Sense (Stanislas Dehaene) · Dyscalculia (Brian Butterworth)',
        schoolTransferTip:
          'Lembre sempre: no número 31 o "3" vale 30 (três pacotes de 10), enquanto no 13 o "3" vale só 3 unidades soltas!',
        description: 'Diferencia o valor real de cada algarismo conforme sua posição (31 vs. 13, 42 vs. 24).',
        steps: [
          {
            id: 'pm-1',
            kind: 'choice',
            contextText: 'Compare os números 42 e 24. Eles usam os mesmos algarismos (2 e 4), mas em posições trocadas.',
            highlightWord: '42 e 24',
            prompt: 'Quanto vale o algarismo "4" dentro do número 42?',
            hint: 'No 42, o 4 está na casa das DEZENAS (4 grupos de 10)!',
            explanation: 'Exato! No 42 o 4 vale 40 (quatro dezenas), por isso 42 é bem maior que 24.',
            options: ['Vale apenas 4 unidades', 'Vale 40 (4 dezenas)', 'Vale 400'],
            correctIndex: 1,
          },
          {
            id: 'pm-2',
            kind: 'sequence',
            contextText: 'Ordene estas quantidades da MENOR para a MAIOR olhando primeiro para a casa das dezenas:',
            prompt: 'Toque do menor para o maior:',
            hint: 'Olhe o primeiro dígito de cada número de 2 algarismos: 19, depois 38, 52, 83!',
            explanation: 'Senso numérico afiado: 19 → 38 → 52 → 83!',
            sequenceItems: [
              { id: 'n52', emoji: '🔢', label: '52' },
              { id: 'n19', emoji: '🔢', label: '19' },
              { id: 'n83', emoji: '🔢', label: '83' },
              { id: 'n38', emoji: '🔢', label: '38' },
            ],
            correctOrder: ['n19', 'n38', 'n52', 'n83'],
          },
        ],
      },
      {
        id: 'pool-mat-estimativa',
        title: 'Aula 2 · Detector de Absurdos: Estimativa Inteligente',
        subject: 'Raciocínio Numérico',
        format: 'visual',
        difficultyLevel: 'intermediario',
        badgeIcon: '📏',
        badgeName: 'Radar de Grandeza',
        estimatedMinutes: 6,
        cognitiveDomain: 'Representação Linear na Reta Numérica & Estimativa de Plausibilidade',
        scientificBasis: 'Numerical Estimation & Math Achievement (Robert Siegler)',
        schoolTransferTip:
          'Antes de entregar uma conta na prova, arredonde os números de cabeça (ex.: 49 + 31 é quase 50 + 30 = 80). Se sua conta deu 710, você pega o erro na hora!',
        description: 'Ensina a estimar o tamanho aproximado da resposta para detectar erros de montagem de conta.',
        steps: [
          {
            id: 'pme-1',
            kind: 'choice',
            contextText:
              'Sem armar a conta exata: pense na soma 39 + 21.\nDica de arredondamento: 39 é quase 40, e 21 é quase 20.',
            highlightWord: '39 + 21',
            prompt: 'Usando o Detector de Absurdos, qual é o único resultado possível?',
            hint: 'Quase 40 + quase 20 fica pertinho de 60!',
            explanation: 'Show! 510 e 18 são absurdos — estimar antes protege você contra erros de "vai um" ou conta errada.',
            options: ['18', '60', '510'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-mat-esquema',
        title: 'Aula 3 · Esquema Parte-Todo (Sem Cair em Palavra-Gatilho)',
        subject: 'Resolução de Problemas',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🧩',
        badgeName: 'Estrategista Matemático',
        estimatedMinutes: 7,
        cognitiveDomain: 'Instrução Baseada em Esquemas Matemáticos (Schema-Based Instruction)',
        scientificBasis: 'Schema-Based Instruction for Word Problems (Lynn Fuchs et al.)',
        schoolTransferTip:
          'Nem sempre a palavra "MAIS" no texto significa conta de mais! Desenhe: [Parte 1] + [Parte 2] = [Todo]. Se você já tem o Todo, a conta é de MENOS!',
        description: 'Evita a armadilha de somar só porque viu a palavra "mais" no enunciado.',
        steps: [
          {
            id: 'pms-1',
            kind: 'choice',
            contextText:
              'Atenção à pegadinha:\n"Pedro tinha alguns reais na carteira. Ganhou MAIS R$ 15 da avó e ficou com R$ 40 no total. Quanto Pedro tinha ANTES de ganhar os R$ 15?"',
            highlightWord: 'tinha ANTES',
            prompt: 'Conhecemos o TODO final (40) e uma PARTE (15). Para achar a outra parte inicial, fazemos:',
            hint: '[ ? ] + 15 = 40. Para descobrir quanto faltava para 40, tiramos 15 de 40!',
            explanation: 'Brilhante! Mesmo aparecendo "MAIS R$ 15" no texto, como queríamos o valor inicial fazemos 40 - 15 = R$ 25.',
            options: [
              '40 + 15 = R$ 55 (caiu na palavra "mais")',
              '40 - 15 = R$ 25 (achou a parte inicial correta)',
              '15 + 15 = R$ 30',
            ],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
  {
    key: 'ansiedade_regulacao',
    title: 'Ansiedade Escolar & Regulação Emocional',
    subtitle: 'Pausa fisiológica 3-2-4, mentalidade de crescimento ("ainda") e protocolo anti-branco',
    badge: '🫧 Regulação & Calma',
    recommendedFor: 'Crianças com autocobrança excessiva, medo de errar, choro na lição ou "branco" em provas.',
    defaultSpeechRate: 0.85,
    learningProfile: {
      summary: 'Autorregulação Emocional e Enfrentamento Escolar (Gross · Dweck)',
      strengths: [
        'Comprometimento elevado e ótimo desempenho quando a pressão de tempo é removida',
      ],
      focus_areas: [
        'Reconhecimento precoce de tensão fisiológica e tolerância construtiva ao erro',
        'Estratégia concreta de enfrentamento quando ocorre bloqueio ("branco") em prova',
      ],
      accommodations: [
        'Iniciar sessões validando esforço/estratégia em vez de nota ou rapidez',
        'Aplicar Pausa Respiratória 3-2-4 e técnica de pular temporariamente a questão bloqueada',
      ],
    },
    missions: [
      {
        id: 'pool-ans-termometro',
        title: 'Aula 1 · Termômetro da Calma & Pausa 3-2-4',
        subject: 'Regulação Fisiológica',
        format: 'narrativa',
        difficultyLevel: 'iniciante',
        badgeIcon: '🫧',
        badgeName: 'Guardião da Calma',
        estimatedMinutes: 5,
        cognitiveDomain: 'Interocepção & Regulação Autonômica antes da Tarefa Cognitiva',
        scientificBasis: 'Process Model of Emotion Regulation (James Gross)',
        schoolTransferTip:
          'Quando o coração acelerar na lição ou prova, solte o ar mais devagar do que puxou (puxa em 3s, segura 2s, solta devagar em 4s). Isso avisa o cérebro que você está seguro!',
        description: 'Ensina a reconhecer sinais físicos de ansiedade escolar e destravar o foco pela respiração 3-2-4.',
        steps: [
          {
            id: 'pat-1',
            kind: 'sequence',
            contextText:
              'Clara abriu o caderno, viu uma matéria nova e sentiu um nó na barriga. Coloque em ordem o protocolo de regulação que devolve a clareza mental:',
            prompt: 'Ordene os 3 passos de regulação:',
            hint: 'Primeiro perceber o sinal e pausar → Fazer a respiração 3-2-4 → Começar só pela primeira linha.',
            explanation: 'Perfeito! Quando acalmamos o corpo primeiro, a memória de trabalho volta a funcionar.',
            sequenceItems: [
              { id: 'a1', emoji: '🛑', label: '1. Pausar o lápis ao notar o aperto/pressa' },
              { id: 'a2', emoji: '🫧', label: '2. Respirar 3s puxando, 2s segurando e 4s soltando' },
              { id: 'a3', emoji: '👣', label: '3. Ler apenas a 1ª frase sem olhar o resto da página' },
            ],
            correctOrder: ['a1', 'a2', 'a3'],
          },
        ],
      },
      {
        id: 'pool-ans-ainda',
        title: 'Aula 2 · O Poder do "AINDA": Reestruturando o Erro',
        subject: 'Mentalidade & Autoconfiança',
        format: 'narrativa',
        difficultyLevel: 'intermediario',
        badgeIcon: '🌱',
        badgeName: 'Mente que Cresce',
        estimatedMinutes: 6,
        cognitiveDomain: 'Reestruturação Cognitiva & Mentalidade de Crescimento (Growth Mindset)',
        scientificBasis: 'Mindset: The New Psychology of Success (Carol Dweck, Stanford)',
        schoolTransferTip:
          'Sempre que vier a frase "Eu não sei fazer isso", troque por "Eu AINDA estou treinando o truque para fazer isso".',
        description: 'Substitui pensamentos rígidos de incapacidade por autodiálogo construtivo diante de matérias difíceis.',
        steps: [
          {
            id: 'paa-1',
            kind: 'choice',
            contextText:
              'Ao errar um exercício novo de matemática, vieram 3 pensamentos. Qual deles protege a confiança e ajuda o cérebro a continuar aprendendo?',
            highlightWord: 'AINDA',
            prompt: 'Escolha o pensamento de Mentalidade de Crescimento:',
            hint: 'Procure a frase que trata a habilidade como treino em evolução ("ainda").',
            explanation: 'Exato! O erro não mede inteligência — ele apenas mostra qual passo ainda precisa de treino.',
            options: [
              '"Eu sou ruim em matemática e nunca vou aprender."',
              '"Eu AINDA não peguei esse passo; vou olhar a dica e testar outro caminho."',
              '"Vou fechar o caderno e desistir."',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'pool-ans-antibranco',
        title: 'Aula 3 · Protocolo Anti-Branco em Dia de Prova',
        subject: 'Enfrentamento de Avaliação',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🛡️',
        badgeName: 'Escudo Anti-Branco',
        estimatedMinutes: 6,
        cognitiveDomain: 'Flexibilidade Executiva sob Estresse Avaliativo',
        scientificBasis: 'Terapia Cognitivo-Comportamental aplicada à Ansiedade de Desempenho Escolar',
        schoolTransferTip:
          'Deu branco na Questão 1 da prova? Faça uma estrelinha nela, pule para uma fácil que você sabe e volte depois — acertar uma fácil "religa" a memória!',
        description: 'Dá à criança um plano concreto e testado para destravar quando dá "branco" em uma prova.',
        steps: [
          {
            id: 'pab-1',
            kind: 'choice',
            contextText:
              'Você recebeu a prova, leu a Questão 1 e deu "branco" (parece que esqueceu tudo). O relógio está correndo.',
            highlightWord: 'deu "branco"',
            prompt: 'Qual atitude do Protocolo Anti-Branco destrava sua memória mais rápido?',
            hint: 'Ficar 20 minutos travado na Questão 1 aumenta a ansiedade; resolver uma questão fácil primeiro acalma o cérebro!',
            explanation: 'Estratégia profissional! Resolver primeiro o que você domina baixa a adrenalina e destrava a memória da questão difícil.',
            options: [
              'Ficar encarando a Questão 1 em pânico até acabar o tempo da prova',
              'Marcar um asterisco na Questão 1, respirar 3-2-4, resolver duas questões fáceis primeiro e voltar nela depois',
              'Chutar a prova inteira em 2 minutos para sair logo da sala',
            ],
            correctIndex: 1,
          },
        ],
      },
    ],
  },
];

export function getPoolProfile(key: string): TrailProfilePreset {
  return TRAIL_PROFILES_POOL.find((p) => p.key === key) || TRAIL_PROFILES_POOL[0];
}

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
// REPOSITÓRIO CURRICULAR COMPLETO: 1º AO 5º ANO (REFORÇO ESCOLAR · BNCC)
// 4 Aulas Progressivas por Série (Nível 1 → Nível 2 → Nível 2 → Nível 3) = 20 Aulas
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
    summary: 'Alfabetização fonológica, formação de sílabas, senso numérico até 10 e problemas visuais.',
    missions: [
      {
        id: 'g1-sons-letras',
        title: '1º Ano · Aula 1: Sons Iniciais e Rimas',
        subject: 'Português · Alfabetização',
        format: 'auditivo',
        difficultyLevel: 'iniciante',
        badgeIcon: '🔤',
        badgeName: 'Detetive das Letras',
        estimatedMinutes: 5,
        cognitiveDomain: 'Consciência Fonológica Inicial (Aliteração e Rima)',
        scientificBasis: 'BNCC (EF01LP05 / EF01LP07) · Alfabetização Fônica (Capovilla & Seabra)',
        schoolTransferTip: 'Peça à criança para falar a palavra bem devagar esticando o primeiro som (MMM-açã).',
        description: 'Identificar o som inicial e rimas de palavras cotidianas com apoio auditivo.',
        steps: [
          {
            id: 'g1-sl-1',
            kind: 'visual_grid',
            contextText: 'Toque em "Ouvir" e fale o nome das figuras. Encontre as 2 que começam com o som da letra M:',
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
        id: 'g1-silabas-palavras',
        title: '1º Ano · Aula 2: Juntando Sílabas para Formar Palavras',
        subject: 'Português · Escrita Inicial',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '🧩',
        badgeName: 'Construtor de Palavras',
        estimatedMinutes: 5,
        cognitiveDomain: 'Síntese Silábica & Princípio Alfabético',
        scientificBasis: 'BNCC (EF01LP06 / EF01LP08) · Psicogênese e Fonologia (Morais)',
        schoolTransferTip: 'Use tampinhas ou pedacinhos de papel com sílabas para montar palavras na mesa.',
        description: 'Ordenar sílabas simples (CV) na sequência sonora correta para formar palavras.',
        steps: [
          {
            id: 'g1-sp-1',
            kind: 'sequence',
            contextText: 'Junte os 3 pedacinhos sonoros na ordem certa para escrever a palavra SAPATO:',
            highlightWord: 'SAPATO',
            prompt: 'Toque nas sílabas na ordem SA → PA → TO:',
            hint: 'Fale batendo palma: 1º SA, 2º PA, 3º TO!',
            explanation: 'Isso! SA - PA - TO formou a palavra completa!',
            sequenceItems: [
              { id: 'to', emoji: '3️⃣', label: 'TO' },
              { id: 'sa', emoji: '1️⃣', label: 'SA' },
              { id: 'pa', emoji: '2️⃣', label: 'PA' },
            ],
            correctOrder: ['sa', 'pa', 'to'],
          },
        ],
      },
      {
        id: 'g1-contando-10',
        title: '1º Ano · Aula 3: Quantidades, Ordem e Soma até 10',
        subject: 'Matemática · Senso Numérico',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '🖐️',
        badgeName: 'Amigo dos Números',
        estimatedMinutes: 5,
        cognitiveDomain: 'Cardinalidade, Ordinalidade e Composição Aditiva até 10',
        scientificBasis: 'BNCC (EF01MA04 / EF01MA06) · Senso Numérico (Dehaene)',
        schoolTransferTip: 'Treine "amigos do 10" nos dedos (7 + 3, 6 + 4, 5 + 5) para criar base de cálculo mental.',
        description: 'Contagem concreta, composição de somas até 10 e ordenação crescente.',
        steps: [
          {
            id: 'g1-c-1',
            kind: 'choice',
            contextText: 'Ana tem 6 morangos e precisa completar 10 morangos na cestinha.',
            highlightWord: 'completar 10',
            prompt: 'Quantos morangos FALTAM para chegar de 6 até 10?',
            hint: 'Guarde 6 na cabeça e levante dedos contando: 7, 8, 9, 10!',
            explanation: 'Muito bem! Faltam 4 morangos (6 + 4 = 10).',
            options: ['3 morangos', '4 morangos', '5 morangos'],
            correctIndex: 1,
          },
          {
            id: 'g1-c-2',
            kind: 'sequence',
            contextText: 'Coloque os números em fila do MENOR para o MAIOR:',
            prompt: 'Toque do menor para o maior:',
            hint: 'Começa no 2 e termina no 10!',
            explanation: 'Fila certinha: 2 → 5 → 8 → 10!',
            sequenceItems: [
              { id: 'n8', emoji: '8️⃣', label: '8' },
              { id: 'n2', emoji: '2️⃣', label: '2' },
              { id: 'n10', emoji: '🔟', label: '10' },
              { id: 'n5', emoji: '5️⃣', label: '5' },
            ],
            correctOrder: ['n2', 'n5', 'n8', 'n10'],
          },
        ],
      },
      {
        id: 'g1-problemas-visuais',
        title: '1º Ano · Aula 4: Problemas de Juntar vs. Tirar',
        subject: 'Matemática · Problemas',
        format: 'narrativa',
        difficultyLevel: 'avancado',
        badgeIcon: '🧮',
        badgeName: 'Solucionador Mirim',
        estimatedMinutes: 6,
        cognitiveDomain: 'Compreensão de Situações Aditivas e Subtrativas',
        scientificBasis: 'BNCC (EF01MA08) · Campos Conceituais Aditivos (Gérard Vergnaud)',
        schoolTransferTip: 'Peça para a criança desenhar bolinhas e riscar as que "saíram" nas contas de tirar.',
        description: 'Diferenciar situações de acrescentar e retirar em histórias curtas.',
        steps: [
          {
            id: 'g1-pv-1',
            kind: 'choice',
            contextText: 'Havia 9 passarinhos no galho. Voaram 4 passarinhos embora.',
            highlightWord: 'Voaram 4',
            prompt: 'Quantos passarinhos FICARAM no galho (9 - 4)?',
            hint: 'Se voaram embora, a quantidade diminuiu: tire 4 de 9!',
            explanation: 'Excelente! 9 - 4 = 5 passarinhos ficaram no galho.',
            options: ['5 passarinhos', '13 passarinhos', '4 passarinhos'],
            correctIndex: 0,
          },
        ],
      },
    ],
  },
  {
    gradeKey: '2_ano',
    gradeLabel: '2º Ano (2ª Série)',
    ageRange: '7 a 8 anos',
    summary: 'Compreensão de frases, ortografia (R/RR e sílabas complexas), dezenas até 100 e comparação.',
    missions: [
      {
        id: 'g2-palavra-chave',
        title: '2º Ano · Aula 1: Leitura de Frases & Palavra-Chave',
        subject: 'Português & Interpretação',
        format: 'visual',
        difficultyLevel: 'iniciante',
        badgeIcon: '🔍',
        badgeName: 'Caçador de Pistas',
        estimatedMinutes: 5,
        cognitiveDomain: 'Compreensão Literal & Foco na Restrição do Comando',
        scientificBasis: 'BNCC (EF02LP12 / EF12LP04) · Leitura Estratégica',
        schoolTransferTip: 'Sublinhe sempre a palavra que restringe a pergunta antes de marcar X na alternativa.',
        description: 'Localizar a informação-chave em frases curtas e classificar categorias.',
        steps: [
          {
            id: 'g2-pk-1',
            kind: 'choice',
            contextText: 'Atenção na restrição: Qual destes animais vive NA ÁGUA e NÃO tem patas?',
            highlightWord: 'NÃO tem patas',
            prompt: 'Qual animal atende às duas pistas?',
            hint: 'Jacaré e tartaruga vivem na água, mas têm 4 patas!',
            explanation: 'Perfeito! O peixe vive na água e não tem patas.',
            options: ['🐊 Jacaré', '🐟 Peixe', '🐢 Tartaruga'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g2-ortografia-rr',
        title: '2º Ano · Aula 2: Som Forte e Fraco do R (R vs. RR)',
        subject: 'Português · Ortografia',
        format: 'auditivo',
        difficultyLevel: 'intermediario',
        badgeIcon: '✍️',
        badgeName: 'Detetive do R/RR',
        estimatedMinutes: 6,
        cognitiveDomain: 'Regularidades Ortográficas Contextuais (R intervocálico vs. RR)',
        scientificBasis: 'BNCC (EF02LP03 / EF02LP04) · Ortografia Reflexiva (Artur Gomes de Morais)',
        schoolTransferTip: 'Entre duas vogais, 1 R só treme fraquinho (CA-RO); para som forte usamos RR (CAR-RO)!',
        description: 'Diferenciar sentido e escrita de pares mínimos com R brando e RR forte (CARO/CARRO, MORO/MORRO).',
        steps: [
          {
            id: 'g2-rr-1',
            kind: 'choice',
            contextText: 'Mudando de R para RR a palavra muda totalmente! Complete: "O ______ da família tem quatro rodas."',
            highlightWord: 'quatro rodas',
            prompt: 'Qual escrita completa a frase com o som forte entre duas vogais?',
            hint: 'CARO (com 1 R) é preço alto; o veículo de quatro rodas usa dois erres!',
            explanation: 'Isso mesmo! Entre duas vogais (A e O), usamos RR para o som forte: CARRO.',
            options: ['CARO', 'CARRO', 'RACO'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g2-dezenas-100',
        title: '2º Ano · Aula 3: Dezenas e Unidades até 100',
        subject: 'Matemática · Sistema Decimal',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '🪜',
        badgeName: 'Mestre das Dezenas',
        estimatedMinutes: 6,
        cognitiveDomain: 'Agrupamento Decimal & Composição/Decomposição até 100',
        scientificBasis: 'BNCC (EF02MA04 / EF02MA06)',
        schoolTransferTip: 'Separe sempre dezenas de unidades: 30 + 20 = 50, depois junte as unidades!',
        description: 'Compor dezenas e unidades e resolver adições/subtrações com compreensão posicional.',
        steps: [
          {
            id: 'g2-d-1',
            kind: 'choice',
            contextText: 'Cada caixa fechada tem 10 lápis (1 dezena). Pedro tem 3 caixas fechadas + 6 lápis soltos.',
            highlightWord: '3 caixas fechadas + 6',
            prompt: 'Quantos lápis Pedro tem no total (30 + 6)?',
            hint: '3 dezenas valem 30. Com mais 6 unidades fica...',
            explanation: 'Muito bem! 3 dezenas (30) + 6 unidades = 36 (cuidado para não inverter para 63!).',
            options: ['63 lápis', '36 lápis', '19 lápis'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g2-problemas-comparacao',
        title: '2º Ano · Aula 4: Problemas de "Quanto Falta" e Comparação',
        subject: 'Matemática · Raciocínio',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🎯',
        badgeName: 'Calculista Estrategista',
        estimatedMinutes: 6,
        cognitiveDomain: 'Raciocínio Aditivo de Completamento e Comparação',
        scientificBasis: 'BNCC (EF02MA06) · Teoria dos Campos Conceituais (Vergnaud)',
        schoolTransferTip: 'Em perguntas de "quanto falta para chegar em...", conte do número menor até o maior!',
        description: 'Resolve problemas de completamento e comparação de duas coleções sem confundir a operação.',
        steps: [
          {
            id: 'g2-pc-1',
            kind: 'choice',
            contextText: 'Um álbum cabe 30 figurinhas. Helena já colou 22 figurinhas.',
            highlightWord: 'cabe 30',
            prompt: 'Quantas figurinhas FALTAM para Helena completar o álbum?',
            hint: 'Conte do 22 até o 30 (ou faça 30 - 22)!',
            explanation: 'Certeiro! Do 22 até o 30 faltam 8 figurinhas (22 + 8 = 30).',
            options: ['8 figurinhas', '52 figurinhas', '12 figurinhas'],
            correctIndex: 0,
          },
        ],
      },
    ],
  },
  {
    gradeKey: '3_ano',
    gradeLabel: '3º Ano (3ª Série)',
    ageRange: '8 a 9 anos',
    summary: 'Ortografia contextual (M antes de P/B), multiplicação compreensiva, causa/consequência e troco.',
    missions: [
      {
        id: 'g3-ortografia-mpb',
        title: '3º Ano · Aula 1: Regra Ortográfica (M antes de P e B)',
        subject: 'Português · Ortografia',
        format: 'visual',
        difficultyLevel: 'iniciante',
        badgeIcon: '✍️',
        badgeName: 'Olho Ortográfico',
        estimatedMinutes: 5,
        cognitiveDomain: 'Regularidade Ortográfica Contextual e Revisão Visual',
        scientificBasis: 'BNCC (EF03LP02) · Ensino de Ortografia (Morais)',
        schoolTransferTip: 'Na dúvida entre M ou N no meio da palavra, olhe a letra seguinte: se for P ou B, é sempre M!',
        description: 'Aplicação consciente e varredura da regra do M antes de P e B.',
        steps: [
          {
            id: 'g3-o-1',
            kind: 'visual_grid',
            contextText: 'Antes de P e B usamos sempre M (e antes das outras consoantes usamos N). Encontre as 3 palavras CORRETAS:',
            highlightWord: 'antes de P e B usamos sempre M',
            prompt: 'Toque nas 3 palavras escritas certo:',
            hint: 'Verifique a letra logo antes de P, B ou T!',
            explanation: 'Perfeito! CAMPO, BOMBEIRO e TAMBOR respeitam a regra do M antes de P e B.',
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
        title: '3º Ano · Aula 2: Multiplicação como Grupos Iguais',
        subject: 'Matemática · Multiplicação',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '✖️',
        badgeName: 'Construtor da Tabuada',
        estimatedMinutes: 6,
        cognitiveDomain: 'Raciocínio Multiplicativo (Soma de Parcelas Iguais e Proporcionalidade)',
        scientificBasis: 'BNCC (EF03MA07) · Raciocínio Multiplicativo (Nunes & Bryant)',
        schoolTransferTip: 'Esqueceu quanto é 4 × 6 na prova? Pense em 3 × 6 (18) e some mais um grupo de 6 (= 24)!',
        description: 'Compreender multiplicação pela lógica de grupos iguais em vez de decoreba mecânica.',
        steps: [
          {
            id: 'g3-t-1',
            kind: 'choice',
            contextText: 'Temos 4 caixas com 6 ovos em cada caixa (6 + 6 + 6 + 6).',
            highlightWord: '4 caixas com 6 ovos',
            prompt: 'Quanto é 4 × 6?',
            hint: '6 + 6 = 12. Agora junte dois grupos de 12 (12 + 12)!',
            explanation: 'Isso! Dobrar 12 + 12 = 24 é um atalho mental excelente para a tabuada do 4.',
            options: ['10 ovos', '24 ovos', '20 ovos'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g3-causa-consequencia',
        title: '3º Ano · Aula 3: Causa e Consequência no Texto',
        subject: 'Português · Interpretação',
        format: 'narrativa',
        difficultyLevel: 'intermediario',
        badgeIcon: '🔗',
        badgeName: 'Conector de Ideias',
        estimatedMinutes: 6,
        cognitiveDomain: 'Coesão Textual & Relações Lógico-Causais ("por que" vs. "por isso")',
        scientificBasis: 'BNCC (EF35LP04) · Compreensão Leitora Inferencial',
        schoolTransferTip: 'Pergunte sempre ao texto: "O que aconteceu PRIMEIRO (causa) e o que aconteceu POR CAUSA DISSO (consequência)?"',
        description: 'Identificar o motivo (causa) e o resultado (consequência) em narrativas e textos escolares.',
        steps: [
          {
            id: 'g3-cc-1',
            kind: 'choice',
            contextText:
              '"Como esqueceu de regar o vasinho durante toda a viagem de férias, Rafael encontrou as folhas da planta murchas ao voltar."',
            highlightWord: 'CAUSA',
            prompt: 'Qual foi a CAUSA (o motivo original) de as folhas estarem murchas?',
            hint: 'Folhas murchas são o resultado final; o que provocou isso?',
            explanation: 'Excelente! Causa = esquecer de regar; Consequência = folhas murchas.',
            options: [
              'Ter esquecido de regar a planta durante a viagem',
              'Ter voltado para casa alegre',
              'O vaso ser pequeno demais',
            ],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g3-problema-2passos',
        title: '3º Ano · Aula 4: Problema Financeiro em 2 Etapas (Compra + Troco)',
        subject: 'Matemática · Problemas',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🪙',
        badgeName: 'Mestre do Troco',
        estimatedMinutes: 7,
        cognitiveDomain: 'Planejamento Multi-etapas & Memória Operacional Aritmética',
        scientificBasis: 'BNCC (EF03MA24) · Resolução em Duas Etapas',
        schoolTransferTip: 'Nunca tente fazer as duas contas de uma vez só: anote "Passo 1 (Total)" e "Passo 2 (Troco)".',
        description: 'Decompor um problema de compra com múltiplos itens e cálculo de troco em 2 etapas seguras.',
        steps: [
          {
            id: 'g3-p-1',
            kind: 'choice',
            contextText: 'Leo comprou 2 cadernos de R$ 7 cada um e uma borracha de R$ 3. Pagou com uma nota de R$ 20.',
            highlightWord: '2 cadernos de R$ 7 cada um',
            prompt: 'Passo 1: Cuidado! São DOIS cadernos de R$ 7 + R$ 3 da borracha. Quanto deu a compra toda?',
            hint: '2 × 7 = 14 reais nos cadernos. Depois some + 3 da borracha!',
            explanation: 'Muito atento! Quem lê rápido faz 7 + 3 = 10 e esquece que eram 2 cadernos (14 + 3 = R$ 17).',
            options: ['R$ 10', 'R$ 17', 'R$ 14'],
            correctIndex: 1,
          },
          {
            id: 'g3-p-2',
            kind: 'choice',
            contextText: 'A compra toda deu R$ 17 e Leo pagou com uma nota de R$ 20.',
            prompt: 'Passo 2: Quanto Leo recebeu de TROCO (20 - 17)?',
            hint: 'Conte do 17 até chegar no 20!',
            explanation: 'Perfeito! R$ 3 de troco.',
            options: ['R$ 3', 'R$ 7', 'R$ 13'],
            correctIndex: 0,
          },
        ],
      },
    ],
  },
  {
    gradeKey: '4_ano',
    gradeLabel: '4º Ano (4ª Série)',
    ageRange: '9 a 10 anos',
    summary: 'Frações parte-todo, divisão como operação inversa, leitura crítica e problemas com tabela.',
    missions: [
      {
        id: 'g4-fracoes-pizza',
        title: '4º Ano · Aula 1: Frações Visuais (Parte, Todo e Restante)',
        subject: 'Matemática · Frações',
        format: 'visual',
        difficultyLevel: 'iniciante',
        badgeIcon: '🍕',
        badgeName: 'Chef das Frações',
        estimatedMinutes: 6,
        cognitiveDomain: 'Representação Racional Parte-Todo & Complementar',
        scientificBasis: 'BNCC (EF04MA09) · Compreensão Conceitual de Frações (Siegler)',
        schoolTransferTip: 'O número de baixo (denominador) diz em quantas partes iguais o inteiro foi dividido; o de cima conta quantas partes pegamos.',
        description: 'Compreender numerador, denominador e fração complementar ("quanto restou").',
        steps: [
          {
            id: 'g4-f-1',
            kind: 'choice',
            contextText: 'Uma barra de chocolate tem 8 quadradinhos iguais. Marina comeu 3 quadradinhos.',
            highlightWord: 'SOBROU',
            prompt: 'Atenção à pergunta: qual fração da barra SOBROU guardada?',
            hint: 'Se tinha 8 e ela comeu 3, sobraram 5 quadradinhos de um total de 8!',
            explanation: 'Excelente leitura do comando! Ela comeu 3/8, então SOBRARAM 5/8.',
            options: ['3/8', '5/8', '8/5'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g4-divisao-grupos',
        title: '4º Ano · Aula 2: Divisão Exata & Resto pela Operação Inversa',
        subject: 'Matemática · Divisão',
        format: 'micropassos',
        difficultyLevel: 'intermediario',
        badgeIcon: '➗',
        badgeName: 'Mestre da Divisão',
        estimatedMinutes: 6,
        cognitiveDomain: 'Reversibilidade Operatória (Multiplicação ↔ Divisão)',
        scientificBasis: 'BNCC (EF04MA07 / EF04MA12)',
        schoolTransferTip: 'Toda divisão é uma pergunta ao contrário para a tabuada: "36 ÷ 4" pergunta "4 vezes quanto dá 36?"',
        description: 'Usa a reversibilidade da multiplicação para resolver divisões exatas e com resto.',
        steps: [
          {
            id: 'g4-dv-1',
            kind: 'choice',
            contextText: 'A professora tem 26 livros para dividir igualmente entre 4 grupos da sala.',
            highlightWord: '26 livros para dividir igualmente entre 4',
            prompt: 'Quantos livros cada grupo recebe e quantos SOBRAM (resto)?',
            hint: 'Na tabuada do 4: 4 × 6 = 24 (chega perto sem passar de 26!). De 24 para 26 sobram...',
            explanation: 'Brilhante! Cada grupo recebe 6 livros (24) e sobram 2 livros de resto.',
            options: [
              '6 livros por grupo e sobram 2',
              '7 livros por grupo sem sobrar nada (4 × 7 = 28, passaria!)',
              '5 livros por grupo e sobra 1',
            ],
            correctIndex: 0,
          },
        ],
      },
      {
        id: 'g4-ideia-principal',
        title: '4º Ano · Aula 3: Fato vs. Opinião & Ideia Principal',
        subject: 'Português · Leitura Crítica',
        format: 'narrativa',
        difficultyLevel: 'intermediario',
        badgeIcon: '📰',
        badgeName: 'Leitor Crítico',
        estimatedMinutes: 6,
        cognitiveDomain: 'Leitura Crítica (Distinção entre Fato Verificável e Julgamento de Valor)',
        scientificBasis: 'BNCC (EF04LP15)',
        schoolTransferTip: 'FATO é o que pode ser medido/comprovado; OPINIÃO traz adjetivos do gosto de alguém ("o mais lindo", "chato", "incrível").',
        description: 'Diferenciar fatos objetivos de opiniões do autor em textos jornalísticos e escolares.',
        steps: [
          {
            id: 'g4-ip-1',
            kind: 'choice',
            contextText:
              'Leia as duas frases sobre a baleia-azul:\n(1) "A baleia-azul pode atingir até 30 metros de comprimento."\n(2) "A baleia-azul é o animal mais fascinante e bonito de todo o planeta."',
            highlightWord: 'OPINIÃO',
            prompt: 'Qual das frases expressa uma OPINIÃO (e não apenas um fato científico)?',
            hint: 'Procure a frase que traz um julgamento pessoal ("mais fascinante e bonito").',
            explanation: 'Exato! 30 metros é um fato medido; "mais fascinante e bonito" é opinião.',
            options: [
              'A frase (1), porque tem números',
              'A frase (2), porque expressa admiração/gosto pessoal',
              'Nenhuma das duas',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g4-problema-tabela',
        title: '4º Ano · Aula 4: Cruzando Dados de um Enunciado Multi-etapas',
        subject: 'Matemática · Problemas Avançados',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '📊',
        badgeName: 'Analista de Dados',
        estimatedMinutes: 7,
        cognitiveDomain: 'Filtragem de Dados Tabulares & Resolução Multi-etapas',
        scientificBasis: 'BNCC (EF04MA27)',
        schoolTransferTip: 'Em problemas com tabela, passe o dedo cruzando a LINHA e a COLUNA certas antes de anotar o número.',
        description: 'Extrai apenas os dados solicitados de uma tabela textual e resolve comparação combinada.',
        steps: [
          {
            id: 'g4-pt-1',
            kind: 'choice',
            contextText:
              'Pontos na gincana escolar:\n• Equipe Azul: Manhã = 15 pts | Tarde = 25 pts\n• Equipe Verde: Manhã = 20 pts | Tarde = 15 pts',
            highlightWord: 'diferença no TOTAL',
            prompt: 'Qual equipe venceu no TOTAL do dia (Manhã + Tarde) e por quantos pontos de diferença?',
            hint: 'Some Azul (15 + 25 = 40) e some Verde (20 + 15 = 35). Depois compare 40 e 35!',
            explanation: 'Análise completa! Azul fez 40 pts e Verde fez 35 pts → Azul venceu por 5 pontos.',
            options: [
              'Equipe Verde venceu por 5 pontos (olhou só a manhã!)',
              'Equipe Azul venceu por 5 pontos no total (40 a 35)',
              'Empataram em 35 pontos',
            ],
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
    summary: 'Porcentagem mental, equivalência fração-decimal, inferência implícita e gestão de prova.',
    missions: [
      {
        id: 'g5-porcentagem-visual',
        title: '5º Ano · Aula 1: Porcentagem Mental (50%, 25%, 10%)',
        subject: 'Matemática · Porcentagem',
        format: 'micropassos',
        difficultyLevel: 'iniciante',
        badgeIcon: '📊',
        badgeName: 'Estrategista dos 100%',
        estimatedMinutes: 6,
        cognitiveDomain: 'Proporcionalidade e Âncoras Mentais de Porcentagem',
        scientificBasis: 'BNCC (EF05MA06)',
        schoolTransferTip: '50% = metade (÷2) · 25% = metade da metade (÷4) · 10% = voltar uma casa (÷10)!',
        description: 'Calcula descontos e porcentagens do dia a dia usando âncoras mentais sem decorar fórmula.',
        steps: [
          {
            id: 'g5-pc-1',
            kind: 'choice',
            contextText: 'Uma mochila custa R$ 120 e está com 25% de desconto à vista.',
            highlightWord: 'preço FINAL',
            prompt: 'Cuidado com a pergunta: qual será o PREÇO FINAL a pagar após tirar os 25% de desconto?',
            hint: 'Metade de 120 = 60; metade de 60 = R$ 30 de desconto. Agora tire 30 de 120!',
            explanation: 'Excelente! R$ 30 era só o desconto; o preço final pedido é 120 - 30 = R$ 90.',
            options: ['R$ 30 (esse é só o desconto!)', 'R$ 90 (preço final com desconto)', 'R$ 60'],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g5-fracao-decimal',
        title: '5º Ano · Aula 2: Conexão Frações, Decimais e Moedas',
        subject: 'Matemática · Racionais',
        format: 'visual',
        difficultyLevel: 'intermediario',
        badgeIcon: '🪙',
        badgeName: 'Tradutor Racional',
        estimatedMinutes: 6,
        cognitiveDomain: 'Flexibilidade Representacional de Números Racionais (1/2 = 0,5 = 50%)',
        scientificBasis: 'BNCC (EF05MA03 / EF05MA06) · Cognição Numérica (Siegler)',
        schoolTransferTip: 'Pense em dinheiro (R$ 1,00): metade é R$ 0,50 (1/2 = 0,5) e um quarto é R$ 0,25 (1/4 = 0,25)!',
        description: 'Conecta frações, números com vírgula e porcentagens usando a intuição de moedas.',
        steps: [
          {
            id: 'g5-fd-1',
            kind: 'choice',
            contextText: 'Atenção à pegadinha clássica de números decimais: compare 0,5 e 0,25.',
            highlightWord: '0,5 e 0,25',
            prompt: 'Qual desses dois números decimais é MAIOR?',
            hint: 'Pense em reais: 0,5 é R$ 0,50 (50 centavos / metade) e 0,25 é R$ 0,25 (25 centavos)!',
            explanation: 'Brilhante! Muitos alunos acham que 0,25 é maior porque "25 > 5", mas 0,5 = 0,50 é o dobro de 0,25!',
            options: [
              '0,25 é maior porque 25 é maior que 5',
              '0,5 é maior (equivale a 0,50, o dobro de 0,25)',
              'Os dois têm exatamente o mesmo valor',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g5-inferencia-causa',
        title: '5º Ano · Aula 3: Inferência, Ironia e Entrelinhas',
        subject: 'Português · Interpretação Avançada',
        format: 'narrativa',
        difficultyLevel: 'intermediario',
        badgeIcon: '🕵️',
        badgeName: 'Leitor de Entrelinhas',
        estimatedMinutes: 6,
        cognitiveDomain: 'Compreensão Inferencial Pragmática & Pistas Contextuais',
        scientificBasis: 'BNCC (EF35LP04 / EF05LP10)',
        schoolTransferTip: 'Inferir é juntar [Pista do Texto] + [O que você sabe do mundo] para descobrir o que o autor não escreveu com todas as letras.',
        description: 'Deduz informações implícitas e intenções de personagens a partir de pistas indiretas.',
        steps: [
          {
            id: 'g5-in-1',
            kind: 'choice',
            contextText:
              '"Assim que abriu a janela, Tiago guardou o skate no armário, vestiu a capa impermeável e pegou o guarda-chuva antes de sair."',
            highlightWord: 'capa impermeável',
            prompt: 'Mesmo sem o texto usar a palavra, o que podemos inferir com segurança?',
            hint: 'Some as 3 pistas: desistiu do skate + capa impermeável + guarda-chuva.',
            explanation: 'Leitura de entrelinhas perfeita! As três evidências convergem para tempo chuvoso.',
            options: [
              'Fazia um dia ensolarado e seco',
              'Estava chovendo ou prestes a chover',
              'Tiago nunca aprendeu a andar de skate',
            ],
            correctIndex: 1,
          },
        ],
      },
      {
        id: 'g5-plano-prova',
        title: '5º Ano · Aula 4: Estratégia Completa de Gestão de Prova',
        subject: 'Autonomia & Avaliações',
        format: 'micropassos',
        difficultyLevel: 'avancado',
        badgeIcon: '🏆',
        badgeName: 'Mestre das Provas',
        estimatedMinutes: 7,
        cognitiveDomain: 'Planejamento Metacognitivo, Alocação de Tempo e Revisão',
        scientificBasis: 'Autorregulação da Aprendizagem (Barry Zimmerman)',
        schoolTransferTip: 'Divida toda prova em 3 passadas: 1ª) Garantir as fáceis/médias; 2ª) Resolver as difíceis marcadas; 3ª) Revisar sinais e gabarito.',
        description: 'Integra gestão de tempo, controle emocional e auditoria de respostas para transição ao Fundamental II.',
        steps: [
          {
            id: 'g5-pp-1',
            kind: 'sequence',
            contextText: 'Monte a sequência estratégica de 4 etapas para fazer uma prova longa sem faltar tempo no final:',
            prompt: 'Ordene do 1º ao 4º passo:',
            hint: 'Ler e grifar comandos → Garantir as que já domina → Voltar nas difíceis → Auditar respostas e sinais.',
            explanation: 'Estratégia de alto nível pronta para o 5º Ano e transição para o 6º Ano!',
            sequenceItems: [
              { id: 'p3', emoji: '🧩', label: '3. Retornar com calma às questões difíceis marcadas' },
              { id: 'p1', emoji: '🧭', label: '1. Respirar e circular verbos/palavras-armadilha' },
              { id: 'p4', emoji: '🔍', label: '4. Revisar sinais matemáticos e se respondeu tudo' },
              { id: 'p2', emoji: '⚡', label: '2. Resolver primeiro as questões que já domina' },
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
