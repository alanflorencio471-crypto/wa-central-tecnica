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
    id: 'neuro-ciclo1-integrador',
    title: 'Desafio do Ciclo 1: Parar, Olhar e Guardar',
    subject: 'Integração · Módulo 1',
    format: 'micropassos',
    estimatedMinutes: 8,
    badgeIcon: '🏆',
    badgeName: 'Campeão do Ciclo 1',
    cognitiveDomain: 'Integração: Controle Inibitório + Atenção Seletiva + Memória Operacional',
    scientificBasis: 'Consolidação Integrada de Funções Executivas (PIAFEx · Diamond)',
    schoolTransferTip:
      'Conecta as Aulas 1, 2 e 3: antes de responder qualquer exercício na escola, pare 3 segundos (Aula 1), leia letra por letra (Aula 2) e guarde as duas partes do comando (Aula 3).',
    description:
      'Retoma e combina as 3 estratégias das Aulas 1, 2 e 3 em um único desafio de fechamento do primeiro mês.',
    steps: [
      {
        id: 'nc1-1',
        kind: 'choice',
        contextText:
          'CONEXÃO AULAS 1 + 3: Escolha o único animal que NÃO voa E que tem 4 patas.',
        highlightWord: 'NÃO voa',
        prompt: 'Qual opção obedece às DUAS regras ao mesmo tempo?',
        options: ['Águia', 'Cachorro', 'Pinguim', 'Borboleta'],
        correctIndex: 1,
        hint: 'Pinguim não voa, mas tem 2 patas! Águia e Borboleta voam. Só um não voa e tem 4 patas.',
        explanation:
          'Show! Você usou o Freio da Aula 1 (NÃO voa) junto com a Memória de 2 regras da Aula 3 (4 patas) = Cachorro!',
      },
      {
        id: 'nc1-2',
        kind: 'visual_grid',
        contextText:
          'CONEXÃO AULA 2: Varredura linha por linha com palavras muito parecidas.',
        highlightWord: 'pato',
        prompt: 'Encontre APENAS os 3 cartões com a palavra exata "pato" (ignore bato, dato, palo e prato):',
        gridItems: [
          { id: 'c1', emoji: '🔎', label: 'bato', isTarget: false },
          { id: 'c2', emoji: '🔎', label: 'pato', isTarget: true },
          { id: 'c3', emoji: '🔎', label: 'palo', isTarget: false },
          { id: 'c4', emoji: '🔎', label: 'dato', isTarget: false },
          { id: 'c5', emoji: '🔎', label: 'prato', isTarget: false },
          { id: 'c6', emoji: '🔎', label: 'pato', isTarget: true },
          { id: 'c7', emoji: '🔎', label: 'pato', isTarget: true },
          { id: 'c8', emoji: '🔎', label: 'bato', isTarget: false },
          { id: 'c9', emoji: '🔎', label: 'palo', isTarget: false },
        ],
        hint: 'Olhe a 1ª letra (p) e a 3ª letra (t), sem confundir com "prato" que tem um r no meio.',
        explanation:
          'Ciclo 1 dominado! Você combinou freio, varredura organizada e memória de regras com maestria.',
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
  {
    id: 'neuro-ciclo2-estrategista',
    title: 'Desafio do Ciclo 2: Estrategista de Prova',
    subject: 'Integração · Módulo 2',
    format: 'narrativa',
    estimatedMinutes: 8,
    badgeIcon: '🏆',
    badgeName: 'Estrategista do Ciclo 2',
    cognitiveDomain: 'Integração: Flexibilidade + Decodificação de Enunciados + Planejamento',
    scientificBasis: 'Autorregulação da Aprendizagem (Barry Zimmerman) · Metacognição (Flavell)',
    schoolTransferTip:
      'Conecta as Aulas 5, 6 e 7: em uma prova, limpe a mente entre uma questão e outra (Aula 5), ache o verbo do comando (Aula 6) e revise no final (Aula 7).',
    description:
      'Retoma as Aulas 5, 6 e 7 simulando situações reais de prova com mudança de regra e enunciados com pegadinha.',
    steps: [
      {
        id: 'nc2-1',
        kind: 'choice',
        contextText:
          'Enunciado de prova:\n"Em uma caixa azul comprada na terça-feira havia 12 lápis. Ana emprestou 4 lápis para o amigo e guardou o estojo na mochila. Quantos lápis ficaram na caixa?"',
        highlightWord: 'ficaram na caixa',
        prompt: 'Usando o protocolo STOP·VERBO·DADOS: quais são os ÚNICOS dois dados necessários para resolver?',
        options: [
          'Cor azul e terça-feira',
          '12 lápis e 4 lápis emprestados',
          'Nome da Ana e a mochila',
          'Terça-feira e o estojo',
        ],
        correctIndex: 1,
        hint: 'Ignore os enfeites (cor, dia da semana, mochila). Foque apenas nos números ligados aos lápis da caixa.',
        explanation:
          'Perfeito! Filtrar o que importa (12 e 4) deixa qualquer problema de escola muito mais leve e claro.',
      },
      {
        id: 'nc2-2',
        kind: 'choice',
        contextText:
          'TROCA DE MARCHA (AULA 5): Na questão anterior você filtrou números. Agora a regra mudou: escolha a ÚNICA palavra que indica uma AÇÃO (verbo).',
        highlightWord: 'AÇÃO',
        prompt: 'Qual palavra representa uma AÇÃO?',
        options: ['Caderno', 'Borracha', 'Correr', 'Mochila'],
        correctIndex: 2,
        hint: 'Caderno, Borracha e Mochila são objetos. Qual deles é algo que alguém FAZ?',
        explanation:
          'Excelente fechamento do Ciclo 2! Você trocou de critério rápido e aplicou o protocolo completo.',
      },
    ],
  },
  {
    id: 'neuro-gestao-tempo',
    title: 'Radar do Tempo: Estimar e Quebrar Tarefas Grandes',
    subject: 'Gestão de Tempo',
    format: 'micropassos',
    estimatedMinutes: 7,
    badgeIcon: '⏱️',
    badgeName: 'Mestre do Tempo',
    cognitiveDomain: 'Estimativa de Tempo & Iniciação de Tarefas Complexas',
    scientificBasis: 'Smart but Scattered (Peg Dawson & Richard Guare)',
    schoolTransferTip:
      'Antes de começar um trabalho grande da escola, pergunte: "Quanto tempo leva o primeiro pedaço?" e comece só por 10 minutos.',
    description:
      'Ensina a vencer a procrastinação quebrando tarefas que parecem enormes em blocos curtos e previsíveis.',
    steps: [
      {
        id: 'ngt-1',
        kind: 'choice',
        contextText:
          'Você tem um trabalho de ciências para entregar na sexta-feira e hoje é segunda. Só de pensar no trabalho inteiro dá vontade de adiar.',
        highlightWord: 'segunda',
        prompt: 'Qual plano usa melhor o Radar do Tempo sem deixar acumular?',
        options: [
          'Deixar tudo para quinta-feira às 22h',
          'Fazer 15 min na segunda (escolher o tema), 15 min na terça (pesquisar), 15 min na quarta (montar) e 10 min na quinta (revisar)',
          'Tentar fazer tudo sem parar na segunda até chorar de cansaço',
          'Esquecer do trabalho até a professora cobrar',
        ],
        correctIndex: 1,
        hint: 'Quebrar um projeto grande em micro-blocos de 15 minutos por dia tira o peso e melhora a qualidade.',
        explanation:
          'Isso! O cérebro tem medo de tarefas gigantes, mas aceita super bem blocos curtos de 15 minutos.',
      },
      {
        id: 'ngt-2',
        kind: 'choice',
        contextText:
          'Você tem 20 minutos livres antes do jantar e 2 tarefas: (A) Guardar 3 cadernos na mochila (2 min) e (B) Ler um livro de 150 páginas.',
        highlightWord: '20 minutos',
        prompt: 'Qual escolha mostra boa noção de tempo?',
        options: [
          'Tentar ler o livro inteiro de 150 páginas em 20 minutos',
          'Guardar os 3 cadernos (2 min) e ler 1 capítulo curto com calma nos 15 minutos restantes',
          'Não fazer nenhuma das duas porque não dá para ler o livro todo',
          'Ficar olhando o relógio sem começar nada',
        ],
        correctIndex: 1,
        hint: 'Estimar o que cabe no tempo real evita frustração e gera sensação de dever cumprido!',
        explanation:
          'Mandou bem! Saber o que cabe em 20 minutos é uma habilidade executiva que ajuda a vida inteira.',
      },
    ],
  },
  {
    id: 'neuro-organizar-ideias',
    title: 'Mapa em 3 Blocos: Organizar Ideias Antes de Escrever',
    subject: 'Organização Mental',
    format: 'narrativa',
    estimatedMinutes: 7,
    badgeIcon: '🧩',
    badgeName: 'Arquiteto de Ideias',
    cognitiveDomain: 'Planejamento Verbal & Organização de Pensamento (Início · Meio · Fim)',
    scientificBasis: 'Estratégias de Autorregulação na Escrita (Graham & Harris — SRSD)',
    schoolTransferTip:
      'Antes de escrever uma redação ou resposta longa na escola, faça 3 palavras-chave no rascunho: 1) Começo, 2) Problema/Meio, 3) Fechamento.',
    description:
      'Ensina a estruturar o pensamento em 3 blocos antes de escrever, vencendo o travamento da folha em branco.',
    steps: [
      {
        id: 'noi-1',
        kind: 'sequence',
        contextText:
          'Para contar uma história ou explicar um assunto sem se perder, organize os 3 blocos no rascunho na ordem certa:',
        highlightWord: '3 blocos',
        prompt: 'Toque nos 3 blocos na ordem ideal para planejar qualquer texto:',
        sequenceItems: [
          { id: 'ini', emoji: '1️⃣', label: 'Início: quem participa e onde está' },
          { id: 'meio', emoji: '2️⃣', label: 'Meio: o que aconteceu / qual o desafio' },
          { id: 'fim', emoji: '3️⃣', label: 'Fim: como resolveu e o que aprendeu' },
        ],
        correctOrder: ['ini', 'meio', 'fim'],
        hint: 'Primeiro apresentamos o cenário (Início), depois o acontecimento principal (Meio) e por último a conclusão (Fim).',
        explanation:
          'Perfeito! Com esses 3 blocos prontos na cabeça, a folha em branco nunca mais assusta.',
      },
      {
        id: 'noi-2',
        kind: 'choice',
        contextText:
          'A professora pediu: "Explique por que é importante beber água." O aluno travou e não sabe como começar a frase.',
        highlightWord: 'travou',
        prompt: 'Qual é o melhor truque para destravar a escrita?',
        options: [
          'Ficar parado olhando a folha até acabar a aula',
          'Usar as próprias palavras da pergunta para começar: "É importante beber água porque..."',
          'Escrever uma palavra solta sem explicar nada',
          'Copiar a resposta do colega sem entender',
        ],
        correctIndex: 1,
        hint: 'A própria pergunta já dá o começo da resposta pronto!',
        explanation:
          'Truque de ouro! Reaproveitar o começo da pergunta destrava a escrita em segundos em qualquer matéria.',
      },
    ],
  },
  {
    id: 'neuro-detetive-erro',
    title: 'Detetive do Próprio Erro: Revisão Inteligente',
    subject: 'Automonitoramento',
    format: 'visual',
    estimatedMinutes: 7,
    badgeIcon: '🔍',
    badgeName: 'Detetive Atento',
    cognitiveDomain: 'Automonitoramento & Análise Construtiva do Erro',
    scientificBasis: 'Metacognição & Calibração de Erro (Flavell · Zimmerman)',
    schoolTransferTip:
      'Quando corrigir uma lição ou prova, pergunte: "Esse erro foi por pressa, por pular uma palavra ou porque ainda não sei a regra?"',
    description:
      'Transforma o erro em pista de melhoria: ensina a encontrar detalhes errados e diagnosticar como evitar na próxima vez.',
    steps: [
      {
        id: 'nde-1',
        kind: 'choice',
        contextText:
          'Pedro leu a conta "15 - 3" correndo e escreveu "18" porque somou sem ver o sinal de menos.',
        highlightWord: 'sinal de menos',
        prompt: 'Como Detetive do Erro, qual foi a causa real desse erro do Pedro?',
        options: [
          'Ele não sabe fazer conta nenhuma',
          'Erro de pressa/atenção: não checou o sinal antes de calcular',
          'A conta estava impossível',
          'Faltou escrever mais bonito',
        ],
        correctIndex: 1,
        hint: 'Ele sabia calcular, mas não olhou o sinal (-) com calma antes de começar.',
        explanation:
          'Exato! Quando a gente descobre que o erro foi "não olhei o sinal", sabe exatamente o que melhorar da próxima vez — sem desanimar!',
      },
      {
        id: 'nde-2',
        kind: 'choice',
        contextText:
          'Na revisão final de uma frase escrita no caderno: "O gato subiu na arvores."',
        highlightWord: 'revisão final',
        prompt: 'Qual detalhe o Detetive Atento encontra e corrige antes de entregar?',
        options: [
          'Está tudo perfeito',
          'Faltou concordar "na árvore" (singular) com acento agudo em árvore',
          'Deveria apagar a frase inteira',
          'Faltou trocar gato por cachorro',
        ],
        correctIndex: 1,
        hint: 'Leia em voz baixa: "na arvores" soa estranho — o certo é "na árvore".',
        explanation:
          'Excelente! Ler a própria resposta em voz baixa durante a revisão faz o ouvido pegar erros que o olho pulou.',
      },
    ],
  },
  {
    id: 'neuro-ciclo3-piloto-autonomo',
    title: 'Desafio Final do Trimestre: Piloto Autônomo',
    subject: 'Integração · Módulo 3',
    format: 'micropassos',
    estimatedMinutes: 9,
    badgeIcon: '🎓',
    badgeName: 'Piloto Autônomo',
    cognitiveDomain: 'Integração Completa das 12 Aulas de Funções Executivas e Metacognição',
    scientificBasis: 'Síntese Executiva & Transferência Escolar (Diamond · Dawson & Guare · Zimmerman)',
    schoolTransferTip:
      'Parabéns por completar o ciclo de 12 aulas! Agora a criança tem o kit completo: Freio, Varredura, Memória, Flexibilidade, STOP·VERBO·DADOS, Plano de Voo e Revisão.',
    description:
      'Missão final de formatura do trimestre que integra todas as estratégias aprendidas da Aula 1 à Aula 11.',
    steps: [
      {
        id: 'nc3-1',
        kind: 'sequence',
        contextText:
          'Você está diante de uma questão difícil na prova da escola. Monte o roteiro completo de um Piloto Autônomo:',
        highlightWord: 'Piloto Autônomo',
        prompt: 'Toque nos 4 passos na ordem ideal para resolver qualquer questão difícil:',
        sequenceItems: [
          { id: 'p1', emoji: '🛑', label: '1. Parar 3s e respirar (Freio)' },
          { id: 'p2', emoji: '🧭', label: '2. Achar o verbo e os dados úteis' },
          { id: 'p3', emoji: '✏️', label: '3. Resolver com calma passo a passo' },
          { id: 'p4', emoji: '🔍', label: '4. Conferir sinal e comando no final' },
        ],
        correctOrder: ['p1', 'p2', 'p3', 'p4'],
        hint: 'Primeiro freia a pressa, depois entende o comando, executa com calma e por fim revisa!',
        explanation:
          'Sensacional! Esse roteiro de 4 passos funciona em qualquer matéria, em qualquer escola, para a vida toda.',
      },
      {
        id: 'nc3-2',
        kind: 'choice',
        contextText:
          'DESAFIO FINAL COM REGRA DUPLA: Escolha a única estratégia que ajuda o cérebro a aprender DE VERDADE e que NÃO depende de sorte:',
        highlightWord: 'NÃO depende',
        prompt: 'Qual opção resume o segredo de quem aprende melhor?',
        options: [
          'Chutar rápido para acabar primeiro',
          'Estudar um pouquinho por dia, usar estratégias de organização e revisar com calma',
          'Estudar só na véspera com sono',
          'Desistir na primeira vez que erra',
        ],
        correctIndex: 1,
        hint: 'Lembre de tudo que treinamos nas 12 aulas: calma, blocos curtos, organização e revisão!',
        explanation:
          '🎓 PARABÉNS! Você concluiu a Trilha Completa de 12 Aulas de Funções Executivas e conquistou o selo Piloto Autônomo!',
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
    'neuro-ciclo1-integrador',
    'neuro-flexibilidade-regras',
    'neuro-protocolo-comando',
    'neuro-planejamento-estudo',
    'neuro-ciclo2-estrategista',
    'neuro-gestao-tempo',
    'neuro-organizar-ideias',
    'neuro-detetive-erro',
    'neuro-ciclo3-piloto-autonomo',
  ],
  impulsividade: [
    'neuro-inibitorio-freio',
    'neuro-detetive-erro',
    'neuro-planejamento-estudo',
    'neuro-ciclo1-integrador',
    'neuro-protocolo-comando',
    'neuro-flexibilidade-regras',
    'neuro-gestao-tempo',
    'neuro-ciclo2-estrategista',
    'neuro-atencao-varredura',
    'neuro-memoria-operacional',
    'neuro-organizar-ideias',
    'neuro-ciclo3-piloto-autonomo',
  ],
  desatencao: [
    'neuro-atencao-varredura',
    'neuro-memoria-operacional',
    'neuro-protocolo-comando',
    'neuro-ciclo1-integrador',
    'neuro-inibitorio-freio',
    'neuro-detetive-erro',
    'neuro-planejamento-estudo',
    'neuro-ciclo2-estrategista',
    'neuro-flexibilidade-regras',
    'neuro-gestao-tempo',
    'neuro-organizar-ideias',
    'neuro-ciclo3-piloto-autonomo',
  ],
  rigidez: [
    'neuro-flexibilidade-regras',
    'neuro-planejamento-estudo',
    'neuro-gestao-tempo',
    'neuro-ciclo1-integrador',
    'neuro-organizar-ideias',
    'neuro-inibitorio-freio',
    'neuro-memoria-operacional',
    'neuro-ciclo2-estrategista',
    'neuro-protocolo-comando',
    'neuro-atencao-varredura',
    'neuro-detetive-erro',
    'neuro-ciclo3-piloto-autonomo',
  ],
  interpretacao: [
    'neuro-protocolo-comando',
    'neuro-organizar-ideias',
    'neuro-memoria-operacional',
    'neuro-ciclo1-integrador',
    'neuro-atencao-varredura',
    'neuro-detetive-erro',
    'neuro-inibitorio-freio',
    'neuro-ciclo2-estrategista',
    'neuro-flexibilidade-regras',
    'neuro-planejamento-estudo',
    'neuro-gestao-tempo',
    'neuro-ciclo3-piloto-autonomo',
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

export const ENGLISH_KIDS_MISSIONS: Mission[] = [
  {
    id: 'eng-kids-1-chunks',
    title: 'English 1: Greetings & Social Chunks',
    subject: 'Inglês · Starter',
    format: 'auditivo',
    difficultyLevel: 'iniciante',
    moduleLabel: 'Módulo 1 · Starter (Chunks & Vocabulário)',
    estimatedMinutes: 6,
    badgeIcon: '🇬🇧',
    badgeName: 'First Words',
    cognitiveDomain: 'Aquisição Lexical por Blocos Funcionais (Lexical Approach / Krashen)',
    scientificBasis: 'Comprehensible Input (Stephen Krashen) · Lexical Approach (Michael Lewis)',
    schoolTransferTip:
      'Pratique expressões inteiras em situações reais ("Good morning", "Excuse me", "Thank you") sem traduzir palavra por palavra.',
    description:
      'Aprende cumprimentos e expressões funcionais em inglês por blocos de sentido e contexto social.',
    steps: [
      {
        id: 'ek1-1',
        kind: 'choice',
        contextText:
          'Você chegou na escola às 8h da manhã e encontrou a professora na porta da sala.',
        highlightWord: '8h da manhã',
        prompt: 'Qual bloco funcional é usado para cumprimentar pela manhã?',
        options: ['Good night, teacher!', 'Good morning, teacher!', 'Goodbye, teacher!', 'Sweet dreams!'],
        correctIndex: 1,
        hint: 'Good night é usado ao dormir/despedir à noite; pela manhã usamos Good morning.',
        explanation: 'Very good! "Good morning" cumprimenta pela manhã; "Good night" é despedida à noite.',
      },
      {
        id: 'ek1-2',
        kind: 'choice',
        contextText:
          'Você precisa pedir licença educadamente para passar entre dois colegas na sala de aula.',
        highlightWord: 'pedir licença',
        prompt: 'Qual expressão em inglês significa "Com licença"?',
        options: ['You are welcome', 'Excuse me', 'Happy birthday', 'I am hungry'],
        correctIndex: 1,
        hint: '"You are welcome" é "de nada"; para pedir licença ou chamar atenção com educação usamos "Excuse me".',
        explanation: 'Perfeito! "Excuse me" é o bloco curinga para pedir licença com educação.',
      },
    ],
  },
  {
    id: 'eng-kids-2-colors-school',
    title: 'English 2: Classroom Objects & Spelling Precision',
    subject: 'Inglês · Starter',
    format: 'visual',
    difficultyLevel: 'iniciante',
    moduleLabel: 'Módulo 1 · Starter (Chunks & Vocabulário)',
    estimatedMinutes: 6,
    badgeIcon: '🎒',
    badgeName: 'School Explorer',
    cognitiveDomain: 'Codificação Dupla (Imagem ↔ Ortografia em L2) & Atenção Ortográfica',
    scientificBasis: 'Dual Coding Theory (Allan Paivio) · Rastreamento Ortográfico em L2',
    schoolTransferTip:
      'Em inglês, palavras parecidas mudam por 1 letra (Book / Look / Boot). Olhe sempre a primeira e a última letra!',
    description:
      'Treina associação visual direta e precisão ortográfica diferenciando palavras parecidas em inglês.',
    steps: [
      {
        id: 'ek2-1',
        kind: 'visual_grid',
        contextText:
          'Atenção às letras parecidas! Encontre APENAS os 3 cartões escritos exatamente "Book" (livro), ignorando Look, Boot e Cook:',
        highlightWord: 'Book',
        prompt: 'Toque apenas nos 3 cartões "Book":',
        gridItems: [
          { id: 'e1', emoji: '👀', label: 'Look', isTarget: false },
          { id: 'e2', emoji: '📘', label: 'Book', isTarget: true },
          { id: 'e3', emoji: '🥾', label: 'Boot', isTarget: false },
          { id: 'e4', emoji: '📘', label: 'Book', isTarget: true },
          { id: 'e5', emoji: '👨‍🍳', label: 'Cook', isTarget: false },
          { id: 'e6', emoji: '✏️', label: 'Pen', isTarget: false },
          { id: 'e7', emoji: '📘', label: 'Book', isTarget: true },
          { id: 'e8', emoji: '🥾', label: 'Boot', isTarget: false },
          { id: 'e9', emoji: '👀', label: 'Look', isTarget: false },
        ],
        hint: 'Começa com B e termina com K: B-O-O-K.',
        explanation: 'Awesome! Diferenciar Book, Look, Boot e Cook fortalece sua leitura em inglês.',
      },
      {
        id: 'ek2-2',
        kind: 'choice',
        contextText:
          'Na frase: "Put your PENCIL and ERASER inside yourpencil case."',
        highlightWord: 'PENCIL and ERASER',
        prompt: 'Quais dois objetos devem ser guardados no estojo?',
        options: [
          'Livro e régua',
          'Lápis e borracha',
          'Tesoura e cola',
          'Caderno e mochila',
        ],
        correctIndex: 1,
        hint: 'Pencil = lápis · Eraser = borracha (vem de erase = apagar).',
        explanation: 'Great! Pencil (lápis) e Eraser (borracha).',
      },
    ],
  },
  {
    id: 'eng-kids-3-routine',
    title: 'English 3: Action Verbs & Daily Routine',
    subject: 'Inglês · Explorer',
    format: 'micropassos',
    difficultyLevel: 'intermediario',
    moduleLabel: 'Módulo 2 · Explorer (Rotina & Perguntas)',
    estimatedMinutes: 7,
    badgeIcon: '⏰',
    badgeName: 'Routine Master',
    cognitiveDomain: 'Verbos de Ação, Sequenciamento Temporal & Negação (do not / don’t)',
    scientificBasis: 'Total Physical Response — TPR (James Asher)',
    schoolTransferTip:
      'Associe verbos de rotina a gestos e preste muita atenção quando aparecer "DON\'T" antes do verbo (inverte o sentido!).',
    description:
      'Organiza verbos da rotina diária em inglês e treina leitura atenta de frases afirmativas vs. negativas (don’t).',
    steps: [
      {
        id: 'ek3-1',
        kind: 'sequence',
        contextText: 'Monte a rotina escolar em inglês na ordem cronológica do dia:',
        highlightWord: 'ordem cronológica',
        prompt: 'Toque nas 4 ações do começo da manhã até a hora de dormir:',
        sequenceItems: [
          { id: 'wake', emoji: '🌅', label: 'Wake up early' },
          { id: 'go', emoji: '🏫', label: 'Go to school' },
          { id: 'do', emoji: '📝', label: 'Do homework' },
          { id: 'sleep', emoji: '🌙', label: 'Go to sleep' },
        ],
        correctOrder: ['wake', 'go', 'do', 'sleep'],
        hint: 'Wake up (acordar) → Go to school (ir à escola) → Do homework (fazer lição) → Go to sleep (dormir).',
        explanation: 'Great job! Você conectou os 4 verbos de rotina na sequência natural.',
      },
      {
        id: 'ek3-2',
        kind: 'choice',
        contextText:
          'Leia com o Freio da Impulsividade: "On Sundays, I DON\'T go to school. I play in the park."',
        highlightWord: "DON'T",
        prompt: 'De acordo com a frase, o que acontece aos domingos (Sundays)?',
        options: [
          'A criança vai para a escola cedo',
          'A criança NÃO vai à escola e brinca no parque',
          'A criança tem prova de inglês na escola',
          'A criança não vai ao parque',
        ],
        correctIndex: 1,
        hint: 'Olhe a palavra destacada: DON\'T = NÃO! "I don\'t go to school" = Eu não vou à escola.',
        explanation: 'Spot on! Reparar no "DON\'T" evita entender a frase exatamente ao contrário na prova de inglês.',
      },
    ],
  },
  {
    id: 'eng-kids-4-questions',
    title: 'English 4: Question Words (Who, Where, When, What)',
    subject: 'Inglês · Explorer',
    format: 'micropassos',
    difficultyLevel: 'intermediario',
    moduleLabel: 'Módulo 2 · Explorer (Rotina & Perguntas)',
    estimatedMinutes: 7,
    badgeIcon: '❓',
    badgeName: 'Question Decoder',
    cognitiveDomain: 'Decodificação de Pronomes Interrogativos (WH-Questions)',
    scientificBasis: 'Gramática Funcional & Leitura Estratégica em L2 (Nation, 2009)',
    schoolTransferTip:
      'Nas provas de inglês, olhe a 1ª palavra da pergunta: WHO pede pessoa, WHERE pede lugar, WHEN pede tempo/data e WHAT pede coisa/ação.',
    description:
      'Ensina a decodificar imediatamente o que uma pergunta em inglês está pedindo pela palavra inicial (WH-word).',
    steps: [
      {
        id: 'ek4-q1',
        kind: 'choice',
        contextText:
          'Texto curto: " Emma studies English at school every Tuesday morning."\nPergunta da prova: "WHERE does Emma study English?"',
        highlightWord: 'WHERE',
        prompt: 'A pergunta começa com "WHERE" (onde). Qual resposta responde exatamente ao comando?',
        options: [
          'Emma (quem)',
          'At school (na escola — lugar)',
          'Every Tuesday morning (quando)',
          'English (o quê)',
        ],
        correctIndex: 1,
        hint: 'WHERE = ONDE (lugar)! Procure no texto o lugar onde ela estuda.',
        explanation: 'Perfeito! Saber que WHERE pede LUGAR e WHEN pede TEMPO resolve metade da interpretação em inglês.',
      },
      {
        id: 'ek4-q2',
        kind: 'choice',
        contextText:
          'Mesmo texto: "Emma studies English at school every Tuesday morning."\nAgora a pergunta mudou: "WHEN does Emma study English?"',
        highlightWord: 'WHEN',
        prompt: 'Agora a pergunta começa com "WHEN" (quando). Qual é a resposta certa?',
        options: [
          'At school',
          'Every Tuesday morning (toda terça de manhã)',
          'Emma',
          'At home',
        ],
        correctIndex: 1,
        hint: 'WHEN = QUANDO (dia, horário ou momento)!',
        explanation: 'Brilliant! Trocar WHERE por WHEN muda completamente o foco da resposta.',
      },
    ],
  },
  {
    id: 'eng-kids-5-cognates',
    title: 'English 5: True Cognates vs. False Friends (Pegadinhas)',
    subject: 'Inglês · Reader',
    format: 'narrativa',
    difficultyLevel: 'avancado',
    moduleLabel: 'Módulo 3 · Reader (Cognatos & Inferência)',
    estimatedMinutes: 8,
    badgeIcon: '🧭',
    badgeName: 'Cognate Detective',
    cognitiveDomain: 'Controle Inibitório Lexical em L2 (Cognatos vs. Falsos Cognatos)',
    scientificBasis: 'Estratégias Metacognitivas em Leitura de L2 (Rebecca Oxford) · Transferência Interlinguística',
    schoolTransferTip:
      'Palavras transparentes ajudam muito (important, family, animal), mas freie o impulso diante dos Falsos Amigos: LIBRARY = biblioteca (não livraria!) e PRETEND = fingir (não pretender!).',
    description:
      'Usa palavras parecidas com o português a favor da leitura e treina o freio contra falsos cognatos clássicos.',
    steps: [
      {
        id: 'ek5-1',
        kind: 'choice',
        contextText:
          'Pegadinha clássica: "Leo went to the school LIBRARY to borrow a science book for free."',
        highlightWord: 'LIBRARY',
        prompt: 'Pelo contexto ("borrow for free" = pegar emprestado de graça na escola), o que significa LIBRARY?',
        options: [
          'Livraria do shopping (onde se compra livros)',
          'Biblioteca (onde se empresta e lê livros)',
          'Laboratório de química',
          'Quadra de esportes',
        ],
        correctIndex: 1,
        hint: 'Em inglês, livraria é BOOKSTORE. Na escola, onde pegamos livros emprestados de graça?',
        explanation: 'Excelente! LIBRARY = Biblioteca (falso cognato clássico de prova!).',
      },
      {
        id: 'ek5-2',
        kind: 'choice',
        contextText:
          'Você chega diante de uma porta em inglês escrita "PUSH". Seu impulso brasileiro pensa em "puxar", mas cuidado!',
        highlightWord: 'PUSH',
        prompt: 'O que você deve fazer quando a placa da porta diz "PUSH"?',
        options: [
          'Puxar a porta para trás',
          'Empurrar a porta para frente (puxar em inglês é PULL)',
          'Bater na porta três vezes',
          'Não entrar porque está trancada',
        ],
        correctIndex: 1,
        hint: 'PUSH é um falso amigo famoso: PUSH = EMPURRAR (e PULL = PUXAR)!',
        explanation: 'Mandou muito bem! Frear o impulso em PUSH (empurrar) vs PULL (puxar) é controle inibitório puro aplicado ao inglês.',
      },
    ],
  },
  {
    id: 'eng-kids-6-inference',
    title: 'English 6: Context Clues & Story Inference',
    subject: 'Inglês · Reader',
    format: 'narrativa',
    difficultyLevel: 'avancado',
    moduleLabel: 'Módulo 3 · Reader (Cognatos & Inferência)',
    estimatedMinutes: 8,
    badgeIcon: '📖',
    badgeName: 'Fluent Reader',
    cognitiveDomain: 'Inferência Lexical por Contexto (Top-Down Reading Strategy)',
    scientificBasis: 'Compreensão Leitora Estratégica em L2 (Grabe & Stoller)',
    schoolTransferTip:
      'Nunca trave porque não sabe 1 palavra do texto em inglês! Leia as palavras vizinhas para deduzir o sentido geral.',
    description:
      'Treina descobrir o significado de palavras desconhecidas em inglês usando as pistas da frase ao redor.',
    steps: [
      {
        id: 'ek6-1',
        kind: 'choice',
        contextText:
          'Leia mesmo sem conhecer a palavra em maiúsculas:\n"After running for two hours in the hot sun without water, Max was very THIRSTY."',
        highlightWord: 'THIRSTY',
        prompt: 'Juntando as pistas ("running 2 hours" + "hot sun" + "without water"), o que significa THIRSTY?',
        options: [
          'Com muito frio',
          'Com muita sede',
          'Com muito sono de manhã',
          'Muito atrasado para a aula',
        ],
        correctIndex: 1,
        hint: 'Correu no sol quente SEM ÁGUA (without water). Como a pessoa fica sem água?',
        explanation: 'Brilliant! Você descobriu que THIRSTY = com sede usando apenas as pistas do texto, sem dicionário!',
      },
      {
        id: 'ek6-2',
        kind: 'choice',
        contextText:
          '"The test was not difficult. In fact, all students finished quickly because it was very EASY."',
        highlightWord: 'not difficult',
        prompt: 'A pista "not difficult" (não era difícil) ajuda a concluir que "EASY" significa:',
        options: ['Impossível', 'Fácil', 'Barulhento', 'Escuro'],
        correctIndex: 1,
        hint: 'Se o teste NÃO era difícil e todos terminaram rápido, ele era...',
        explanation: 'Congratulations! Usar antônimos ("not difficult" → "easy") é estratégia avançada de leitura em inglês.',
      },
    ],
  },
];
