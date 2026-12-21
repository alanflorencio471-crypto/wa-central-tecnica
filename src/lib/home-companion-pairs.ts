// =============================================================================
// PARES COMPLEMENTARES DE CASA (53 AULAS: SALA <-> CASA)
// Cada aula realizada em sala com a professora possui aqui seu Exercício-Par
// Complementar inédito para ser feito em casa com supervisão dos pais,
// praticando a MESMA estratégia cognitiva/pedagógica com questões novas
// e acumulando estrelas nas duas etapas (Sala + Casa).
// =============================================================================

import type { Mission, MissionStep } from './learning-trails';

export interface HomeCompanionPair {
  homeTitle: string;
  homeParentGoal: string;
  homeSteps: MissionStep[];
}

export const HOME_COMPANION_BY_MISSION_ID: Record<string, HomeCompanionPair> = {
  // ==================== 1. NEUROPSICOPEDAGOGIA (12 AULAS) ====================
  'neuro-inibitorio-freio': {
    homeTitle: 'Par de Casa · Freio da Impulsividade em Situações do Dia a Dia',
    homeParentGoal:
      'Observe se a criança espera 3 segundos e lê a palavra destacada (EXCETO / INVERTIDA) antes de tocar na resposta.',
    homeSteps: [
      {
        id: 'h-ni-1',
        kind: 'choice',
        contextText:
          'REGRA COMPLEMENTAR DE CASA: Todos abaixo são meios de transporte, EXCETO um intruso. Pare 3 segundos antes de escolher!',
        highlightWord: 'EXCETO',
        prompt: 'Qual opção NÃO é um meio de transporte (atende à palavra EXCETO)?',
        options: ['Bicicleta', 'Helicóptero', 'Semáforo', 'Trem'],
        correctIndex: 2,
        hint: 'EXCETO significa "menos este". Semáforo organiza o trânsito, mas não transporta ninguém!',
        explanation: 'Freio impecável em casa! Você leu "EXCETO" e não clicou no primeiro veículo que viu.',
      },
      {
        id: 'h-ni-2',
        kind: 'choice',
        contextText:
          'REGRA INVERTIDA EM CASA: Quando aparecer "QUENTE", escolha algo GELADO. Quando aparecer "GELADO", escolha algo QUENTE.\n\nComando agora: QUENTE.',
        highlightWord: 'QUENTE',
        prompt: 'Pela Regra Invertida, qual é a resposta certa para "QUENTE"?',
        options: ['Sopa fervendo', 'Cubo de gelo', 'Fogão aceso', 'Chá morno'],
        correctIndex: 1,
        hint: 'Segure o impulso! Na regra invertida, QUENTE pede algo bem GELADO.',
        explanation: 'Mandou super bem! Você aplicou em casa o mesmo freio cognitivo aprendido na sala.',
      },
    ],
  },
  'neuro-atencao-varredura': {
    homeTitle: 'Par de Casa · Varredura Visual com Palavras e Códigos Novos',
    homeParentGoal:
      'Incentive seu filho(a) a passar o dedo linha por linha na tela, da esquerda para a direita, sem pular para o meio.',
    homeSteps: [
      {
        id: 'h-na-1',
        kind: 'visual_grid',
        contextText: 'Em casa, use o olhar linha por linha! Cuidado com letras parecidas (m / n, l / t).',
        highlightWord: 'mala',
        prompt: 'Encontre APENAS os 3 cartões com a palavra exata "mala" (ignore nala, mata e mola):',
        gridItems: [
          { id: 'hg1', emoji: '🧳', label: 'nala', isTarget: false },
          { id: 'hg2', emoji: '🧳', label: 'mala', isTarget: true },
          { id: 'hg3', emoji: '🧳', label: 'mata', isTarget: false },
          { id: 'hg4', emoji: '🧳', label: 'mola', isTarget: false },
          { id: 'hg5', emoji: '🧳', label: 'mala', isTarget: true },
          { id: 'hg6', emoji: '🧳', label: 'mata', isTarget: false },
          { id: 'hg7', emoji: '🧳', label: 'mala', isTarget: true },
          { id: 'hg8', emoji: '🧳', label: 'nala', isTarget: false },
          { id: 'hg9', emoji: '🧳', label: 'mola', isTarget: false },
        ],
        hint: 'Confira as 4 letras: M - A - L - A (cuidado com T no lugar do L e O no lugar do A).',
        explanation: 'Olhar cirúrgico em casa! Nenhuma letra parecida passou batido.',
      },
      {
        id: 'h-na-2',
        kind: 'visual_grid',
        contextText: 'Agora com números espelhados novos! Varra da primeira à última linha.',
        highlightWord: '25',
        prompt: 'Toque APENAS nos 3 cartões com o número exato "25" (ignore 52, 22 e 55):',
        gridItems: [
          { id: 'hn1', emoji: '🔢', label: '52', isTarget: false },
          { id: 'hn2', emoji: '🔢', label: '25', isTarget: true },
          { id: 'hn3', emoji: '🔢', label: '22', isTarget: false },
          { id: 'hn4', emoji: '🔢', label: '55', isTarget: false },
          { id: 'hn5', emoji: '🔢', label: '52', isTarget: false },
          { id: 'hn6', emoji: '🔢', label: '25', isTarget: true },
          { id: 'hn7', emoji: '🔢', label: '25', isTarget: true },
          { id: 'hn8', emoji: '🔢', label: '22', isTarget: false },
          { id: 'hn9', emoji: '🔢', label: '52', isTarget: false },
        ],
        hint: 'Primeiro o 2, depois o 5 (25).',
        explanation: 'Parabéns! Par de varredura de casa concluído com precisão.',
      },
    ],
  },
  'neuro-memoria-operacional': {
    homeTitle: 'Par de Casa · Memória Operacional com Sequência Nova',
    homeParentGoal:
      'Peça para a criança repetir a sequência baixinho antes de inverter — isso fortalece a alça fonológica da memória.',
    homeSteps: [
      {
        id: 'h-nm-1',
        kind: 'sequence',
        contextText:
          'Sequência nova de casa: 1º LUA → 2º GATO → 3º BOLA → 4º TREM.\n\nDesafio: toque nos cartões na ORDEM INVERSA (do último para o primeiro)!',
        highlightWord: 'ORDEM INVERSA',
        prompt: 'Monte de TRÁS PARA FRENTE (começando por Trem):',
        sequenceItems: [
          { id: 'lua', emoji: '🌙', label: 'Lua' },
          { id: 'gato', emoji: '🐱', label: 'Gato' },
          { id: 'bola', emoji: '⚽', label: 'Bola' },
          { id: 'trem', emoji: '🚂', label: 'Trem' },
        ],
        correctOrder: ['trem', 'bola', 'gato', 'lua'],
        hint: 'Último foi Trem, antes dele Bola, antes Gato e o primeiro era Lua!',
        explanation: 'Memória operacional afiadíssima em casa!',
      },
      {
        id: 'h-nm-2',
        kind: 'choice',
        contextText:
          'Recado de casa com 2 partes: "Traga da cozinha o copo verde e o guardanapo, MAS deixe a jarra de vidro no balcão."',
        highlightWord: 'MAS deixe',
        prompt: 'O que NÃO deve ser trazido da cozinha?',
        options: ['O copo verde', 'O guardanapo', 'A jarra de vidro', 'O prato azul'],
        correctIndex: 2,
        hint: 'Lembre da exceção depois da palavra MAS!',
        explanation: 'Excelente! Você guardou o recado completo sem esquecer a restrição final.',
      },
    ],
  },
  'neuro-ciclo1-integrador': {
    homeTitle: 'Par de Casa · Consolidação do Ciclo 1 em Família',
    homeParentGoal:
      'Este exercício fecha o Mês 1 em casa combinando Freio + Varredura + Memória de duas regras.',
    homeSteps: [
      {
        id: 'h-nc1-1',
        kind: 'choice',
        contextText:
          'DESAFIO DUPLO DE CASA: Escolha a única fruta que NÃO é amarela E começa com a letra "M".',
        highlightWord: 'NÃO é amarela',
        prompt: 'Qual fruta cumpre as duas regras ao mesmo tempo?',
        options: ['Banana', 'Melancia', 'Maracujá', 'Uva'],
        correctIndex: 1,
        hint: 'Maracujá começa com M, mas é amarelo! Uva não é amarela, mas começa com U.',
        explanation: 'Show! Melancia começa com M e não é amarela — você cruzou as duas regras sem pressa!',
      },
    ],
  },
  'neuro-flexibilidade-regras': {
    homeTitle: 'Par de Casa · Troca de Marcha com Novos Critérios',
    homeParentGoal:
      'Repare se a criança percebe o aviso "A REGRA MUDOU" na transição entre a etapa 1 e a etapa 2.',
    homeSteps: [
      {
        id: 'h-nf-1',
        kind: 'choice',
        contextText: 'ETAPA 1 DE CASA — CRITÉRIO: COR.\nEscolha o único item que tem a cor VERMELHA.',
        highlightWord: 'VERMELHA',
        prompt: 'Pelo critério COR, qual item é vermelho?',
        options: ['Morango', 'Limão', 'Alface', 'Abacate'],
        correctIndex: 0,
        hint: 'Qual desses alimentos é vermelhinho?',
        explanation: 'Certo! Agora prepare-se para trocar a marcha do pensamento!',
      },
      {
        id: 'h-nf-2',
        kind: 'choice',
        contextText:
          'A REGRA MUDOU EM CASA!\nETAPA 2 — NOVO CRITÉRIO: PRIMEIRA LETRA (esqueça a cor!).\nEscolha a única palavra que começa com a letra "P".',
        highlightWord: 'letra "P"',
        prompt: 'Usando o NOVO critério (1ª letra), qual começa com P?',
        options: ['Tomate', 'Maçã', 'Pera', 'Cereja'],
        correctIndex: 2,
        hint: 'Ignore as frutas vermelhas (Tomate, Maçã, Cereja) — agora vale começar com P!',
        explanation: 'Flexibilidade nota 10! Você largou o critério "vermelho" na hora e focou na letra P (Pera).',
      },
    ],
  },
  'neuro-protocolo-comando': {
    homeTitle: 'Par de Casa · Aplicando STOP · VERBO · DADOS em Casa',
    homeParentGoal:
      'Peça para a criança apontar com o dedo qual dado do problema é só "enfeite" antes de responder.',
    homeSteps: [
      {
        id: 'h-np-1',
        kind: 'choice',
        contextText:
          'Enunciado de casa:\n"No sábado às 10 horas, Júlia colheu 8 flores brancas e 6 flores rosas no jardim da avó. Quantas flores Júlia colheu no total?"',
        highlightWord: 'Quantas flores',
        prompt: 'Qual dado desse enunciado NÃO entra na conta (é distrator)?',
        options: [
          'As 8 flores brancas',
          'As 6 flores rosas',
          'O horário "às 10 horas" do sábado',
          'O total de flores colhidas',
        ],
        correctIndex: 2,
        hint: 'O relógio marcar 10 horas muda a quantidade de flores colhidas?',
        explanation: 'Isso mesmo! Quem não filtra acaba somando 10 + 8 + 6 = 24 por engano, quando o certo é só 8 + 6 = 14.',
      },
    ],
  },
  'neuro-planejamento-estudo': {
    homeTitle: 'Par de Casa · Montando Nosso Cantinho Real de Estudo',
    homeParentGoal:
      'Aproveite esta atividade rápida para combinar com a criança onde será o cantinho fixo de lição em casa.',
    homeSteps: [
      {
        id: 'h-npl-1',
        kind: 'choice',
        contextText:
          'Chegou a hora de começar a lição de casa e existem 3 lugares possíveis. Qual ambiente ajuda o cérebro a terminar mais rápido e sem cansar?',
        highlightWord: 'sem cansar',
        prompt: 'Escolha o melhor cantinho de estudo:',
        options: [
          'No sofá com a TV ligada em volume alto',
          'Em uma mesa iluminada, só com o material daquela matéria e água por perto',
          'Na cama deitado no escuro quase dormindo',
          'Com 4 jogos abertos ao lado do caderno',
        ],
        correctIndex: 1,
        hint: 'Menos distração visual e sonora = metade do esforço para se concentrar!',
        explanation: 'Combinado de ouro em casa! Mesa limpa economiza energia mental e sobra mais tempo livre para brincar.',
      },
    ],
  },
  'neuro-ciclo2-estrategista': {
    homeTitle: 'Par de Casa · Fechamento do Ciclo 2 com Supervisão dos Pais',
    homeParentGoal:
      'Converse 1 minuto com seu filho(a) sobre como revisar uma atividade antes de guardar na mochila.',
    homeSteps: [
      {
        id: 'h-nc2-1',
        kind: 'choice',
        contextText:
          'No comando da tarefa de casa estava escrito: "SUBLINHE o título e RESPONDA às duas perguntas finais." Ana só respondeu às duas perguntas.',
        highlightWord: 'SUBLINHE o título e RESPONDA',
        prompt: 'Na checagem final em casa, o que Ana percebeu que faltava fazer?',
        options: [
          'Nada, já estava 100% completo',
          'Faltava cumprir o primeiro verbo do comando: sublinhar o título',
          'Apagar as duas respostas certas',
          'Trocar de caderno',
        ],
        correctIndex: 1,
        hint: 'O comando tinha DOIS verbos: SUBLINHE e RESPONDA!',
        explanation: 'Revisão de estrategista! Conferir os verbos do comando garante 100% da tarefa entregue.',
      },
    ],
  },
  'neuro-gestao-tempo': {
    homeTitle: 'Par de Casa · Dividindo a Semana sem Acumular',
    homeParentGoal:
      'Ajude a criança a perceber como 10–15 minutos por dia evitam correria na véspera da entrega.',
    homeSteps: [
      {
        id: 'h-ngt-1',
        kind: 'sequence',
        contextText: 'Você precisa ler um livrinho fino de 12 páginas até sexta-feira. Organize o plano leve de casa:',
        prompt: 'Ordene os passos para terminar tranquilo antes de sexta:',
        sequenceItems: [
          { id: 'd1', emoji: '📅', label: '1. Segunda: ler páginas 1 a 4 (10 min)' },
          { id: 'd2', emoji: '📅', label: '2. Terça: ler páginas 5 a 8 (10 min)' },
          { id: 'd3', emoji: '📅', label: '3. Quarta: ler páginas 9 a 12 (10 min)' },
          { id: 'd4', emoji: '🗣️', label: '4. Quinta: contar a história para Mãe/Pai' },
        ],
        correctOrder: ['d1', 'd2', 'd3', 'd4'],
        hint: 'Siga a ordem dos dias e das páginas (1–4 → 5–8 → 9–12 → contar a história)!',
        explanation: 'Viu como 12 páginas viram só 4 páginas por dia? Assim nunca pesa!',
      },
    ],
  },
  'neuro-organizar-ideias': {
    homeTitle: 'Par de Casa · Contando o Dia em 3 Blocos (Início, Meio e Fim)',
    homeParentGoal:
      'Depois desta tela, peça para a criança te contar algo legal do dia usando Começo → Meio → Fim!',
    homeSteps: [
      {
        id: 'h-noi-1',
        kind: 'choice',
        contextText:
          'Davi quer escrever sobre um passeio ao zoológico. Ele anotou 3 ideias soltas: (A) Vimos a girafa comer folhas; (B) Chegamos cedo na entrada do zoológico; (C) Voltamos felizes para casa no fim da tarde.',
        highlightWord: 'ordem lógica',
        prompt: 'Qual é a sequência lógica (Início → Meio → Fim) para o texto ficar claro?',
        options: [
          '(C) → (A) → (B)',
          '(B) Chegamos → (A) Vimos a girafa → (C) Voltamos felizes',
          '(A) → (C) → (B)',
        ],
        correctIndex: 1,
        hint: 'Primeiro chega ao local (B), depois vive a atração principal (A) e por fim volta para casa (C).',
        explanation: 'Texto super bem organizado! Planejar a ordem antes de escrever evita apagar tudo no meio.',
      },
    ],
  },
  'neuro-detetive-erro': {
    homeTitle: 'Par de Casa · Caça-Pistas na Revisão de Casa',
    homeParentGoal:
      'Mostre à criança que encontrar o próprio erro em casa vale elogio em dobro — é sinal de maturidade!',
    homeSteps: [
      {
        id: 'h-nde-1',
        kind: 'choice',
        contextText:
          'Revisando a lição de casa, Bia viu que na pergunta "Qual é o DOBRO de 6?" ela tinha escrito "8" (porque somou 6 + 2 em vez de fazer 6 + 6).',
        highlightWord: 'DOBRO de 6',
        prompt: 'Qual pista ajuda Bia a corrigir sozinha essa questão?',
        options: [
          'Lembrar que DOBRO significa duas vezes o mesmo número (6 + 6 = 12)',
          'Deixar errado mesmo para terminar rápido',
          'Chutar qualquer número maior que 100',
        ],
        correctIndex: 0,
        hint: 'Dobro de 6 é dois grupos de 6 (6 + 6)!',
        explanation: 'Detetive nota 1000 em casa! Descobrir e consertar o próprio erro antes de entregar é superpoder de aprendizagem.',
      },
    ],
  },
  'neuro-ciclo3-piloto-autonomo': {
    homeTitle: 'Par de Casa · Celebração do Piloto Autônomo em Família',
    homeParentGoal:
      'Celebre com seu filho(a)! Fechar o par da Aula 12 completa todo o trimestre de Funções Executivas.',
    homeSteps: [
      {
        id: 'h-nc3-1',
        kind: 'choice',
        contextText:
          'Missão final em casa: amanhã você tem uma atividade importante na escola. Qual combinação mostra que você já é um(a) Piloto Autônomo(a)?',
        highlightWord: 'Piloto Autônomo',
        prompt: 'Escolha a atitude completa:',
        options: [
          'Arrumar a mochila na véspera, dormir bem, usar o Freio de 3s nos comandos e revisar sinais no final',
          'Deixar para procurar o estojo só na hora de sair correndo',
          'Responder tudo sem ler os enunciados',
        ],
        correctIndex: 0,
        hint: 'Junte organização prévia + leitura calma + revisão final!',
        explanation: '🏡🎓 PAR COMPLETO CONCLUÍDO! Você conquistou as estrelas da Sala e de Casa como Piloto Autônomo!',
      },
    ],
  },

  // ==================== 2. INGLÊS KIDS (6 AULAS) ====================
  'eng-kids-1-chunks': {
    homeTitle: 'Home Pair 1 · Polite Chunks at Home',
    homeParentGoal: 'Treinem usar "Thank you" e "You’re welcome" hoje no jantar em casa!',
    homeSteps: [
      {
        id: 'h-ek1-1',
        kind: 'choice',
        contextText: 'Em casa, antes de ir dormir à noite, você se despede da sua família em inglês.',
        highlightWord: 'dormir à noite',
        prompt: 'Qual bloco funcional usamos ao ir dormir?',
        options: ['Good morning!', 'Good night!', 'Excuse me!', 'Good afternoon!'],
        correctIndex: 1,
        hint: 'Night = noite! Ao ir dormir dizemos Good night!',
        explanation: 'Sweet! "Good morning" ao acordar e "Good night" ao ir dormir.',
      },
      {
        id: 'h-ek1-2',
        kind: 'choice',
        contextText: 'Você disse "Thank you!" e sua mãe quer responder "De nada!" em inglês.',
        highlightWord: 'De nada',
        prompt: 'Qual expressão responde a "Thank you"?',
        options: ['You are welcome!', 'I am sorry!', 'Good morning!', 'Open the book!'],
        correctIndex: 0,
        hint: 'Thank you → You are welcome!',
        explanation: 'Awesome! Par de conversação completo em casa!',
      },
    ],
  },
  'eng-kids-2-colors-school': {
    homeTitle: 'Home Pair 2 · Backpack Check in English',
    homeParentGoal: 'Peça para a criança apontar 2 objetos reais da mochila falando o nome em inglês.',
    homeSteps: [
      {
        id: 'h-ek2-1',
        kind: 'visual_grid',
        contextText: 'Em casa, encontre APENAS os 3 cartões escritos exatamente "Pen" (caneta), ignorando Pan, Pin e Ten:',
        highlightWord: 'Pen',
        prompt: 'Toque nos 3 cartões "Pen":',
        gridItems: [
          { id: 'hp1', emoji: '🍳', label: 'Pan', isTarget: false },
          { id: 'hp2', emoji: '🖊️', label: 'Pen', isTarget: true },
          { id: 'hp3', emoji: '📌', label: 'Pin', isTarget: false },
          { id: 'hp4', emoji: '🔟', label: 'Ten', isTarget: false },
          { id: 'hp5', emoji: '🖊️', label: 'Pen', isTarget: true },
          { id: 'hp6', emoji: '🍳', label: 'Pan', isTarget: false },
          { id: 'hp7', emoji: '🖊️', label: 'Pen', isTarget: true },
          { id: 'hp8', emoji: '📌', label: 'Pin', isTarget: false },
          { id: 'hp9', emoji: '🔟', label: 'Ten', isTarget: false },
        ],
        hint: 'Procure P - E - N (com a letra E no meio)!',
        explanation: 'Super! Diferenciar Pen, Pan e Pin treina o ouvido e a leitura em inglês.',
      },
    ],
  },
  'eng-kids-3-routine': {
    homeTitle: 'Home Pair 3 · Home Routine & Affirmative vs. Negative',
    homeParentGoal: 'Observe se a criança repara quando a frase tem "DON\'T" (não) antes do verbo.',
    homeSteps: [
      {
        id: 'h-ek3-1',
        kind: 'choice',
        contextText: 'Leia com atenção a frase sobre a rotina de casa:\n"After dinner, I brush my teeth, and I DON\'T watch TV late at night."',
        highlightWord: "DON'T watch TV",
        prompt: 'O que essa frase diz que a criança faz e NÃO faz após o jantar?',
        options: [
          'Assiste TV até tarde e não escova os dentes',
          'Escova os dentes e NÃO assiste TV tarde da noite',
          'Vai para a escola depois do jantar',
        ],
        correctIndex: 1,
        hint: 'Brush my teeth = escovo os dentes · DON\'T watch TV = NÃO assisto TV!',
        explanation: 'Great reading! Você pegou a ação afirmativa e a negativa na mesma frase.',
      },
    ],
  },
  'eng-kids-4-questions': {
    homeTitle: 'Home Pair 4 · Decoding WHO & WHAT at Home',
    homeParentGoal: 'Em sala treinamos WHERE e WHEN; agora em casa completamos o par com WHO e WHAT!',
    homeSteps: [
      {
        id: 'h-ek4-1',
        kind: 'choice',
        contextText:
          'Texto: "Mr. Clark teaches Music on Fridays."\nPergunta: "WHO teaches Music on Fridays?"',
        highlightWord: 'WHO',
        prompt: 'Na sala vimos WHERE (onde) e WHEN (quando). Agora a pergunta começa com "WHO" (quem). Qual é a resposta?',
        options: ['On Fridays', 'Mr. Clark (a pessoa)', 'Music', 'At school'],
        correctIndex: 1,
        hint: 'WHO pergunta QUEM (uma pessoa)!',
        explanation: 'Brilliant! Agora você domina o quarteto: WHO (quem), WHERE (onde), WHEN (quando) e WHAT (o quê)!',
      },
    ],
  },
  'eng-kids-5-cognates': {
    homeTitle: 'Home Pair 5 · New False Friends Challenge',
    homeParentGoal: 'Em sala vimos LIBRARY e PUSH; em casa treinamos PRETEND e LUNCH!',
    homeSteps: [
      {
        id: 'h-ek5-1',
        kind: 'choice',
        contextText:
          'Falso cognato famoso em casa: "At 12:30 pm, the family stopped working to eat LUNCH together: rice, beans and salad."',
        highlightWord: 'LUNCH',
        prompt: 'Pelos alimentos ("rice, beans and salad" às 12h30), o que significa LUNCH em inglês?',
        options: [
          'Lanche rápido da tarde (biscoito)',
          'Almoço (lanche em inglês é SNACK!)',
          'Café da manhã',
        ],
        correctIndex: 1,
        hint: 'Às 12h30 com arroz, feijão e salada é o ALMOÇO!',
        explanation: 'Spot on! LUNCH = Almoço e SNACK = Lanche. Mais uma pegadinha vencida!',
      },
    ],
  },
  'eng-kids-6-inference': {
    homeTitle: 'Home Pair 6 · Context Detective at Home',
    homeParentGoal: 'Incentive seu filho(a) a sublinhar as palavras conhecidas ao redor da palavra nova.',
    homeSteps: [
      {
        id: 'h-ek6-1',
        kind: 'choice',
        contextText:
          '"It was snowing outside, so Sofia put on her warm coat, gloves and SCARF around her neck."',
        highlightWord: 'around her neck',
        prompt: 'Usando as pistas ("snowing" + "warm" + "around her neck" = em volta do pescoço), o que é um SCARF?',
        options: ['Um cachecol', 'Um par de patins', 'Um guarda-sol de praia', 'Uma mochila'],
        correctIndex: 0,
        hint: 'Está nevando e ela colocou em volta do pescoço (neck)!',
        explanation: 'Amazing! Você deduziu "cachecol" (scarf) 100% pelas pistas do contexto!',
      },
    ],
  },

  // ==================== 3. PSICOPEDAGOGIA · PERFIS (15 AULAS) ====================
  'pool-base-enunciado': {
    homeTitle: 'Par de Casa · Palavras-Pista em Problemas Novos',
    homeParentGoal: 'Antes da criança tocar na resposta, pergunte: "Essa história junta, tira ou reparte?"',
    homeSteps: [
      {
        id: 'h-pb-1',
        kind: 'choice',
        contextText: 'Em casa: "Mamãe fez 20 pães de queijo e REPARTIU IGUALMENTE em 4 pratos."',
        highlightWord: 'REPARTIU IGUALMENTE',
        prompt: 'O comando "REPARTIU IGUALMENTE" indica qual operação matemática?',
        options: ['Divisão (20 ÷ 4)', 'Soma (20 + 4)', 'Subtração (20 - 4)'],
        correctIndex: 0,
        hint: 'Distribuir em partes iguais em 4 pratos é DIVIDIR!',
        explanation: 'Perfeito! Na sala treinamos troca e comparação; em casa fechamos com divisão (20 ÷ 4 = 5).',
      },
    ],
  },
  'pool-base-recuperacao': {
    homeTitle: 'Par de Casa · Teste Rápido de Memória Sem Reler',
    homeParentGoal: 'Depois que ela responder, peça para te contar 1 curiosidade da escola de hoje sem olhar o caderno!',
    homeSteps: [
      {
        id: 'h-pbr-1',
        kind: 'choice',
        contextText:
          'Leia uma vez com calma:\n"As corujas enxergam muito bem no escuro e possuem penas macias nas asas que permitem voar quase em silêncio total."',
        highlightWord: 'quase em silêncio',
        prompt: 'Recordando o que leu: o que permite à coruja voar quase sem fazer barulho?',
        options: [
          'O formato especial e macio das penas de suas asas',
          'O fato de ela só caminhar pelo chão',
          'O tamanho do bico amarelo',
        ],
        correctIndex: 0,
        hint: 'Lembre do detalhe sobre as asas dela!',
        explanation: 'Memória ativa treinada em casa com sucesso!',
      },
    ],
  },
  'pool-base-sintese': {
    homeTitle: 'Par de Casa · Escolhendo o Melhor Título para um Parágrafo',
    homeParentGoal: 'Dar um título curto a um parágrafo é o jeito mais fácil de treinar resumo em casa.',
    homeSteps: [
      {
        id: 'h-pbs-1',
        kind: 'choice',
        contextText:
          '"Beber água ao longo do dia mantém a temperatura do corpo equilibrada, ajuda a concentração do cérebro nas aulas e protege os rins."',
        highlightWord: 'benefícios',
        prompt: 'Qual título resume melhor a ideia central desse parágrafo todo?',
        options: [
          'A importância da água para o corpo e o cérebro',
          'Como funcionam os rins humanos',
          'Por que sentimos calor no verão',
        ],
        correctIndex: 0,
        hint: 'O texto fala de 3 benefícios da água (temperatura, cérebro e rins) — escolha o título que abraça os três!',
        explanation: 'Excelente! Um bom título abraça o parágrafo inteiro, não só um detalhe.',
      },
    ],
  },
  'pool-tdah-detetive': {
    homeTitle: 'Par de Casa · Filtro Anti-Ruído com Novos Códigos',
    homeParentGoal: 'Acompanhe sem apressar — valorize a precisão, não a velocidade!',
    homeSteps: [
      {
        id: 'h-pt-1',
        kind: 'visual_grid',
        contextText: 'Novo desafio em casa: encontre APENAS os 3 cartões com o código "M3P" (ignore MP3, N3P e M8P):',
        highlightWord: 'M3P',
        prompt: 'Toque nos 3 cartões exatos "M3P":',
        gridItems: [
          { id: 'ht1', emoji: '🎯', label: 'MP3', isTarget: false },
          { id: 'ht2', emoji: '🎯', label: 'M3P', isTarget: true },
          { id: 'ht3', emoji: '🎯', label: 'N3P', isTarget: false },
          { id: 'ht4', emoji: '🎯', label: 'M8P', isTarget: false },
          { id: 'ht5', emoji: '🎯', label: 'M3P', isTarget: true },
          { id: 'ht6', emoji: '🎯', label: 'MP3', isTarget: false },
          { id: 'ht7', emoji: '🎯', label: 'M3P', isTarget: true },
          { id: 'ht8', emoji: '🎯', label: 'N3P', isTarget: false },
          { id: 'ht9', emoji: '🎯', label: 'M8P', isTarget: false },
        ],
        hint: 'Letra M (três perninhas), número 3 no meio e letra P no final!',
        explanation: 'Filtro laser ativado em casa! Zero confusão com MP3 ou M8P.',
      },
    ],
  },
  'pool-tdah-rotina': {
    homeTitle: 'Par de Casa · Regra dos 3 Minutos na Lição de Hoje',
    homeParentGoal: 'Use a "Regra dos 3 Minutos" na tarefa escolar desta semana: começar pequeno vence a resistência.',
    homeSteps: [
      {
        id: 'h-ptr-1',
        kind: 'choice',
        contextText: 'Seu caderno tem uma tarefa que parece chata de começar. Como aplicar a técnica das Micro-Metas que você viu na sala?',
        highlightWord: 'Micro-Metas',
        prompt: 'Qual primeiro passo destrava o início sem briga?',
        options: [
          'Reclamar por 30 minutos antes de abrir a mochila',
          'Abrir o caderno, colocar a data e combinar de resolver só a Questão 1 primeiro',
          'Fazer três matérias misturadas ao mesmo tempo',
        ],
        correctIndex: 1,
        hint: 'Começar por uma micro-meta minúscula (data + Questão 1) liga o motor do foco!',
        explanation: 'Isso! Depois que fazemos a Questão 1, continuar para a 2 fica muito mais fácil.',
      },
    ],
  },
  'pool-tdah-checagem': {
    homeTitle: 'Par de Casa · Auditoria de Sinais e Palavras Negativas',
    homeParentGoal: 'Peça para a criança circular os sinais (+, -, ×) na folha da escola antes de guardar o caderno.',
    homeSteps: [
      {
        id: 'h-ptc-1',
        kind: 'choice',
        contextText:
          'Auditoria em casa! Confira estas 3 respostas:\n(1) 15 + 4 = 19\n(2) 30 - 10 = 20\n(3) 18 - 6 = 24',
        highlightWord: '(3) 18 - 6 = 24',
        prompt: 'Qual item precisa ser corrigido antes de guardar a lição?',
        options: ['O item (1)', 'O item (2)', 'O item (3), pois 18 - 6 é 12 (somou por impulso!)'],
        correctIndex: 2,
        hint: 'Olhe o sinal do item (3): era MENOS 6, mas o resultado aumentou para 24!',
        explanation: 'Olho clínico! Pegar o sinal trocado em casa vale estrelas dobradas de atenção.',
      },
    ],
  },
  'pool-disl-rima': {
    homeTitle: 'Par de Casa · Brincando com Sílabas em Família',
    homeParentGoal: 'Use o botão Ouvir se quiser — foco na escuta tranquila dos pedacinhos sonoros.',
    homeSteps: [
      {
        id: 'h-pd-1',
        kind: 'choice',
        contextText: 'Ouça a palavra SA-PA-TO. Se tirarmos a sílaba do meio (PA), qual palavra nova formamos?',
        highlightWord: 'sílaba do meio (PA)',
        prompt: 'SA - [PA] - TO sem o "PA" vira:',
        options: ['SATO', 'PATO', 'SAPA'],
        correctIndex: 0,
        hint: 'Junte a primeira sílaba (SA) direto com a última (TO)!',
        explanation: 'Incrível! Manipular a sílaba do meio é um treino fonológico super poderoso.',
      },
    ],
  },
  'pool-disl-pares-minimos': {
    homeTitle: 'Par de Casa · Pares Sonoros T/D e C/G',
    homeParentGoal: 'Na sala treinamos F/V e P/B; agora em casa completamos com T/D e C/G!',
    homeSteps: [
      {
        id: 'h-pdm-1',
        kind: 'choice',
        contextText: 'Complete com a palavra que faz sentido na frase:\n"O relógio da parede marcou meio-______ em ponto."',
        highlightWord: 'relógio',
        prompt: 'Cuidado com o som de T vs. D: qual palavra completa a frase?',
        options: ['TIA', 'DIA', 'FIA'],
        correctIndex: 1,
        hint: 'No relógio dizemos meio-DIA (com D sonoro)!',
        explanation: 'Excelente! Você diferenciou T e D pelo som e pelo contexto da frase.',
      },
    ],
  },
  'pool-disl-leitura-fatiada': {
    homeTitle: 'Par de Casa · Leitura em Janelas Curtas',
    homeParentGoal: 'Deixe a criança ler cada bloco entre colchetes com uma micro-pausa para respirar.',
    homeSteps: [
      {
        id: 'h-pdl-1',
        kind: 'choice',
        contextText:
          '[No fundo do quintal]  /  [o avô plantou uma mangueira]  /  [para dar sombra no verão.]',
        highlightWord: 'para dar sombra',
        prompt: 'PARA QUE o avô plantou a mangueira?',
        options: ['Para enfeitar a sala', 'Para dar sombra no verão', 'Para construir uma cerca'],
        correctIndex: 1,
        hint: 'Olhe o terceiro bloquinho da frase!',
        explanation: 'Compreensão 100% fluida! Ler por blocos descansa os olhos e guarda o sentido inteiro.',
      },
    ],
  },
  'pool-mat-escada': {
    homeTitle: 'Par de Casa · Valor Posicional com Novos Números',
    homeParentGoal: 'Mostre que inverter a ordem dos dígitos (51 vs 15) muda completamente o tamanho do número.',
    homeSteps: [
      {
        id: 'h-pm-1',
        kind: 'choice',
        contextText: 'Compare os bilhetes 51 e 15. Qual deles representa CINQUENTA E UM (5 dezenas + 1 unidade)?',
        highlightWord: '5 dezenas + 1 unidade',
        prompt: 'Toque no número que tem 5 dezenas:',
        options: ['15', '51', '501'],
        correctIndex: 1,
        hint: 'A casa das dezenas vem à esquerda da unidade: 5 dezenas e 1 unidade = 51!',
        explanation: 'Senso numérico consolidado em casa: 51 = 50 + 1!',
      },
    ],
  },
  'pool-mat-estimativa': {
    homeTitle: 'Par de Casa · Radar de Estimativa no Mercado',
    homeParentGoal: 'No mercado esta semana, brinque de arredondar preços para a dezena mais próxima!',
    homeSteps: [
      {
        id: 'h-pme-1',
        kind: 'choice',
        contextText: 'Um lanche custa R$ 19 e um suco custa R$ 11. Arredonde rápido: 19 é quase 20, e 11 é quase 10.',
        highlightWord: '19 + 11',
        prompt: 'Pelo Detector de Absurdos, quanto dá essa compra?',
        options: ['R$ 30', 'R$ 210', 'R$ 8'],
        correctIndex: 0,
        hint: '20 + 10 = 30!',
        explanation: 'Cálculo mental limpo e certeiro em casa!',
      },
    ],
  },
  'pool-mat-esquema': {
    homeTitle: 'Par de Casa · Esquema Parte-Todo com Subtração Escondida',
    homeParentGoal: 'Verifique se ela não cai na tentação de diminuir ou somar só por uma palavra solta.',
    homeSteps: [
      {
        id: 'h-pms-1',
        kind: 'choice',
        contextText:
          '"Uma caixa cheia tinha 50 bombons. Depois da festa, SOBRARAM 18 bombons na caixa. Quantos bombons foram comidos na festa?"',
        highlightWord: 'foram comidos',
        prompt: 'Temos o Todo inicial (50) e a Parte que sobrou (18). Como descobrimos a parte comida?',
        options: [
          '50 - 18 = 32 bombons comidos',
          '50 + 18 = 68 bombons comidos',
          '18 + 18 = 36',
        ],
        correctIndex: 0,
        hint: 'Nunca podiam ter comido 68 bombons se a caixa só tinha 50! Fazemos Todo (50) menos a Parte que sobrou (18).',
        explanation: 'Raciocínio perfeito! Pensar no Todo (50) impede qualquer resposta maior que 50.',
      },
    ],
  },
  'pool-ans-termometro': {
    homeTitle: 'Par de Casa · Treinando a Pausa 3-2-4 Junto com a Família',
    homeParentGoal: 'Façam 1 respiração 3-2-4 juntos agora (puxa 3s, segura 2s, solta devagar em 4s)!',
    homeSteps: [
      {
        id: 'h-pat-1',
        kind: 'choice',
        contextText: 'Na respiração 3-2-4 que aprendemos na sala, qual parte do ciclo acalma mais o ritmo do coração?',
        highlightWord: 'soltar o ar devagar',
        prompt: 'Como devemos soltar o ar na Pausa da Calma?',
        options: [
          'Soltar devagarinho em 4 segundos, como quem sopra uma bolha de sabão sem estourar',
          'Prender a respiração até ficar vermelho',
          'Respirar super rápido e curto',
        ],
        correctIndex: 0,
        hint: 'Imagine soprar uma bolha de sabão bem suave por 4 segundos!',
        explanation: 'Que paz! Essa ferramenta está sempre com você, em casa e na sala de aula.',
      },
    ],
  },
  'pool-ans-ainda': {
    homeTitle: 'Par de Casa · Frases do "AINDA" na Geladeira de Casa',
    homeParentGoal: 'Elogie quando seu filho(a) tentar de novo uma questão difícil sem desistir.',
    homeSteps: [
      {
        id: 'h-paa-1',
        kind: 'choice',
        contextText: 'Seu irmão ou colega disse: "Desisto, esse texto é difícil demais para mim!"',
        highlightWord: 'AINDA',
        prompt: 'Como você ajudaria a transformar essa frase usando o poder do AINDA?',
        options: [
          '"É verdade, melhor nunca mais ler nada."',
          '"Esse texto parece difícil agora porque AINDA não fatiámos o primeiro parágrafo — vamos ler só 2 linhas?"',
          '"Você tem que ler tudo correndo em 10 segundos!"',
        ],
        correctIndex: 1,
        hint: 'Combine a palavra AINDA com quebrar a tarefa em um pedacinho menor!',
        explanation: 'Lindo! Ensinar a estratégia para outra pessoa prova que você já internalizou o hábito.',
      },
    ],
  },
  'pool-ans-antibranco': {
    homeTitle: 'Par de Casa · Simulação Calma Pré-Prova',
    homeParentGoal: 'Lembre na véspera de provas: "Comece pelas que você já sabe; marque estrelinha nas longas para voltar depois."',
    homeSteps: [
      {
        id: 'h-pab-1',
        kind: 'sequence',
        contextText: 'Ordene em casa os 3 passos do Escudo Anti-Branco para usar na próxima avaliação da escola:',
        prompt: 'Toque do 1º ao 3º passo:',
        sequenceItems: [
          { id: 'ab1', emoji: '⭐', label: '1. Marcar estrelinha na questão travada sem entrar em pânico' },
          { id: 'ab2', emoji: '✅', label: '2. Garantir duas questões fáceis para aquecer a memória' },
          { id: 'ab3', emoji: '🔄', label: '3. Voltar com calma na questão da estrelinha' },
        ],
        correctOrder: ['ab1', 'ab2', 'ab3'],
        hint: 'Marcar e pular sem pânico → Ganhar confiança nas fáceis → Retornar aquecido!',
        explanation: 'Escudo Anti-Branco completo na Sala e em Casa!',
      },
    ],
  },

  // ==================== 4. REFORÇO ESCOLAR · 1º AO 5º ANO (20 AULAS) ====================
  'g1-sons-letras': {
    homeTitle: 'Par de Casa (1º Ano) · Caça-Sons com a Letra P',
    homeParentGoal: 'Na sala treinamos a letra M; agora em casa completem o par procurando o som da letra P!',
    homeSteps: [
      {
        id: 'h-g1-sl-1',
        kind: 'visual_grid',
        contextText: 'Em casa, fale o nome das figuras em voz alta e toque nas 2 que começam com a letra P:',
        highlightWord: 'letra P',
        prompt: 'Quais 2 figuras começam com P?',
        gridItems: [
          { id: 'p1', emoji: '🦆', label: 'Pato', isTarget: true },
          { id: 'p2', emoji: '🐱', label: 'Gato', isTarget: false },
          { id: 'p3', emoji: '🍿', label: 'Pipoca', isTarget: true },
          { id: 'p4', emoji: '🌙', label: 'Lua', isTarget: false },
          { id: 'p5', emoji: '⚽', label: 'Bola', isTarget: false },
          { id: 'p6', emoji: '☀️', label: 'Sol', isTarget: false },
        ],
        hint: 'PA-TO e PI-PO-CA começam com P!',
        explanation: 'Muito bem! PA-TO e PI-PO-CA começam com o som do P!',
      },
    ],
  },
  'g1-silabas-palavras': {
    homeTitle: 'Par de Casa (1º Ano) · Montando Nova Palavra em Sílabas',
    homeParentGoal: 'Bata uma palma suave com a criança para cada sílaba de BO-NE-CA!',
    homeSteps: [
      {
        id: 'h-g1-sp-1',
        kind: 'sequence',
        contextText: 'Na sala montamos SAPATO. Agora em casa monte os 3 pedacinhos da palavra BONECA:',
        highlightWord: 'BONECA',
        prompt: 'Toque na ordem BO → NE → CA:',
        sequenceItems: [
          { id: 'ca', emoji: '3️⃣', label: 'CA' },
          { id: 'bo', emoji: '1️⃣', label: 'BO' },
          { id: 'ne', emoji: '2️⃣', label: 'NE' },
        ],
        correctOrder: ['bo', 'ne', 'ca'],
        hint: '1º BO, 2º NE, 3º CA!',
        explanation: 'Arrasou em casa! BO - NE - CA!',
      },
    ],
  },
  'g1-contando-10': {
    homeTitle: 'Par de Casa (1º Ano) · Novos Amigos do 10',
    homeParentGoal: 'Use os 10 dedos das mãos para a criança visualizar quanto falta de 7 para 10.',
    homeSteps: [
      {
        id: 'h-g1-c-1',
        kind: 'choice',
        contextText: 'Na sala fizemos 6 + 4 = 10. Agora em casa: Davi já tem 7 lápis na caixa de 10.',
        highlightWord: '7 lápis',
        prompt: 'Quantos lápis faltam para completar 10 (7 + ? = 10)?',
        options: ['2 lápis', '3 lápis', '4 lápis'],
        correctIndex: 1,
        hint: 'Conte a partir do 7 nos dedos: 8, 9, 10 (3 dedos)!',
        explanation: 'Show! 7 + 3 = 10!',
      },
    ],
  },
  'g1-problemas-visuais': {
    homeTitle: 'Par de Casa (1º Ano) · História de Acrescentar',
    homeParentGoal: 'Na sala fizemos um problema de tirar; em casa completamos o par com um de juntar!',
    homeSteps: [
      {
        id: 'h-g1-pv-1',
        kind: 'choice',
        contextText: 'Havia 5 peixinhos no aquário e papai colocou MAIS 3 peixinhos novos.',
        highlightWord: 'MAIS 3',
        prompt: 'Quantos peixinhos ficaram no aquário ao todo (5 + 3)?',
        options: ['2 peixinhos', '8 peixinhos', '9 peixinhos'],
        correctIndex: 1,
        hint: '5 na cabeça + 3 dedinhos: 6, 7, 8!',
        explanation: 'Perfeito! 5 + 3 = 8 peixinhos!',
      },
    ],
  },
  'g2-palavra-chave': {
    homeTitle: 'Par de Casa (2º Ano) · Nova Pista Dupla na Frase',
    homeParentGoal: 'Confirme se a criança testou as DUAS condições da frase antes de escolher.',
    homeSteps: [
      {
        id: 'h-g2-pk-1',
        kind: 'choice',
        contextText: 'Em casa, leia as duas pistas: Qual objeto usamos NA CHUVA e seguramos COM A MÃO?',
        highlightWord: 'COM A MÃO',
        prompt: 'Qual opção atende às duas pistas?',
        options: ['🥾 Galocha (vai no pé!)', '☂️ Guarda-chuva', '🕶️ Óculos de sol'],
        correctIndex: 1,
        hint: 'Galocha é de chuva, mas vai no pé; o que seguramos com a mão na chuva?',
        explanation: 'Leitura atenta nota 10 em casa!',
      },
    ],
  },
  'g2-ortografia-rr': {
    homeTitle: 'Par de Casa (2º Ano) · R Brando vs. RR Forte em Novo Par',
    homeParentGoal: 'Peça para ela ler em voz alta "MORO" e "MORRO" sentindo a diferença na garganta.',
    homeSteps: [
      {
        id: 'h-g2-rr-1',
        kind: 'choice',
        contextText: 'Na sala vimos CARO vs. CARRO. Agora em casa complete:\n"Subimos até o topo daquele ______ bem alto para ver a vista."',
        highlightWord: 'bem alto',
        prompt: 'Qual palavra significa uma pequena montanha (som forte entre vogais)?',
        options: ['MORO (de morar)', 'MORRO (elevação/montanha)', 'RORMO'],
        correctIndex: 1,
        hint: 'Para som forte entre duas letras O, usamos RR!',
        explanation: 'Excelente! MORO tem 1 R (eu moro aqui) e MORRO tem RR!',
      },
    ],
  },
  'g2-dezenas-100': {
    homeTitle: 'Par de Casa (2º Ano) · Dezenas e Unidades sem Inverter',
    homeParentGoal: 'Reforce a atenção para não trocar 45 por 54.',
    homeSteps: [
      {
        id: 'h-g2-d-1',
        kind: 'choice',
        contextText: 'Em casa: Clara organizou 4 pacotes com 10 figurinhas cada um + 5 figurinhas avulsas.',
        highlightWord: '4 pacotes com 10 + 5',
        prompt: 'Quantas figurinhas Clara tem ao todo (40 + 5)?',
        options: ['54 figurinhas', '45 figurinhas', '9 figurinhas'],
        correctIndex: 1,
        hint: '4 dezenas = 40. Juntando 5 unidades temos 45!',
        explanation: 'Certíssimo! 40 + 5 = 45!',
      },
    ],
  },
  'g2-problemas-comparacao': {
    homeTitle: 'Par de Casa (2º Ano) · Quanto Falta na Mesada',
    homeParentGoal: 'Treine contar do menor até o maior (de 18 até 25).',
    homeSteps: [
      {
        id: 'h-g2-pc-1',
        kind: 'choice',
        contextText: 'Um livrinho custa R$ 25 e Mateus já economizou R$ 18 no cofrinho.',
        highlightWord: 'custa R$ 25',
        prompt: 'Quantos reais FALTAM para Mateus conseguir comprar o livrinho?',
        options: ['R$ 7', 'R$ 43', 'R$ 13'],
        correctIndex: 0,
        hint: 'Do 18 para chegar no 20 faltam 2; do 20 para o 25 faltam 5 → 2 + 5 = 7!',
        explanation: 'Truque mental de campeão: de 18 até 20 (+2) e de 20 até 25 (+5) = R$ 7!',
      },
    ],
  },
  'g3-ortografia-mpb': {
    homeTitle: 'Par de Casa (3º Ano) · M antes de P/B vs. N antes das Outras',
    homeParentGoal: 'Aqui em casa entramos no contraste: quando NÃO é P nem B, usamos N (ex.: CONTO, VENTO)!',
    homeSteps: [
      {
        id: 'h-g3-o-1',
        kind: 'choice',
        contextText: 'Na sala vimos M antes de P e B (CAMPO, TAMBOR). E antes da letra T ou D, qual letra devemos usar?',
        highlightWord: 'antes da letra T ou D',
        prompt: 'Qual trio de palavras está 100% CORRETO?',
        options: [
          'VENTO · MUNDO · LÂMPADA',
          'VEMTO · MUMDO · LÂNPADA',
          'VENTO · MUNDO · LÂNPADA',
        ],
        correctIndex: 0,
        hint: 'Antes de T e D usamos N (veNto, muNdo) e antes de P usamos M (lâMpada)!',
        explanation: 'Regra completa dominada! M antes de P/B e N antes das demais consoantes.',
      },
    ],
  },
  'g3-tabuada-visual': {
    homeTitle: 'Par de Casa (3º Ano) · Multiplicação Aplicada em Fileiras',
    homeParentGoal: 'Mostre como fileiras (como uma caixa de ovos ou cadeiras) viram multiplicação rápida.',
    homeSteps: [
      {
        id: 'h-g3-t-1',
        kind: 'choice',
        contextText: 'Na sala de música há 5 fileiras com 4 cadeiras em cada fileira.',
        highlightWord: '5 fileiras com 4 cadeiras',
        prompt: 'Quantas cadeiras há na sala ao todo (5 × 4)?',
        options: ['9 cadeiras', '20 cadeiras', '25 cadeiras'],
        correctIndex: 1,
        hint: 'Conte 4 vezes o 5 (5, 10, 15, 20)!',
        explanation: 'Excelente! 5 × 4 (ou 4 × 5) = 20 cadeiras!',
      },
    ],
  },
  'g3-causa-consequencia': {
    homeTitle: 'Par de Casa (3º Ano) · Descobrindo a Consequência',
    homeParentGoal: 'Na sala achamos a CAUSA; no par de casa pedimos a CONSEQUÊNCIA para fechar os dois lados!',
    homeSteps: [
      {
        id: 'h-g3-cc-1',
        kind: 'choice',
        contextText:
          '"Como treinou leitura 10 minutos todos os dias da semana, Beatriz leu seu texto com muita segurança na apresentação de sexta-feira."',
        highlightWord: 'CONSEQUÊNCIA',
        prompt: 'Na sala achamos a causa; agora qual foi a CONSEQUÊNCIA (o resultado final) do treino diário?',
        options: [
          'Ter lido com muita segurança na apresentação de sexta-feira',
          'A semana ter cinco dias úteis',
          'O texto ser sobre animais',
        ],
        correctIndex: 0,
        hint: 'Consequência é o resultado positivo que aconteceu por causa do treino!',
        explanation: 'Par completo! Você já sabe diferenciar Causa (motivo) e Consequência (resultado).',
      },
    ],
  },
  'g3-problema-2passos': {
    homeTitle: 'Par de Casa (3º Ano) · Novo Problema de Compra + Troco',
    homeParentGoal: 'Peça para ela falar em voz alta o resultado do Passo 1 antes de calcular o troco.',
    homeSteps: [
      {
        id: 'h-g3-p-1',
        kind: 'choice',
        contextText: 'Em casa: Júlia comprou 3 pães de mel de R$ 4 cada um e pagou com uma nota de R$ 20.',
        highlightWord: '3 pães de mel de R$ 4',
        prompt: 'Faça os 2 passos (1º total dos 3 pães de mel; 2º troco de R$ 20): quanto Júlia recebeu de TROCO?',
        options: ['R$ 12 (esse é o valor gasto, não o troco!)', 'R$ 8 de troco', 'R$ 16 de troco'],
        correctIndex: 1,
        hint: 'Passo 1: 3 × 4 = R$ 12 gastos. Passo 2: 20 - 12 = ?',
        explanation: 'Mestre do troco! 3 × 4 = R$ 12 e 20 - 12 = R$ 8 de troco.',
      },
    ],
  },
  'g4-fracoes-pizza': {
    homeTitle: 'Par de Casa (4º Ano) · Fração Equivalente à Metade',
    homeParentGoal: 'Mostre na prática (com uma fruta ou folha dobrada) quando o numerador é metade do denominador.',
    homeSteps: [
      {
        id: 'h-g4-f-1',
        kind: 'choice',
        contextText: 'Uma torta foi dividida em 6 fatias iguais e a família comeu 3 fatias no almoço.',
        highlightWord: '3 de 6',
        prompt: 'Comer 3 fatias de 6 (3/6) representa exatamente a mesma quantidade que:',
        options: ['A torta inteira', 'Exatamente a metade da torta (1/2)', 'Apenas um sexto (1/6)'],
        correctIndex: 1,
        hint: '3 é exatamente a metade de 6!',
        explanation: 'Visão matemática excelente! 3/6 equivale a 1/2 (metade).',
      },
    ],
  },
  'g4-divisao-grupos': {
    homeTitle: 'Par de Casa (4º Ano) · Quantas Caixas São Necessárias?',
    homeParentGoal: 'Problema real ótimo: quando sobra resto, precisamos de mais 1 caixa para não deixar nada de fora!',
    homeSteps: [
      {
        id: 'h-g4-dv-1',
        kind: 'choice',
        contextText: 'Temos 14 cupcakes e cada caixinha cabe no máximo 4 cupcakes. Nenhum cupcake pode ficar fora da caixa!',
        highlightWord: 'Nenhum cupcake pode ficar fora',
        prompt: '4 × 3 = 12 (e sobram 2 cupcakes). De quantas caixinhas precisamos no total para guardar TODOS os 14?',
        options: [
          '3 caixinhas (mas 2 ficariam de fora!)',
          '4 caixinhas (3 cheias com 4 + 1 caixinha para os 2 que sobraram)',
          '10 caixinhas',
        ],
        correctIndex: 1,
        hint: 'Com 3 caixas guardamos 12. Para guardar os 2 restantes precisamos abrir mais 1 caixa!',
        explanation: 'Raciocínio da vida real! Interpretar o resto da divisão diferencia quem realmente entende matemática.',
      },
    ],
  },
  'g4-ideia-principal': {
    homeTitle: 'Par de Casa (4º Ano) · Separando Fato e Opinião em Notícia',
    homeParentGoal: 'Pergunte no dia a dia: "Isso é um dado comprovado ou é o gosto de quem falou?"',
    homeSteps: [
      {
        id: 'h-g4-ip-1',
        kind: 'choice',
        contextText:
          'Duas frases sobre o futebol:\n(A) "Uma partida oficial tem dois tempos de 45 minutos."\n(B) "Futebol é muito mais emocionante que qualquer outro esporte."',
        highlightWord: 'FATO',
        prompt: 'Na sala identificamos a opinião; agora em casa aponte qual frase traz um FATO comprovável:',
        options: ['A frase (A)', 'A frase (B)', 'As duas são opiniões'],
        correctIndex: 0,
        hint: 'A duração oficial na regra do esporte pode ser conferida objetivamente!',
        explanation: 'Par completo! Na sala você achou a Opinião e em casa cravou o Fato.',
      },
    ],
  },
  'g4-problema-tabela': {
    homeTitle: 'Par de Casa (4º Ano) · Leitura Cruzada de Horários e Dados',
    homeParentGoal: 'Incentive a conferir linha × coluna com calma.',
    homeSteps: [
      {
        id: 'h-g4-pt-1',
        kind: 'choice',
        contextText:
          'Livros lidos no bimestre:\n• 4º Ano A: Ficção = 18 | Ciências = 12\n• 4º Ano B: Ficção = 14 | Ciências = 19',
        highlightWord: 'SOMENTE Ciências',
        prompt: 'Olhando SOMENTE a coluna de CIÊNCIAS, quantos livros as duas turmas leram juntas (12 + 19)?',
        options: ['30 livros (somou o 4º A inteiro por engano!)', '31 livros de Ciências (12 + 19)', '32 livros'],
        correctIndex: 1,
        hint: 'Pegue apenas o número de Ciências do 4º A (12) + Ciências do 4º B (19)!',
        explanation: 'Leitura seletiva de tabela impecável: 12 + 19 = 31!',
      },
    ],
  },
  'g5-porcentagem-visual': {
    homeTitle: 'Par de Casa (5º Ano) · Âncora Rápida dos 10% e 20%',
    homeParentGoal: 'Na sala treinamos 50% e 25%; em casa completamos o kit com 10% e 20%!',
    homeSteps: [
      {
        id: 'h-g5-pc-1',
        kind: 'choice',
        contextText:
          'Truque complementar de casa: para achar 10%, basta dividir por 10 (tirar um zero)! E 20% é o DOBRO de 10%.\nUm tênis custa R$ 150 e tem 20% de desconto.',
        highlightWord: '20% de desconto',
        prompt: 'Quanto vale o desconto de 20% sobre R$ 150?',
        options: ['R$ 15 (esse é 10%)', 'R$ 30 (10% é 15, então 20% é o dobro = 30)', 'R$ 50'],
        correctIndex: 1,
        hint: '10% de 150 = 15. O dobro de 15 é...',
        explanation: 'Sensacional! Agora você calcula 10%, 20%, 25% e 50% de cabeça!',
      },
    ],
  },
  'g5-fracao-decimal': {
    homeTitle: 'Par de Casa (5º Ano) · Decimais na Fita Métrica (1,4 m vs. 1,35 m)',
    homeParentGoal: 'Pegadinha clássica do 5º ano: igualar as casas decimais (1,40 vs 1,35) antes de comparar!',
    homeSteps: [
      {
        id: 'h-g5-fd-1',
        kind: 'choice',
        contextText: 'Lucas mede 1,4 m de altura e Bruno mede 1,35 m de altura.',
        highlightWord: '1,4 m e 1,35 m',
        prompt: 'Igualando as casas depois da vírgula (1,4 = 1,40), quem é mais alto?',
        options: [
          'Bruno, porque 35 é maior que 4',
          'Lucas, porque 1,40 m (1 m e 40 cm) é maior que 1,35 m (1 m e 35 cm)',
          'Os dois têm a mesma altura',
        ],
        correctIndex: 1,
        hint: 'Coloque um zero no final de 1,4 → vira 1,40! Agora compare 40 cm com 35 cm.',
        explanation: 'Truque de mestre! Igualar as casas decimais elimina 100% dos erros de comparação.',
      },
    ],
  },
  'g5-inferencia-causa': {
    homeTitle: 'Par de Casa (5º Ano) · Deduzindo Emoção e Intenção pelas Pistas',
    homeParentGoal: 'Pergunte: "Quais palavras do texto provam a sua conclusão?"',
    homeSteps: [
      {
        id: 'h-g5-in-1',
        kind: 'choice',
        contextText:
          '"Helena olhou para o relógio pela terceira vez em dois minutos, bateu a ponta do tênis no chão e esticou o pescoço procurando o ônibus no fim da avenida."',
        highlightWord: 'terceira vez em dois minutos',
        prompt: 'Pelos gestos descritos, como Helena estava se sentindo?',
        options: [
          'Com sono e sem nenhuma pressa',
          'Impaciente / apreensiva com a demora do ônibus',
          'Comemorando uma notícia engraçada',
        ],
        correctIndex: 1,
        hint: 'Olhar o relógio repetidamente + bater o pé + procurar na avenida mostram pressa/ansiedade pela chegada.',
        explanation: 'Leitura literária refinada! O bom autor mostra a emoção pelos gestos, e você captou todas as pistas.',
      },
    ],
  },
  'g5-plano-prova': {
    homeTitle: 'Par de Casa (5º Ano) · Checklist da Véspera Sem Estresse',
    homeParentGoal: 'Montem juntos este hábito na noite anterior às avaliações da escola.',
    homeSteps: [
      {
        id: 'h-g5-pp-1',
        kind: 'choice',
        contextText: 'Amanhã às 7h30 tem avaliação bimestral. Já são 21h.',
        highlightWord: '21h',
        prompt: 'Qual atitude na noite anterior protege melhor sua memória e atenção para a prova de amanhã?',
        options: [
          'Virar a madrugada estudando até 2h da manhã e acordar exausto',
          'Fazer uma revisão leve de 15 min nos pontos-chave, deixar estojo/uniforme prontos e dormir bem',
          'Ficar jogando no celular na cama até meia-noite pensando na prova',
        ],
        correctIndex: 1,
        hint: 'Lembre o que vimos sobre sono e memória: sem dormir, a memória operacional cai pela metade!',
        explanation: 'Fechamento de ouro do 5º Ano! Estratégia em sala + rotina inteligente em casa = autonomia total.',
      },
    ],
  },

  // =========================================================================
  // 5) MISSÕES INICIAIS DE BOAS-VINDAS (4 FORMATOS — SEED_MISSIONS)
  // =========================================================================
  'missao-mat-micropassos': {
    homeTitle: 'Par de Casa · Subindo e Descendo Dezenas',
    homeParentGoal: 'Peça para a criança separar em voz alta as dezenas das unidades antes de responder.',
    homeSteps: [
      {
        id: 'h-seed-mp-1',
        kind: 'choice',
        contextText: 'Na aula somamos separando dezenas e unidades. Vamos testar com novos números: 32 + 6.',
        prompt: 'Somando primeiro as unidades (2 + 6) e juntando com o 30, quanto dá 32 + 6?',
        options: ['36', '38', '39'],
        correctIndex: 1,
        hint: '2 + 6 = 8. Juntando com 30 fica...',
        explanation: 'Passo a passo perfeito! 2 + 6 = 8 e 30 + 8 = 38.',
      },
      {
        id: 'h-seed-mp-2',
        kind: 'choice',
        contextText: 'Agora tirando unidades sem mexer na dezena: 47 - 4.',
        prompt: 'Quanto é 47 - 4?',
        options: ['42', '43', '44'],
        correctIndex: 1,
        hint: '7 menos 4 = 3; o 40 continua igual!',
        explanation: 'Muito bem! 47 - 4 = 43.',
      },
    ],
  },
  'missao-cie-visual': {
    homeTitle: 'Par de Casa · Mapa Visual dos Seres Vivos',
    homeParentGoal: 'Estimule a criança a observar os ícones do esquema antes de ler as opções.',
    homeSteps: [
      {
        id: 'h-seed-vis-1',
        kind: 'choice',
        prompt: 'Olhe o grupo abaixo. Qual desses animais vive na ÁGUA e respira por brânquias?',
        visualSchema: {
          title: 'Quem vive na água?',
          items: [
            { emoji: '🐟', label: 'Peixe', highlight: true },
            { emoji: '🐈', label: 'Gato' },
            { emoji: '🦅', label: 'Águia' },
          ],
        },
        options: ['Gato', 'Peixe', 'Águia'],
        correctIndex: 1,
        hint: 'Observe o animal com nadadeiras em destaque no quadro.',
        explanation: 'Olhar de detetive! O peixe vive na água.',
      },
    ],
  },
  'missao-por-narrativa': {
    homeTitle: 'Par de Casa · O Bilhete Escondido no Estojo',
    homeParentGoal: 'Leiam a mini-cena juntos e pergunte qual palavra do texto entregou a pista.',
    homeSteps: [
      {
        id: 'h-seed-nar-1',
        kind: 'choice',
        contextText:
          'Ao abrir o estojo em casa, Nina achou um bilhete dobrado: "Obrigada por emprestar seus lápis de cor na aula de Arte! — Assinado: Bia".',
        prompt: 'Por que Bia escreveu o bilhete para Nina?',
        options: [
          'Para agradecer pelos lápis de cor emprestados na aula de Arte',
          'Para convidar Nina para ir à praia',
          'Para pedir uma borracha nova',
        ],
        correctIndex: 0,
        hint: 'Releia o que Bia agradeceu logo no começo do bilhete.',
        explanation: 'Ótima leitura de pista! O bilhete agradecia pelos lápis de cor.',
      },
    ],
  },
  'missao-aud-escuta': {
    homeTitle: 'Par de Casa · Novo Boletim da Rádio da Floresta',
    homeParentGoal: 'Clique em "Ouvir em voz alta" e deixe a criança escutar sem olhar a tela na primeira vez!',
    homeSteps: [
      {
        id: 'h-seed-aud-1',
        kind: 'choice',
        contextText:
          'Boletim da noite na floresta: o Senhor Coruja pediu para todos levarem uma lanterna azul para a trilha das estrelas às sete horas.',
        prompt: 'Qual objeto o Senhor Coruja pediu para levarem?',
        options: ['Um guarda-chuva vermelho', 'Uma lanterna azul', 'Uma corda comprida'],
        correctIndex: 1,
        hint: 'Aperte "Ouvir" novamente prestando atenção no objeto e na cor!',
        explanation: 'Escuta afiada! Ele pediu uma lanterna azul.',
      },
    ],
  },
};

export function normalizeBaseMissionId(id: string): string {
  return String(id || '').replace(/-(6-7|8-9|10-12)$/, '');
}

/**
 * Garante que toda missão possua seu Par Complementar de Casa (`homeSteps`, `homeTitle`, `homeParentGoal`).
 * Se já possuir `homeSteps` customizado pela professora, preserva-o; caso contrário injeta o par oficial
 * ou gera um par complementar estruturado sem repetir o mesmo ID de etapa.
 */
export function enrichMissionWithHomePair(mission: Mission): Mission {
  if (Array.isArray(mission.homeSteps) && mission.homeSteps.length > 0) {
    return mission;
  }
  const baseId = normalizeBaseMissionId(mission.id);
  const mapped = HOME_COMPANION_BY_MISSION_ID[baseId];
  if (mapped) {
    return {
      ...mission,
      homeTitle: mission.homeTitle || mapped.homeTitle,
      homeParentGoal: mission.homeParentGoal || mapped.homeParentGoal,
      homeSteps: mapped.homeSteps,
    };
  }

  // Fallback seguro para aulas inéditas criadas manualmente pela professora quando ela não preencheu o par de casa
  const fallbackHomeSteps: MissionStep[] = (mission.steps || []).map((s, idx) => ({
    ...s,
    id: `home-${s.id || idx}`,
    contextText: s.contextText
      ? `Prática complementar em casa (com supervisão): ${s.contextText}`
      : 'Prática complementar em casa para consolidar o que vimos na aula com a professora.',
  }));

  return {
    ...mission,
    homeTitle: mission.homeTitle || `Par de Casa · ${mission.title}`,
    homeParentGoal:
      mission.homeParentGoal ||
      'Acompanhe a leitura do comando sem dar a resposta pronta e elogie a estratégia usada.',
    homeSteps: fallbackHomeSteps,
  };
}

export function enrichMissionsWithHomePairs(missions: Mission[]): Mission[] {
  return (Array.isArray(missions) ? missions : []).map(enrichMissionWithHomePair);
}
