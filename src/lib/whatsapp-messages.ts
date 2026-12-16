// Mensagens curtas de WhatsApp, sem emojis compostos (evita ícones quebrados
// no WhatsApp Web/Desktop) e com no máximo uma tela de leitura no celular.
import {
  PUBLIC_BASE_URL,
  firstName,
  formatDateLong,
  fromScheduledIso,
  periodInfo,
} from './agenda';

function brl(v: number): string {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function cleanBase(baseUrl?: string): string {
  return (baseUrl || PUBLIC_BASE_URL).replace(/\/$/, '');
}

export function proposalUrl(quoteToken?: string | null, baseUrl?: string) {
  return `${cleanBase(baseUrl)}/proposta?token=${quoteToken || ''}`;
}

export function schedulingUrl(quoteToken?: string | null, baseUrl?: string) {
  return `${cleanBase(baseUrl)}/agendar?token=${quoteToken || ''}`;
}

export function trackingUrl(workOrderToken?: string | null, baseUrl?: string) {
  return `${cleanBase(baseUrl)}/acompanhar?token=${workOrderToken || ''}`;
}

export function clientWorkOrderUrl(
  workOrderToken?: string | null,
  orderNumber?: string | null,
  baseUrl?: string
) {
  const osSuffix = orderNumber ? `&os=${encodeURIComponent(orderNumber)}` : '';
  return `${cleanBase(baseUrl)}/ordem-servico?token=${workOrderToken || ''}${osSuffix}`;
}

export function reportUrl(workOrderToken?: string | null, baseUrl?: string) {
  return `${cleanBase(baseUrl)}/laudo?token=${workOrderToken || ''}`;
}

export function fieldAccessUrl(workOrderToken?: string | null, baseUrl?: string) {
  return `${cleanBase(baseUrl)}/campo?token=${workOrderToken || ''}`;
}

export function waLinkToTech(phone: string | null | undefined, message: string): string {
  const digits = extractBrazilianWhatsApp(phone);
  if (digits) {
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }
  return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
}

/** Envio de link de campo (sem login) da OS para o WhatsApp do técnico. */
export function msgTechFieldDispatch(p: {
  orderNumber: string;
  customerName: string;
  customerCity?: string | null;
  customerAddress?: string | null;
  scheduledFor?: string | null;
  equipmentBrand?: string | null;
  equipmentModel?: string | null;
  technicianName?: string | null;
  workOrderToken?: string | null;
  baseUrl?: string;
}) {
  const slot = fromScheduledIso(p.scheduledFor);
  const period = slot ? periodInfo(slot.period) : null;
  const greeting = p.technicianName ? `Fala, ${firstName(p.technicianName)}!` : 'Fala!';
  const local = [p.customerAddress, p.customerCity].filter(Boolean).join(' - ') || 'A confirmar';
  const equip = [p.equipmentBrand, p.equipmentModel].filter(Boolean).join(' / ');
  const accessLink = p.workOrderToken
    ? fieldAccessUrl(p.workOrderToken, p.baseUrl)
    : `${(p.baseUrl || PUBLIC_BASE_URL).replace(/\/$/, '')}/ordens-servico?os=${encodeURIComponent(p.orderNumber)}`;

  return [
    `${greeting} Segue a OS *${p.orderNumber}* para atendimento:`,
    '',
    `*Cliente:* ${p.customerName}`,
    `*Local:* ${local}`,
    slot ? `*Agenda:* ${formatDateLong(slot.date)} (${period?.label || ''})` : '',
    equip ? `*Equipamento:* ${equip}` : '',
    '',
    'Abra direto sem login (A Caminho, Em Execução, fotos e assinatura):',
    accessLink,
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

export function extractBrazilianWhatsApp(raw?: string | null): string {
  if (!raw) return '';
  // Prioriza celular brasileiro (DDD 2 dígitos + 9 + 8 dígitos) mesmo quando há vários telefones no texto
  const mobileMatch = raw.match(/(?:\+?55\s*)?\(?(\d{2})\)?\s*(9\d{4})[-.\s]?(\d{4})/);
  if (mobileMatch) {
    return `55${mobileMatch[1]}${mobileMatch[2]}${mobileMatch[3]}`;
  }
  const parts = raw.split(/[\/|,;]+/);
  for (const part of parts) {
    const digits = part.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 13) {
      return digits.startsWith('55') ? digits : `55${digits}`;
    }
  }
  return '';
}

export function contractDocumentUrl(
  contractToken?: string | null,
  baseUrl?: string,
  format?: 'resumo' | 'completo'
) {
  const base = (baseUrl || PUBLIC_BASE_URL).replace(/\/$/, '');
  const fmt = format ? `&format=${format}` : '';
  return `${base}/contratos/documento?token=${contractToken || ''}${fmt}`;
}

/** Envio de Contrato Corporativo via WhatsApp (com link direto do documento). */
export function msgContract(p: {
  contactName?: string;
  partnerName: string;
  contractNumber: string;
  title: string;
  endClientName?: string;
  monthlyAmount: number;
  contractToken: string;
  companyName?: string;
  baseUrl?: string;
  format?: 'resumo' | 'completo';
}) {
  const brand = p.companyName || 'nossa equipe';
  const greeting = p.contactName ? firstName(p.contactName) : firstName(p.partnerName);
  const amountLine =
    p.monthlyAmount > 0 ? `*Valor:* ${brl(p.monthlyAmount)} / ciclo` : '';
  const clientLine =
    p.endClientName && p.endClientName !== p.partnerName
      ? `*Local / Cliente Final:* ${p.endClientName}`
      : '';
  const isSummary = (p.format || 'resumo') === 'resumo';
  const docIntro = isSummary
    ? `Segue a proposta contratual resumida *${p.contractNumber}* para sua conferência:`
    : `Segue o contrato completo *${p.contractNumber}* para sua conferência:`;

  return [
    `Olá, ${greeting}! Aqui é da ${brand}.`,
    '',
    docIntro,
    `*${p.title}*`,
    clientLine,
    amountLine,
    '',
    'Você pode visualizar e salvar em PDF pelo link abaixo:',
    contractDocumentUrl(p.contractToken, p.baseUrl, p.format || 'resumo'),
    'Senha de acesso: informe os *3 primeiros números do CNPJ* da contratante.',
    '',
    'Fico à disposição para qualquer ajuste antes da assinatura!',
  ]
    .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
    .join('\n');
}

/** 1) ERP -> cliente: envio do orçamento refinado. */
export function msgProposal(p: {
  customerName: string;
  quoteNumber: string;
  serviceSummary: string;
  total: number;
  totalPix: number;
  quoteToken?: string | null;
  companyName?: string;
  baseUrl?: string;
}) {
  const brand = p.companyName || 'nossa equipe';
  const pix = p.totalPix > 0 && p.totalPix < p.total ? ` ou *${brl(p.totalPix)} no PIX*` : '';
  return [
    `Olá, ${firstName(p.customerName)}! Aqui é da ${brand}.`,
    '',
    `Seu orçamento *${p.quoteNumber}* está pronto:`,
    p.serviceSummary,
    `*${brl(p.total)}*${pix}`,
    'Sinal de 20% na confirmação e 80% na entrega.',
    '',
    'Responda com o número:',
    '*1* - Aprovar e agendar',
    '*2* - Dúvida, negociação ou visita técnica',
    '*3* - Solicitar documentação NR / integração',
    '*4* - Fazer depois / Cancelar',
    '',
    `Detalhes: ${proposalUrl(p.quoteToken, p.baseUrl)}`,
  ].join('\n');
}

/** 2) ERP -> cliente: após responder "1", envia a agenda. */
export function msgSchedulingLink(p: {
  customerName: string;
  quoteNumber: string;
  quoteToken?: string | null;
  baseUrl?: string;
}) {
  return [
    `Obrigado, ${firstName(p.customerName)}! Orçamento ${p.quoteNumber} aprovado.`,
    '',
    'Escolha o dia e o horário do atendimento:',
    schedulingUrl(p.quoteToken, p.baseUrl),
    '',
    'Se preferir, responda aqui o dia e o período (manhã, tarde ou noite) que agendamos para você.',
  ].join('\n');
}

/** 3) ERP -> cliente: resposta para dúvida, negociação ou visita técnica. */
export function msgDoubt(p: { customerName: string; quoteNumber: string }) {
  return [
    `Claro, ${firstName(p.customerName)}! Sobre o orçamento ${p.quoteNumber}, pode me dizer se prefere tirar alguma dúvida técnica, ajustar condição de pagamento ou agendar uma visita no local.`,
    'Estamos à disposição!',
  ].join('\n');
}

/** 3e) ERP -> cliente: resposta para solicitação de documentação NR / integração. */
export function msgNrDocs(p: { customerName: string; quoteNumber: string }) {
  return [
    `Combinado, ${firstName(p.customerName)}! Já vamos separar e enviar nossa pasta de documentação de segurança (NRs aplicáveis — NR-01, NR-06, NR-10, NR-18, NR-35, ASO e CFT) para o orçamento ${p.quoteNumber}.`,
    'Se houver algum documento específico ou portal de integração da sua empresa, pode nos informar por aqui.',
  ].join('\n');
}

/** 3f) ERP -> cliente: follow-up após envio da documentação NR. */
export function msgNrDocsSent(p: { customerName: string; quoteNumber: string }) {
  return [
    `Olá, ${firstName(p.customerName)}! Confirmando o envio da nossa documentação NR referente ao orçamento ${p.quoteNumber}.`,
    'Ficamos no aguardo da validação da equipe de segurança para já liberarmos a data do atendimento. Qualquer ajuste, estamos à disposição!',
  ].join('\n');
}

/** 3g) ERP -> cliente: follow-up aguardando máquina chegar. */
export function msgWaitEquipment(p: { customerName: string; quoteNumber: string }) {
  return [
    `Olá, ${firstName(p.customerName)}! Tudo bem? Passando rapidinho para saber se o equipamento do orçamento ${p.quoteNumber} já chegou.`,
    'Assim que estiver por aí, já reservamos a melhor data na agenda para sua instalação!',
  ].join('\n');
}

/** 3h) ERP -> cliente: follow-up aguardando obra / elétrica. */
export function msgWaitObra(p: { customerName: string; quoteNumber: string }) {
  return [
    `Olá, ${firstName(p.customerName)}! Tudo certo? Passando para acompanhar o andamento da obra/parte elétrica referente ao orçamento ${p.quoteNumber}.`,
    'Quando o local estiver liberado, é só avisar aqui que já encaixamos a equipe!',
  ].join('\n');
}

/** 3i) ERP -> cliente: follow-up aguardando aprovação interna / compras. */
export function msgWaitApproval(p: { customerName: string; quoteNumber: string }) {
  return [
    `Olá, ${firstName(p.customerName)}! Passando para acompanhar a análise interna do orçamento ${p.quoteNumber}.`,
    'Se precisarem de qualquer ajuste na proposta ou documentação adicional, estamos à disposição!',
  ].join('\n');
}

/** 3b) ERP -> cliente: resposta para quem digitou "3" (negociar valor/pagamento). */
export function msgNegotiation(p: { customerName: string; quoteNumber: string }) {
  return [
    `Olá, ${firstName(p.customerName)}! Vamos buscar a melhor condição para você no orçamento ${p.quoteNumber} (parcelamento no cartão ou condição no PIX).`,
    'Como fica melhor para você fechar?',
  ].join('\n');
}

/** 3c) ERP -> cliente: resposta para quem digitou "4" (visita técnica no local). */
export function msgSiteVisit(p: { customerName: string; quoteNumber: string }) {
  return [
    `Combinado, ${firstName(p.customerName)}! Vamos alinhar uma visita técnica no local para o orçamento ${p.quoteNumber}.`,
    'Qual dia e período (manhã ou tarde) fica melhor para receber o técnico?',
  ].join('\n');
}

/** 3d) ERP -> cliente: resposta para quem digitou "5" (fazer depois). */
export function msgPostponed(p: { customerName: string; quoteNumber: string }) {
  return `Sem problemas, ${firstName(p.customerName)}! Deixamos seu orçamento ${p.quoteNumber} registrado aqui. Quando precisar, é só chamar.`;
}

/** 4) ERP -> cliente: confirmação do agendamento. */
export function msgConfirmation(p: {
  customerName: string;
  scheduledFor: string;
  technicianName?: string | null;
  address?: string | null;
  workOrderToken?: string | null;
  baseUrl?: string;
}) {
  const s = fromScheduledIso(p.scheduledFor);
  const period = s ? periodInfo(s.period) : null;
  const lines = [`Olá, ${firstName(p.customerName)}! Seu atendimento está confirmado.`, ''];
  if (s) lines.push(`Data: *${formatDateLong(s.date)}*`);
  if (period) lines.push(`Período: *${period.label} (${period.hours})*`);
  if (p.technicianName) lines.push(`Técnico: ${p.technicianName}`);
  if (p.address) lines.push(`Local: ${p.address}`);
  lines.push('', 'No dia, acompanhe o técnico a caminho por aqui:', trackingUrl(p.workOrderToken, p.baseUrl));
  return lines.join('\n');
}

/** 5) Cliente -> W.A.: aviso após agendar pela página. */
export function msgClientBooked(p: { quoteNumber: string; date: string; period: string }) {
  const info = periodInfo(p.period);
  return `Olá! Agendei pelo site o atendimento do orçamento ${p.quoteNumber} para ${formatDateLong(p.date)}, período da ${info.label.toLowerCase()} (${info.hours}).`;
}

/** 6) Técnico -> cliente: aviso de deslocamento ("Estou a caminho"). */
export function msgOnTheWay(p: {
  customerName: string;
  technicianName?: string | null;
  workOrderToken?: string | null;
  baseUrl?: string;
}) {
  return [
    `Olá, ${firstName(p.customerName)}! Aqui é o ${p.technicianName || 'William'}, da W.A. Climatização.`,
    'Já estou a caminho do seu atendimento.',
    '',
    'Acompanhe minha chegada ao vivo:',
    trackingUrl(p.workOrderToken, p.baseUrl),
  ].join('\n');
}

/** 7) Técnico -> cliente: serviço concluído + laudo técnico. */
export function msgReportReady(p: {
  customerName: string;
  orderNumber: string;
  workOrderToken?: string | null;
  baseUrl?: string;
}) {
  return [
    `Olá, ${firstName(p.customerName)}! Atendimento da ${p.orderNumber} concluído.`,
    '',
    'Seu laudo técnico e garantia de 90 dias estão disponíveis aqui:',
    reportUrl(p.workOrderToken, p.baseUrl),
  ].join('\n');
}
