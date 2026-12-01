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

export function proposalUrl(quoteToken?: string | null) {
  return `${PUBLIC_BASE_URL}/proposta?token=${quoteToken || ''}`;
}

export function schedulingUrl(quoteToken?: string | null) {
  return `${PUBLIC_BASE_URL}/agendar?token=${quoteToken || ''}`;
}

export function trackingUrl(workOrderToken?: string | null) {
  return `${PUBLIC_BASE_URL}/acompanhar?token=${workOrderToken || ''}`;
}

/** 1) ERP -> cliente: envio do orçamento refinado. */
export function msgProposal(p: {
  customerName: string;
  quoteNumber: string;
  serviceSummary: string;
  total: number;
  totalPix: number;
  quoteToken?: string | null;
}) {
  const pix = p.totalPix > 0 && p.totalPix < p.total ? ` ou *${brl(p.totalPix)} no PIX*` : '';
  return [
    `Olá, ${firstName(p.customerName)}! Aqui é da W.A. Climatização.`,
    '',
    `Seu orçamento *${p.quoteNumber}* está pronto:`,
    p.serviceSummary,
    `*${brl(p.total)}*${pix}`,
    'Sinal de 20% na confirmação e 80% na entrega.',
    '',
    'Responda com o número:',
    '*1* - Aprovar e agendar',
    '*2* - Dúvida técnica',
    '*3* - Negociar valor / parcelamento',
    '*4* - Pedir visita técnica no local',
    '*5* - Fazer depois / Cancelar',
    '',
    `Detalhes: ${proposalUrl(p.quoteToken)}`,
  ].join('\n');
}

/** 2) ERP -> cliente: após responder "1", envia a agenda. */
export function msgSchedulingLink(p: { customerName: string; quoteNumber: string; quoteToken?: string | null }) {
  return [
    `Obrigado, ${firstName(p.customerName)}! Orçamento ${p.quoteNumber} aprovado.`,
    '',
    'Escolha o dia e o horário do atendimento:',
    schedulingUrl(p.quoteToken),
    '',
    'Se preferir, responda aqui o dia e o período (manhã, tarde ou noite) que agendamos para você.',
  ].join('\n');
}

/** 3) ERP -> cliente: resposta para quem digitou "2" (dúvida técnica). */
export function msgDoubt(p: { customerName: string; quoteNumber: string }) {
  return [
    `Claro, ${firstName(p.customerName)}! Pode mandar sua dúvida técnica sobre o orçamento ${p.quoteNumber}.`,
    'Estamos aqui para ajudar.',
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
}) {
  const s = fromScheduledIso(p.scheduledFor);
  const period = s ? periodInfo(s.period) : null;
  const lines = [`Olá, ${firstName(p.customerName)}! Seu atendimento está confirmado.`, ''];
  if (s) lines.push(`Data: *${formatDateLong(s.date)}*`);
  if (period) lines.push(`Período: *${period.label} (${period.hours})*`);
  if (p.technicianName) lines.push(`Técnico: ${p.technicianName}`);
  if (p.address) lines.push(`Local: ${p.address}`);
  lines.push('', 'No dia, acompanhe o técnico a caminho por aqui:', trackingUrl(p.workOrderToken));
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
}) {
  return [
    `Olá, ${firstName(p.customerName)}! Aqui é o ${p.technicianName || 'William'}, da W.A. Climatização.`,
    'Já estou a caminho do seu atendimento.',
    '',
    'Acompanhe minha chegada ao vivo:',
    trackingUrl(p.workOrderToken),
  ].join('\n');
}

/** 7) Técnico -> cliente: serviço concluído + laudo técnico. */
export function msgReportReady(p: { customerName: string; orderNumber: string; workOrderToken?: string | null }) {
  return [
    `Olá, ${firstName(p.customerName)}! Atendimento da ${p.orderNumber} concluído.`,
    '',
    'Seu laudo técnico e garantia de 90 dias estão disponíveis aqui:',
    `${PUBLIC_BASE_URL}/laudo?token=${p.workOrderToken || ''}`,
  ].join('\n');
}
