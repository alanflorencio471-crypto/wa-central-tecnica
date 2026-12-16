// =============================================================================
// ACERVO NEUROPSICOPEDAGÓGICO DE FUNÇÕES EXECUTIVAS E METACOGNIÇÃO
// Base bibliográfica:
// - Funções Executivas: Adele Diamond (2013); Russell Barkley; Peg Dawson & Richard Guare (Smart but Scattered)
// - Intervenção Brasileira: PIAFEx — Alessandra Seabra & Natália Dias
// - Metacognição & Autorregulação: John Flavell; Barry Zimmerman; Dunlosky et al.
// - Treino Atencional: Sohlberg & Mateer (Attention Process Training - APT)
//
// Princípio central: independente do colégio ou matéria, treina "COMO APRENDER",
// autorregulação, freio de impulsividade, varredura organizada e transferência para o caderno.
// =============================================================================

import type { Mission } from './learning-trails';

export const NEURO_EXECUTIVE_MISSIONS: Mission[] = [
  {
    id: 'neuro-inibitorio-freio',
    title: 'Freio da Impulsividade: Regra-Armadilha',
    subject: 'Controle Inibitório',
    format: 'micropassos',
    estimatedMinutes: 7,
    badgeIcon: '🛑',
    badgeName: 'Mestre do Freio',
    cognitiveDomain: 'Controle Inibitório (Freio Cognitivo)',
    scientificBasis: 'PIAFEx (Seabra & Dias) · Paradigma Go/No-Go & Stroop adaptado (Adele Diamond)',
    schoolTransferTip:
      'Na prova da escola: quando aparecer NÃO, EXCETO, MENOS ou APENAS, circule essa palavra antes de ler as alternativas.',
    description:
      'Treina parar 3 segundos antes de responder, checar a regra do comando e resistir à resposta automática/óbvia.',
    steps: [
      {
        id: 'ni-1',
        kind: 'choice',
        contextText:
          'REGRA DE HOJE: Em uma lista de objetos escolares, você deve escolher o ÚNICO item que NÃO serve para escrever ou desenhar.',
        highlightWord: 'NÃO',
        prompt: 'Qual opção obedece à regra (NÃO serve para escrever nem desenhar)?',
        options: ['Lápis grafite', 'Caneta azul', 'Borracha branca', 'Lápis de cor'],
        correctIndex: 2,
        hint: 'Releia a palavra em destaque: NÃO. Três opções escrevem ou desenham; só uma faz o contrário.',
        explanation:
          'Excelente freio! O cérebro impulsivo clica em "Lápis", mas você leu a palavra-armadilha "NÃO" e escolheu Borracha.',
      },
      {
        id: 'ni-2',
        kind: 'choice',
        contextText:
          'REGRA INVERTIDA: Quando o comando disser "DIA", você escolhe algo da NOITE. Quando disser "NOITE", você escolhe algo do DIA.\n\nComando agora: DIA.',
        highlightWord: 'INVERTIDA',
        prompt: 'Seguindo a REGRA INVERTIDA para o comando "DIA", qual opção está correta?',
        options: ['Sol forte ao meio-dia', 'Lua e estrelas no céu', 'Café da manhã', 'Recreio da manhã'],
        correctIndex: 1,
        hint: 'A regra está invertida! Para o comando DIA, você precisa frear o impulso e escolher algo da NOITE.',
        explanation:
          'Mandou muito bem! Você segurou a resposta automática e aplicou a regra invertida (DIA → Lua e estrelas).',
      },
      {
        id: 'ni-3',
        kind: 'choice',
        contextText:
          'REGRA DUPLA: Escolha o único número que é MAIOR que 20 E TAMBÉM termina com número PAR (0, 2, 4, 6 ou 8).',
        highlightWord: 'MAIOR',
        prompt: 'Qual número obedece às DUAS regras ao mesmo tempo?',
        options: ['18', '25', '34', '14'],
        correctIndex: 2,
        hint: 'Teste as duas regras em cada opção: 18 é par mas não é maior que 20; 25 é maior que 20 mas é ímpar.',
        explanation:
          'Perfeito! 34 é maior que 20 E termina em 4 (par). Testar as duas condições antes de clicar evita erro por pressa.',
      },
    ],
  },
  {
    id: 'neuro-atencao-varredura',
    title: 'Radar de Precisão: Varredura Linha por Linha',
    subject: 'Atenção Seletiva',
    format: 'visual',
    estimatedMinutes: 6,
    badgeIcon: '🔎',
    badgeName: 'Olhar de Lupa',
    cognitiveDomain: 'Atenção Seletiva & Rastreamento Visual Organizado',
    scientificBasis: 'Attention Process Training — APT (Sohlberg & Mateer)',
    schoolTransferTip:
      'Na leitura de textos e revisões de prova: passe o dedo ou uma régua linha por linha, da esquerda para a direita, para não pular letras parecidas.',
    description:
      'Treina rastreamento visual sistemático (esquerda → direita) diferenciando símbolos e palavras muito parecidos.',
    steps: [
      {
        id: 'na-1',
        kind: 'visual_grid',
        contextText:
          'Dica de estratégia: olhe linha por linha, da esquerda para a direita. Cuidado com letras espelhadas (b / d / p / q).',
        highlightWord: 'linha por linha',
        prompt: 'Encontre APENAS os 3 cartões com a palavra exata "bola" (ignore dola, pola e qola):',
        gridItems: [
          { id: 'g1', emoji: '🔤', label: 'dola', isTarget: false },
          { id: 'g2', emoji: '🔤', label: 'bola', isTarget: true },
          { id: 'g3', emoji: '🔤', label: 'pola', isTarget: false },
          { id: 'g4', emoji: '🔤', label: 'qola', isTarget: false },
          { id: 'g5', emoji: '🔤', label: 'bola', isTarget: true },
          { id: 'g6', emoji: '🔤', label: 'dola', isTarget: false },
          { id: 'g7', emoji: '🔤', label: 'bota', isTarget: false },
          { id: 'g8', emoji: '🔤', label: 'bola', isTarget: true },
          { id: 'g9', emoji: '🔤', label: 'pola', isTarget: false },
        ],
        hint: 'Observe a primeira letra (b com a barriguinha para a direita) e a terceira letra (l, não t).',
        explanation:
          'Excelente rastreamento! Diferenciar "bola" de "dola", "pola" e "bota" exige calma e leitura até a última letra.',
      },
      {
        id: 'na-2',
        kind: 'visual_grid',
        contextText:
          'Agora com números parecidos! Faça a varredura organizada da primeira linha até a última.',
        highlightWord: '69',
        prompt: 'Encontre APENAS os 3 cartões com o número exato "69" (cuidado com 96, 66 e 99):',
        gridItems: [
          { id: 'n1', emoji: '🔢', label: '96', isTarget: false },
          { id: 'n2', emoji: '🔢', label: '66', isTarget: false },
          { id: 'n3', emoji: '🔢', label: '69', isTarget: true },
          { id: 'n4', emoji: '🔢', label: '69', isTarget: true },
          { id: 'n5', emoji: '🔢', label: '99', isTarget: false },
          { id: 'n6', emoji: '🔢', label: '96', isTarget: false },
          { id: 'n7', emoji: '🔢', label: '68', isTarget: false },
          { id: 'n8', emoji: '🔢', label: '66', isTarget: false },
          { id: 'n9', emoji: '🔢', label: '69', isTarget: true },
        ],
        hint: 'Cheque os dois dígitos: o primeiro é 6 e o segundo é 9 (69).',
        explanation:
          'Muito bom! Esse mesmo cuidado evita trocar números na hora de copiar uma conta da lousa para o caderno.',
      },
    ],
  },
  {
    id: 'neuro-memoria-operacional',
    title: 'Memória de Trabalho: Ordem Inversa & Blocos',
    subject: 'Memória Operacional',
    format: 'auditivo',
    estimatedMinutes: 7,
    badgeIcon: '🧠',
    badgeName: 'Memória Turbo',
    cognitiveDomain: 'Memória Operacional (Manipulação Mental de Informação)',
    scientificBasis: 'Modelo de Memória de Trabalho (Baddeley) · Funções Executivas (Adele Diamond)',
    schoolTransferTip:
      'Quando a professora der 3 instruções seguidas na sala, repita baixinho em blocos curtos ou anote 3 palavras-chave no canto da folha.',
    description:
      'Treina segurar informações na mente e manipulá-las (como inverter a ordem), fortalecendo a memória usada para ler e calcular.',
    steps: [
      {
        id: 'nm-1',
        kind: 'sequence',
        contextText:
          'Ouça ou leia a sequência original: 1º MAÇÃ → 2º SOL → 3º LIVRO → 4º CHAVE.\n\nAgora o desafio: monte esta sequência na ORDEM INVERSA (de trás para frente)!',
        highlightWord: 'ORDEM INVERSA',
        prompt: 'Toque nos cartões de TRÁS PARA FRENTE (começando pelo último que apareceu):',
        sequenceItems: [
          { id: 'maca', emoji: '🍎', label: 'Maçã' },
          { id: 'sol', emoji: '☀️', label: 'Sol' },
          { id: 'livro', emoji: '📘', label: 'Livro' },
          { id: 'chave', emoji: '🔑', label: 'Chave' },
        ],
        correctOrder: ['chave', 'livro', 'sol', 'maca'],
        hint: 'O último era Chave. Antes da Chave veio Livro. Continue voltando até chegar em Maçã!',
        explanation:
          'Incrível! Inverter uma sequência na cabeça exercita diretamente a memória operacional que você usa em interpretações e contas.',
      },
      {
        id: 'nm-2',
        kind: 'choice',
        contextText:
          'Guarde esta instrução com 2 partes: "Na mochila, coloque o caderno azul e o estojo, MAS deixe o livro de ciências em cima da mesa porque vamos usar agora."',
        highlightWord: 'em cima da mesa',
        prompt: 'Sem reler correndo: o que deve ficar FORA da mochila agora?',
        options: [
          'O caderno azul',
          'O estojo',
          'O livro de ciências',
          'Todos os três materiais',
        ],
        correctIndex: 2,
        hint: 'Lembre da segunda parte da frase depois do "MAS": qual material fica em cima da mesa?',
        explanation:
          'Acertou! Prestar atenção na palavra "MAS" ajuda a guardar instruções com duas partes sem esquecer o final.',
      },
    ],
  },
  {
    id: 'neuro-flexibilidade-regras',
    title: 'Troca de Marcha: Mudança de Regra',
    subject: 'Flexibilidade Cognitiva',
    format: 'visual',
    estimatedMinutes: 6,
    badgeIcon: '🔄',
    badgeName: 'Mente Flexível',
    cognitiveDomain: 'Flexibilidade Cognitiva (Alternância de Critério)',
    scientificBasis: 'Wisconsin Card Sorting Test (adaptado) · PIAFEx (Seabra & Dias)',
    schoolTransferTip:
      'Quando uma prova mistura tipos diferentes de exercícios na mesma folha, pause 2 segundos entre uma questão e outra para "limpar" a regra da questão anterior.',
    description:
      'Treina mudar de regra no meio da tarefa sem ficar "preso" ao critério da etapa anterior.',
    steps: [
      {
        id: 'nf-1',
        kind: 'choice',
        contextText:
          'FASE 1 — CRITÉRIO: TAMANHO DA PALAVRA.\nEscolha a única palavra que tem EXATAMENTE 4 letras.',
        highlightWord: '4 letras',
        prompt: 'Qual palavra tem exatamente 4 letras?',
        options: ['SOL', 'CASA', 'ESCOLA', 'CADERNO'],
        correctIndex: 1,
        hint: 'Conte letra por letra: C-A-S-A = 4 letras.',
        explanation: 'Isso! Na Fase 1 o critério era quantidade de letras (CASA = 4). Agora atenção: a regra vai mudar!',
      },
      {
        id: 'nf-2',
        kind: 'choice',
        contextText:
          'ATENÇÃO — A REGRA MUDOU!\nFASE 2 — NOVO CRITÉRIO: CATEGORIA (não conte mais letras!).\nEscolha o único item que NÃO é um animal.',
        highlightWord: 'A REGRA MUDOU',
        prompt: 'Usando o NOVO critério (categoria), qual item NÃO é um animal?',
        options: ['GATO', 'PATO', 'MESA', 'SAPO'],
        correctIndex: 2,
        hint: 'Esqueça o número de letras (todos têm 4 letras!). Olhe o significado: qual deles é um móvel?',
        explanation:
          'Brilhante! Todas tinham 4 letras para testar se você ficaria presa na regra antiga — você trocou de marcha com sucesso!',
      },
      {
        id: 'nf-3',
        kind: 'choice',
        contextText:
          'A REGRA MUDOU DE NOVO!\nFASE 3 — CRITÉRIO: LETRA FINAL.\nEscolha a única palavra que termina com a letra "O".',
        highlightWord: 'termina com a letra "O"',
        prompt: 'Qual palavra termina com a letra "O"?',
        options: ['BOLA', 'LIVRO', 'CASA', 'MESA'],
        correctIndex: 1,
        hint: 'Olhe só a ÚLTIMA letra de cada palavra: bolA, livrO, casA, mesA.',
        explanation:
          'Excelente flexibilidade! Trocar de critério sem se confundir é uma das habilidades mais importantes para provas longas.',
      },
    ],
  },
  {
    id: 'neuro-protocolo-comando',
    title: 'Decodificador de Enunciados (STOP · VERBO · DADOS)',
    subject: 'Metacognição',
    format: 'narrativa',
    estimatedMinutes: 8,
    badgeIcon: '🧭',
    badgeName: 'Caçador de Comandos',
    cognitiveDomain: 'Metacognição & Leitura Estratégica de Enunciados',
    scientificBasis: 'Metacognição (John Flavell) · Autorregulação da Aprendizagem (Barry Zimmerman)',
    schoolTransferTip:
      'Em qualquer matéria (Português, Matemática, Ciências), nunca comece a responder sem achar antes: 1) O verbo que manda o que fazer; 2) Os dados que realmente importam.',
    description:
      'Ensina o protocolo de 3 passos para entender qualquer enunciado da escola e separar dado útil de informação distratora.',
    steps: [
      {
        id: 'np-1',
        kind: 'choice',
        contextText:
          'Enunciado de exemplo:\n"Lucas tem 9 anos, gosta de futebol e comprou 3 cadernos azuis e 2 cadernos verdes. Quantos cadernos Lucas comprou ao todo?"',
        highlightWord: 'Quantos cadernos',
        prompt: 'Antes de fazer qualquer conta: qual informação desse texto é DISTRATORA (não serve para responder a pergunta)?',
        options: [
          'Que ele comprou 3 cadernos azuis',
          'Que ele comprou 2 cadernos verdes',
          'Que ele tem 9 anos e gosta de futebol',
          'A pergunta "quantos cadernos comprou ao todo"',
        ],
        correctIndex: 2,
        hint: 'A pergunta quer saber a quantidade de cadernos. A idade do Lucas e o esporte favorito mudam o número de cadernos?',
        explanation:
          'Perfeito! Separar o que é útil do que é "enfeite" no texto evita misturar números (como somar o 9 da idade sem querer!).',
      },
      {
        id: 'np-2',
        kind: 'choice',
        contextText:
          'Enunciado de exemplo:\n"Leia o texto abaixo, CIRCULE dois verbos no passado e depois ESCREVA uma frase com um deles."',
        highlightWord: 'e depois',
        prompt: 'Quantas tarefas diferentes esse enunciado está pedindo para o aluno entregar?',
        options: [
          'Apenas 1 tarefa (ler o texto)',
          '2 tarefas práticas (circular 2 verbos E escrever uma frase)',
          'Nenhuma tarefa escrita',
          'Somente copiar o texto inteiro',
        ],
        correctIndex: 1,
        hint: 'Procure os verbos de ação no comando: CIRCULE... e depois ESCREVA...',
        explanation:
          'Muito bom! Muitos alunos perdem metade da nota na prova porque fazem só a primeira parte e esquecem o "e depois...".',
      },
      {
        id: 'np-3',
        kind: 'choice',
        contextText:
          'Antes de entregar uma folha de atividade para a professora, qual é o melhor hábito de CHECAGEM em 30 segundos?',
        highlightWord: 'CHECAGEM',
        prompt: 'Qual atitude mostra um estudante que sabe se auto-avaliar?',
        options: [
          'Entregar correndo para ser o primeiro a terminar',
          'Conferir se todas as perguntas foram respondidas e se cada resposta combina com o que foi pedido',
          'Apagar tudo quando fica em dúvida em uma única questão',
          'Deixar em branco sem tentar reler o comando',
        ],
        correctIndex: 1,
        hint: 'Ser o primeiro a entregar não dá ponto extra — conferir se respondeu tudo o que foi pedido, sim!',
        explanation:
          'Exato! Esse é o passo final do protocolo (STOP · VERBO · DADOS · CHECAR): 30 segundos de revisão salvam muitos acertos.',
      },
    ],
  },
  {
    id: 'neuro-planejamento-estudo',
    title: 'Plano de Voo: Como Organizar a Lição Sem Travar',
    subject: 'Planejamento Executivo',
    format: 'micropassos',
    estimatedMinutes: 6,
    badgeIcon: '🗂️',
    badgeName: 'Piloto Organizado',
    cognitiveDomain: 'Planejamento, Iniciação de Tarefa & Gestão de Tempo',
    scientificBasis: 'Smart but Scattered (Peg Dawson & Richard Guare) · Dunlosky et al. (Prática Espaçada)',
    schoolTransferTip:
      'Em casa, antes de abrir o caderno, monte o Plano de Voo de 4 passos: 1) Mesa limpa; 2) Quebrar em blocos de 10 min; 3) Fazer 1 bloco; 4) Conferir e guardar.',
    description:
      'Treina a sequência executiva para começar tarefas escolares sem procrastinar, sem sobrecarga e com revisão inteligente.',
    steps: [
      {
        id: 'npl-1',
        kind: 'sequence',
        contextText:
          'Você tem lição de casa para fazer hoje. Em vez de tentar fazer tudo de uma vez e cansar, organize o "Plano de Voo" na ordem certa!',
        highlightWord: 'Plano de Voo',
        prompt: 'Toque nos 4 passos na ordem ideal para estudar com calma e render mais:',
        sequenceItems: [
          { id: 'mesa', emoji: '🧹', label: '1. Limpar a mesa e tirar distrações' },
          { id: 'blocos', emoji: '✂️', label: '2. Dividir a tarefa em blocos curtos' },
          { id: 'fazer', emoji: '✏️', label: '3. Fazer um bloco de cada vez' },
          { id: 'checar', emoji: '✅', label: '4. Conferir e guardar na mochila' },
        ],
        correctOrder: ['mesa', 'blocos', 'fazer', 'checar'],
        hint: 'Primeiro preparamos o ambiente, depois dividimos a tarefa, executamos com foco e por último conferimos.',
        explanation:
          'Plano de Voo perfeito! Quando o cérebro sabe exatamente qual é o passo 1, ele para de travar na hora de começar.',
      },
      {
        id: 'npl-2',
        kind: 'choice',
        contextText:
          'A ciência da aprendizagem (Prática Espaçada) mostra qual jeito funciona melhor para lembrar a matéria na prova da semana que vem.',
        highlightWord: 'lembrar',
        prompt: 'Qual estratégia ajuda o cérebro a guardar melhor o que estudou?',
        options: [
          'Estudar 3 horas seguidas na noite anterior, já com sono',
          'Estudar 15 minutos hoje, revisar amanhã tentando lembrar sem olhar, e revisar mais um pouquinho depois',
          'Só passar marca-texto na página inteira sem pensar no assunto',
          'Ler uma vez correndo enquanto assiste TV',
        ],
        correctIndex: 1,
        hint: 'O cérebro guarda muito melhor em blocos curtos espalhados nos dias (revisão espaçada) tentando lembrar com as próprias palavras.',
        explanation:
          'Isso mesmo! Estudar um pouquinho por dia e tentar lembrar sem olhar (prática de recuperação) é a técnica nº 1 comprovada pela ciência.',
      },
    ],
  },
];

export type NeuroAgeBand = '6-7' | '8-9' | '10-12';
export type NeuroFocusProfile =
  | 'geral'
  | 'impulsividade'
  | 'desatencao'
  | 'rigidez'
  | 'interpretacao';

export const NEURO_AGE_BANDS: Array<{ id: NeuroAgeBand; label: string; subtitle: string; minutes: string }> = [
  { id: '6-7', label: '6 a 7 anos', subtitle: 'Iniciação Executiva (1 critério, 3 passos)', minutes: '5–7 min' },
  { id: '8-9', label: '8 a 9 anos', subtitle: 'Consolidação (regra dupla, ordem inversa)', minutes: '7–10 min' },
  { id: '10-12', label: '10 a 12 anos', subtitle: 'Autonomia (múltiplos critérios e estratégia)', minutes: '10–12 min' },
];

export const NEURO_FOCUS_PROFILES: Array<{ id: NeuroFocusProfile; label: string; emoji: string; description: string }> = [
  {
    id: 'geral',
    label: 'Desenvolvimento Geral',
    emoji: '🌟',
    description: 'Mix equilibrado dos 6 pilares de Funções Executivas e Metacognição (com ou sem laudo).',
  },
  {
    id: 'impulsividade',
    label: 'Impulsividade / TDAH',
    emoji: '🛑',
    description: 'Prioriza Controle Inibitório, freio cognitivo, checagem e planejamento em blocos.',
  },
  {
    id: 'desatencao',
    label: 'Desatenção / Rastreamento',
    emoji: '🔎',
    description: 'Prioriza Atenção Seletiva (varredura organizada), Memória Operacional e decodificação.',
  },
  {
    id: 'rigidez',
    label: 'Rigidez / Travamento',
    emoji: '🔄',
    description: 'Prioriza Flexibilidade Cognitiva (troca de regra) e Iniciação de Tarefa sem sobrecarga.',
  },
  {
    id: 'interpretacao',
    label: 'Leitura & Enunciados',
    emoji: '🧭',
    description: 'Prioriza Protocolo STOP·VERBO·DADOS, Memória de Trabalho Verbal e revisão espaçada.',
  },
];

const PROFILE_ORDER: Record<NeuroFocusProfile, string[]> = {
  geral: [
    'neuro-inibitorio-freio',
    'neuro-atencao-varredura',
    'neuro-memoria-operacional',
    'neuro-flexibilidade-regras',
    'neuro-protocolo-comando',
    'neuro-planejamento-estudo',
  ],
  impulsividade: [
    'neuro-inibitorio-freio',
    'neuro-planejamento-estudo',
    'neuro-protocolo-comando',
    'neuro-flexibilidade-regras',
    'neuro-atencao-varredura',
    'neuro-memoria-operacional',
  ],
  desatencao: [
    'neuro-atencao-varredura',
    'neuro-memoria-operacional',
    'neuro-protocolo-comando',
    'neuro-inibitorio-freio',
    'neuro-planejamento-estudo',
    'neuro-flexibilidade-regras',
  ],
  rigidez: [
    'neuro-flexibilidade-regras',
    'neuro-planejamento-estudo',
    'neuro-inibitorio-freio',
    'neuro-memoria-operacional',
    'neuro-protocolo-comando',
    'neuro-atencao-varredura',
  ],
  interpretacao: [
    'neuro-protocolo-comando',
    'neuro-memoria-operacional',
    'neuro-atencao-varredura',
    'neuro-inibitorio-freio',
    'neuro-flexibilidade-regras',
    'neuro-planejamento-estudo',
  ],
};

/**
 * Monta um roteiro neuropsicopedagógico calibrado por Faixa Etária × Perfil Cognitivo.
 * - 6-7 anos: sessões mais curtas (até 2 etapas por missão, 5-6 min) para evitar fadiga.
 * - 8-9 anos: conjunto completo calibrado de consolidação (7-10 min).
 * - 10-12 anos: conjunto completo com ênfase em autonomia, checagem e transferência para provas.
 */
export function buildNeuroTrailByProfile(
  ageBand: NeuroAgeBand,
  focusProfile: NeuroFocusProfile
): Mission[] {
  const order = PROFILE_ORDER[focusProfile] || PROFILE_ORDER.geral;
  const byId = new Map(NEURO_EXECUTIVE_MISSIONS.map((m) => [m.id, m]));
  const ordered = order.map((id) => byId.get(id)).filter(Boolean) as Mission[];

  return ordered.map((m) => {
    const calibratedSteps = ageBand === '6-7' ? m.steps.slice(0, 2) : m.steps;
    const calibratedMinutes =
      ageBand === '6-7'
        ? Math.max(4, m.estimatedMinutes - 2)
        : ageBand === '10-12'
        ? m.estimatedMinutes + 2
        : m.estimatedMinutes;
    return {
      ...m,
      id: `${m.id}-${ageBand}`,
      estimatedMinutes: calibratedMinutes,
      steps: calibratedSteps,
    };
  });
}
