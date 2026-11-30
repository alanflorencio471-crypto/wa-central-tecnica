// =============================================================================
// INTERPRETADOR DE PEDIDOS W.A. (Regras + IA Gemini)
// Transforma o formulário do site OU qualquer texto livre (WhatsApp) em uma
// lista estruturada de aparelhos, com nível de confiança por campo.
// A decisão final é sempre do humano no painel de orçamentos.
// =============================================================================

export type Servico = 'instalacao' | 'higienizacao' | 'manutencao' | 'visita' | 'pmoc';
export type Confianca = 'alta' | 'media' | 'baixa';

export interface AparelhoInterpretado {
  servico: Servico;
  marca: string | null;
  btus: number | null;
  tipo: 'hiwall' | 'pisoteto' | 'cassete' | 'janela' | null;
  qtd: number;
  ambiente: string | null;
  observacao: string | null;
  confianca: { servico: Confianca; marca: Confianca; btus: Confianca; qtd: Confianca };
}

export interface ResultadoInterpretacao {
  cliente: { nome: string | null; telefone: string | null; cidade: string | null };
  aparelhos: AparelhoInterpretado[];
  pendencias: string[];
  pergunta_sugerida: string | null;
  fonte: 'formulario' | 'regras' | 'ia+regras';
  modelo_ia?: string;
}

export interface AparelhoFormulario {
  marca?: string;
  btus?: string | number;
  qtd?: string | number;
  ambiente?: string;
}

// ---------------------------------------------------------------------------
// Dicionário de marcas (inclui erros comuns de digitação e linhas de produto)
// ---------------------------------------------------------------------------
const MARCAS: { nome: string; padroes: RegExp }[] = [
  { nome: 'LG', padroes: /\b(lg|l\.g\.?|dual\s*inverter|artcool)\b/i },
  { nome: 'Samsung', padroes: /\b(samsung|sansung|samsumg|samsun|sansumg|wind\s*free|windfree)\b/i },
  { nome: 'Midea', padroes: /\b(midea|m[íi]dea|springer|xtreme\s*save)\b/i },
  { nome: 'Carrier', padroes: /\b(carrier|carier)\b/i },
  { nome: 'Daikin', padroes: /\b(daikin|daykin|daikim)\b/i },
  { nome: 'Electrolux', padroes: /\b(electrolux|eletrolux|electrolu[xs])\b/i },
  { nome: 'Elgin', padroes: /\b(elgin|elgim)\b/i },
  { nome: 'Fujitsu', padroes: /\b(fujitsu|fujitisu|fujitzu|fujtsu)\b/i },
  { nome: 'Gree', padroes: /\b(gree|gre)\b/i },
  { nome: 'Hitachi', padroes: /\b(hitachi|hitashi)\b/i },
  { nome: 'Philco', padroes: /\b(philco|filco|philko)\b/i },
  { nome: 'TCL', padroes: /\b(tcl)\b/i },
  { nome: 'VIX', padroes: /\b(vix)\b/i },
  { nome: 'Consul', padroes: /\b(consul|c[ôo]nsul)\b/i },
  { nome: 'Agratto', padroes: /\b(agratto|agrato)\b/i },
  { nome: 'Komeco', padroes: /\b(komeco|comeco)\b/i },
  { nome: 'Hisense', padroes: /\b(hisense|hi\s*sense)\b/i },
  { nome: 'Britânia', padroes: /\b(brit[âa]nia)\b/i },
  { nome: 'Trane', padroes: /\b(trane)\b/i },
  { nome: 'York', padroes: /\b(york)\b/i },
];

const CIDADES = ['Indaiatuba', 'Salto', 'Itu', 'Elias Fausto', 'Monte Mor', 'Campinas', 'São José'];

export function normalizarMarca(texto: string | null | undefined): string | null {
  if (!texto) return null;
  const t = String(texto).trim();
  if (!t || /n[ãa]o\s*(sei|informad)/i.test(t)) return null;
  for (const m of MARCAS) if (m.padroes.test(t)) return m.nome;
  return null;
}

function normalizarBtus(n: number | null): number | null {
  if (!n || n < 5000 || n > 80000) return null;
  return n;
}

export function extrairBtus(texto: string): number | null {
  const t = texto.toLowerCase().replace(/btu'?s?/g, ' btu');
  // 9.000 / 9000 / 12 000
  let m = t.match(/\b(\d{1,2})[\.\s]?000\b/);
  if (m) return normalizarBtus(parseInt(m[1], 10) * 1000);
  // 9k / 9 mil / 12mil
  m = t.match(/\b(\d{1,2})\s*(k|mil)\b/);
  if (m) return normalizarBtus(parseInt(m[1], 10) * 1000);
  // "de 9 btu" / "12 btu"
  m = t.match(/\b(7|9|12|18|22|24|30|36|48|58|60)\s*btu/);
  if (m) return normalizarBtus(parseInt(m[1], 10) * 1000);
  return null;
}

function extrairTipo(texto: string): AparelhoInterpretado['tipo'] {
  if (/piso[\s-]?teto/i.test(texto)) return 'pisoteto';
  if (/cassete|k7\b/i.test(texto)) return 'cassete';
  if (/janela|janeleiro/i.test(texto)) return 'janela';
  if (/split|hi[\s-]?wall/i.test(texto)) return 'hiwall';
  return null;
}

export function extrairServico(texto: string): Servico | null {
  const t = texto.toLowerCase();
  if (/pmoc|contrato|mensal|anvisa/.test(t)) return 'pmoc';
  if (/higieniza|limpeza|lavar|lavagem|limpar/.test(t)) return 'higienizacao';
  if (/instala|desinstala|infraestrutura|tubula/.test(t)) return 'instalacao';
  if (/g[áa]s|recarga|conserto|manuten[çc][ãa]o|n[ãa]o\s*gela|pingando|vazando|dreno|parou|defeito|barulho/.test(t)) return 'manutencao';
  if (/visita|avalia/.test(t)) return 'visita';
  return null;
}

function extrairCidade(texto: string): string | null {
  const linha = texto.match(/(?:cidade|munic[íi]pio)\s*:\s*([^\n\r]+)/i);
  const alvo = linha ? linha[1] : texto;
  for (const c of CIDADES) {
    const re = new RegExp(`\\b${c.replace(/[ãa]/g, '[ãa]').replace(/[ée]/g, '[ée]')}\\b`, 'i');
    if (re.test(alvo)) return c;
  }
  return linha ? linha[1].trim() : null;
}

function extrairTelefone(texto: string): string | null {
  const m = texto.match(/(?:\+?55\s?)?\(?([1-9]{2})\)?\s*(9?\s?\d{4})[-\s]?(\d{4})/);
  return m ? m[0].replace(/\D/g, '') : null;
}

function extrairNome(texto: string): string | null {
  const m = texto.match(/(?:nome\/empresa|nome|cliente|empresa)\s*:\s*([^\n\r]+)/i);
  return m ? m[1].replace(/\*/g, '').trim() : null;
}

// ---------------------------------------------------------------------------
// CAMADA 1: REGRAS (rápida, gratuita, previsível)
// ---------------------------------------------------------------------------
export function interpretarPorRegras(textoBruto: string, servicoPadrao?: string): ResultadoInterpretacao {
  const texto = String(textoBruto || '').replace(/\*/g, '');
  const servicoGlobal: Servico = extrairServico(servicoPadrao || '') || extrairServico(texto) || 'instalacao';

  // Remove linhas de cabeçalho do formulário para não confundir a busca de aparelhos
  const corpo = texto
    .split(/\r?\n/)
    .filter((l) => !/(nome\/empresa|local|prefer[êe]ncia|cidade|solicita[çc][ãa]o enviada|ol[áa],? equipe)\s*[:!]?/i.test(l) || /detalhes|aparelho\s*\d/i.test(l))
    .join('\n');

  // Quebra em trechos: linhas, ";", "+", ":", " e " entre aparelhos, vírgulas
  const trechos = corpo
    .split(/\r?\n|;|\+|:|,|\s+e\s+(?=\d|um\b|uma\b|outro\b|mais\b)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const aparelhos: AparelhoInterpretado[] = [];
  for (const trecho of trechos) {
    const marca = normalizarMarca(trecho);
    const btus = extrairBtus(trecho);
    const tipo = extrairTipo(trecho);
    if (!marca && !btus && !tipo) continue;

    let qtd = 1;
    // Prioriza número colado antes da marca/ar (ex: "2 vix", "1 lg", "2x")
    const mqAntesMarca = trecho.match(/\b(\d{1,2})\s*(?:x\s*)?(?:[a-z]{2,15}\s+)?(?:\d{1,2}k|\d{4,5}|vix|lg|samsung|midea|gree|daikin|fujitsu|carrier|elgin|philco|tcl|electrolux|split|ar\b)/i);
    const mq =
      trecho.match(/\b(\d{1,2})\s*x\b/i) ||
      mqAntesMarca ||
      trecho.match(/\b(\d{1,2})\s*(?:aparelhos?|ar(?:es)?\b|splits?|m[áa]quinas?|unidades?|pe[çc]as?)/i) ||
      trecho.match(/quantidade\s*:\s*(\d{1,2})/i) ||
      trecho.match(/^(\d{1,2})\s+(?=[a-zà-ú])/i);
    if (mq && parseInt(mq[1], 10) < 50 && parseInt(mq[1], 10) * 1000 !== btus) qtd = parseInt(mq[1], 10);

    const ambiente = (trecho.match(/\b(sala|quarto|su[íi]te|cozinha|escrit[óo]rio|recep[çc][ãa]o|loja|consult[óo]rio)\b/i) || [])[1] || null;

    aparelhos.push({
      servico: extrairServico(trecho) || servicoGlobal,
      marca,
      btus,
      tipo,
      qtd,
      ambiente,
      observacao: null,
      confianca: {
        servico: extrairServico(trecho) ? 'alta' : 'media',
        marca: marca ? 'alta' : 'baixa',
        btus: btus ? 'alta' : 'baixa',
        qtd: mq ? 'alta' : 'media',
      },
    });
  }

  // Um único aparelho descrito + "Quantidade: N" no formulário => usa N
  const qtdGlobal = texto.match(/quantidade\s*:\s*(\d{1,3})/i);
  if (aparelhos.length === 1 && qtdGlobal && aparelhos[0].confianca.qtd !== 'alta') {
    aparelhos[0].qtd = parseInt(qtdGlobal[1], 10);
    aparelhos[0].confianca.qtd = 'alta';
  }

  // Nenhum aparelho detalhado: cria um genérico com a quantidade global
  if (aparelhos.length === 0) {
    const mq = texto.match(/quantidade\s*:\s*(\d{1,3})/i) || texto.match(/\b(\d{1,2})\s*(?:aparelhos?|ar(?:es)?\b|splits?|m[áa]quinas?)/i);
    aparelhos.push({
      servico: servicoGlobal,
      marca: null,
      btus: null,
      tipo: null,
      qtd: mq ? parseInt(mq[1], 10) : 1,
      ambiente: null,
      observacao: null,
      confianca: { servico: 'media', marca: 'baixa', btus: 'baixa', qtd: mq ? 'alta' : 'baixa' },
    });
  }

  return finalizar({
    cliente: { nome: extrairNome(texto), telefone: extrairTelefone(texto), cidade: extrairCidade(texto) },
    aparelhos,
    pendencias: [],
    pergunta_sugerida: null,
    fonte: 'regras',
  });
}

// ---------------------------------------------------------------------------
// Aparelhos vindos já estruturados do formulário do site
// ---------------------------------------------------------------------------
export function aparelhosDoFormulario(lista: AparelhoFormulario[], servico: string): AparelhoInterpretado[] {
  const serv = extrairServico(servico) || 'instalacao';
  return (lista || [])
    .map((a) => {
      const marca = normalizarMarca(a.marca) || (a.marca && !/n[ãa]o\s*sei/i.test(a.marca) ? String(a.marca).trim() : null);
      const btusTxt = String(a.btus ?? '');
      const btus = /piso|cassete/i.test(btusTxt) ? null : normalizarBtus(parseInt(btusTxt.replace(/\D/g, ''), 10) || null);
      const qtd = Math.max(1, Math.min(100, parseInt(String(a.qtd ?? '1'), 10) || 1));
      return {
        servico: serv,
        marca,
        btus,
        tipo: /piso/i.test(btusTxt) ? 'pisoteto' : /cassete/i.test(btusTxt) ? 'cassete' : 'hiwall',
        qtd,
        ambiente: a.ambiente || null,
        observacao: null,
        confianca: {
          servico: 'alta',
          marca: marca ? 'alta' : 'baixa',
          btus: btus || /piso|cassete/i.test(btusTxt) ? 'alta' : 'baixa',
          qtd: 'alta',
        },
      } as AparelhoInterpretado;
    });
}

// ---------------------------------------------------------------------------
// CAMADA 2: IA GEMINI (entende frases soltas, gírias e contexto)
// ---------------------------------------------------------------------------
const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];

async function chamarGemini(texto: string): Promise<{ dados: any; modelo: string } | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const instrucao = `Você é o assistente comercial da W.A. Climatização (ar-condicionado, região de Indaiatuba/SP).
Extraia do pedido do cliente os dados para orçamento. Responda APENAS JSON válido neste formato:
{"cliente":{"nome":string|null,"telefone":string|null,"cidade":string|null},
 "aparelhos":[{"servico":"instalacao"|"higienizacao"|"manutencao"|"visita"|"pmoc","marca":string|null,"btus":number|null,"tipo":"hiwall"|"pisoteto"|"cassete"|"janela"|null,"qtd":number,"ambiente":string|null,"observacao":string|null,"certeza":"alta"|"media"|"baixa"}],
 "pendencias":[string],
 "pergunta_sugerida":string|null}
Regras:
- Cada modelo/potência/marca diferente é um item separado em "aparelhos". Aparelhos iguais somam "qtd".
- "9 mil", "9k", "9.000" = 9000 BTUs. Corrija marcas digitadas errado (ex: "sansung" = Samsung, "springer" = Midea).
- NUNCA invente dados. Se a marca ou potência não foi dita, use null e liste em "pendencias" (ex: "Potência do aparelho do quarto").
- "pergunta_sugerida": uma mensagem curta e cordial de WhatsApp pedindo SOMENTE o que falta, ou null se nada falta.
- Cidades atendidas: Indaiatuba, Salto, Itu, Elias Fausto, Monte Mor, Campinas.`;

  for (const modelo of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: instrucao }] },
            contents: [{ role: 'user', parts: [{ text: texto.slice(0, 3000) }] }],
            generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );
      const data = await res.json();
      if (res.ok) {
        const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (txt) return { dados: JSON.parse(txt.replace(/^```json|```$/g, '').trim()), modelo };
      }
      if (![404, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch {
      // tenta o próximo modelo
    }
  }
  return null;
}

function nivel(v: any): Confianca {
  return v === 'alta' || v === 'media' || v === 'baixa' ? v : 'media';
}

// ---------------------------------------------------------------------------
// Combina IA + regras: as regras confirmam (ou corrigem) o que a IA disse
// ---------------------------------------------------------------------------
export async function interpretarComIA(
  texto: string,
  opcoes: { servicoPadrao?: string; aparelhosFormulario?: AparelhoFormulario[] } = {}
): Promise<ResultadoInterpretacao> {
  const regras = interpretarPorRegras(texto, opcoes.servicoPadrao);
  const doForm = aparelhosDoFormulario(opcoes.aparelhosFormulario || [], opcoes.servicoPadrao || '');
  const formCompleto = doForm.length > 0 && doForm.every((a) => a.marca && (a.btus || a.tipo === 'pisoteto' || a.tipo === 'cassete'));

  // Formulário já 100% preenchido: não precisa gastar IA
  if (formCompleto) {
    return finalizar({ ...regras, aparelhos: doForm, fonte: 'formulario' });
  }

  const ia = await chamarGemini(
    doForm.length > 0
      ? `${texto}\n\nAparelhos marcados no formulário: ${JSON.stringify(opcoes.aparelhosFormulario)}`
      : texto
  );

  if (!ia || !Array.isArray(ia.dados?.aparelhos) || ia.dados.aparelhos.length === 0) {
    return finalizar(doForm.length > 0 ? { ...regras, aparelhos: doForm } : regras);
  }

  const marcasRegras = new Set(regras.aparelhos.map((a) => a.marca).filter(Boolean));
  const btusRegras = new Set(regras.aparelhos.map((a) => a.btus).filter(Boolean));

  const aparelhos: AparelhoInterpretado[] = ia.dados.aparelhos.map((a: any) => {
    const marca = normalizarMarca(a.marca) || (a.marca ? String(a.marca).trim() : null);
    const btus = normalizarBtus(Number(a.btus) || null);
    const servico = (extrairServico(String(a.servico || '')) || (['instalacao', 'higienizacao', 'manutencao', 'visita', 'pmoc'].includes(a.servico) ? a.servico : null) || regras.aparelhos[0].servico) as Servico;
    const certeza = nivel(a.certeza);
    return {
      servico,
      marca,
      btus,
      tipo: ['hiwall', 'pisoteto', 'cassete', 'janela'].includes(a.tipo) ? a.tipo : null,
      qtd: Math.max(1, Math.min(100, parseInt(a.qtd, 10) || 1)),
      ambiente: a.ambiente || null,
      observacao: a.observacao || null,
      confianca: {
        servico: certeza,
        marca: !marca ? 'baixa' : marcasRegras.has(marca) ? 'alta' : 'media',
        btus: !btus ? (a.tipo === 'pisoteto' || a.tipo === 'cassete' ? 'media' : 'baixa') : btusRegras.has(btus) ? 'alta' : 'media',
        qtd: certeza,
      },
    };
  });

  return finalizar({
    cliente: {
      nome: regras.cliente.nome || ia.dados?.cliente?.nome || null,
      telefone: regras.cliente.telefone || (ia.dados?.cliente?.telefone ? String(ia.dados.cliente.telefone).replace(/\D/g, '') : null),
      cidade: regras.cliente.cidade || ia.dados?.cliente?.cidade || null,
    },
    aparelhos,
    pendencias: Array.isArray(ia.dados?.pendencias) ? ia.dados.pendencias.map(String).slice(0, 6) : [],
    pergunta_sugerida: ia.dados?.pergunta_sugerida ? String(ia.dados.pergunta_sugerida) : null,
    fonte: 'ia+regras',
    modelo_ia: ia.modelo,
  });
}

// ---------------------------------------------------------------------------
// Garante pendências e pergunta sugerida mesmo sem IA
// ---------------------------------------------------------------------------
function finalizar(r: ResultadoInterpretacao): ResultadoInterpretacao {
  const pend = new Set(r.pendencias);
  const multi = r.aparelhos.length > 1;
  r.aparelhos.forEach((a, i) => {
    const rot = multi ? ` do aparelho ${i + 1}${a.ambiente ? ' (' + a.ambiente + ')' : ''}` : ' do aparelho';
    if (!a.marca) pend.add(`Marca${rot}`);
    if (!a.btus && a.tipo !== 'pisoteto' && a.tipo !== 'cassete' && a.servico !== 'visita' && a.servico !== 'pmoc') pend.add(`Potência (BTUs)${rot}`);
  });
  if (!r.cliente.cidade) pend.add('Cidade / bairro do atendimento');

  // Remove pendências que a IA criou mas as regras já resolveram
  const pendencias = Array.from(pend).filter((p) => {
    if (/marca/i.test(p) && r.aparelhos.every((a) => a.marca)) return false;
    if (/pot[êe]ncia|btu/i.test(p) && r.aparelhos.every((a) => a.btus || a.tipo === 'pisoteto' || a.tipo === 'cassete')) return false;
    return true;
  });

  let pergunta = r.pergunta_sugerida;
  if (pendencias.length === 0) pergunta = null;
  else if (!pergunta) {
    const nome = r.cliente.nome ? r.cliente.nome.split(' ')[0] : '';
    pergunta = `Olá${nome ? ', ' + nome : ''}! Aqui é da W.A. Climatização 😊 Para fechar seu orçamento certinho, pode me confirmar: ${pendencias.map((p) => p.toLowerCase()).join('; ')}? Se preferir, mande uma foto da etiqueta do aparelho.`;
  }

  return { ...r, pendencias, pergunta_sugerida: pergunta };
}
