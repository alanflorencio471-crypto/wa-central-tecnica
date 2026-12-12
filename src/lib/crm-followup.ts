export type FollowupStatus = 'aguardando_retorno' | 'convertido' | 'encerrado';

export interface FollowupHistoryItem {
  at: string;
  by_id: string;
  by_name: string;
  action: 'criado' | 'assumido' | 'remarcado' | 'transferido' | 'whatsapp_aberto' | 'convertido' | 'concluido';
  note?: string;
  next_return_at?: string | null;
  owner_name?: string | null;
}

export interface CrmFollowupData {
  status: FollowupStatus;
  owner_id: string | null;
  owner_name: string | null;
  next_return_at: string | null;
  agreed_note: string;
  preferred_schedule?: string | null;
  guardian_name?: string | null;
  whatsapp_opened_at?: string | null;
  history: FollowupHistoryItem[];
}

export function parseNotesObject(rawNotes?: string | null): Record<string, any> {
  if (!rawNotes || !rawNotes.trim()) return {};
  try {
    const parsed = JSON.parse(rawNotes);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
  } catch {
    // Plain text notes preserved under obs_comercial
  }
  return { obs_comercial: rawNotes };
}

export function extractFollowup(rawNotes?: string | null): CrmFollowupData | null {
  const obj = parseNotesObject(rawNotes);
  const f = obj.crm_followup;
  if (!f || typeof f !== 'object') return null;
  return {
    status: (f.status as FollowupStatus) || 'aguardando_retorno',
    owner_id: f.owner_id || null,
    owner_name: f.owner_name || null,
    next_return_at: f.next_return_at || null,
    agreed_note: String(f.agreed_note || obj.obs_comercial || '').trim(),
    preferred_schedule: f.preferred_schedule || null,
    guardian_name: f.guardian_name || null,
    whatsapp_opened_at: f.whatsapp_opened_at || null,
    history: Array.isArray(f.history) ? f.history : [],
  };
}

export function mergeFollowupIntoNotes(
  rawNotes: string | null | undefined,
  followup: CrmFollowupData
): string {
  const obj = parseNotesObject(rawNotes);
  return JSON.stringify({
    ...obj,
    crm_followup: followup,
  });
}

export function getFollowupSegmentCopy(segment?: string | null) {
  if (segment === 'educacao') {
    return {
      sectionTitle: 'Pedidos de vaga & retornos',
      sectionSubtitle: 'Famílias aguardando retorno antes de reservar aula na agenda.',
      newButton: '+ Pedido de vaga',
      nameLabel: 'Nome do aluno',
      guardianLabel: 'Responsável (família)',
      scheduleLabel: 'Preferência de horário',
      schedulePlaceholder: 'Ex: Terça ou quinta às 14h',
      convertLabel: 'Agendar 1ª aula',
      convertHref: '/agenda',
      emptyText: 'Nenhuma família aguardando retorno no momento.',
    };
  }
  if (segment === 'saude_estetica') {
    return {
      sectionTitle: 'Pedidos de 1ª consulta & retornos',
      sectionSubtitle: 'Fila administrativa (somente contato e horário pretendido — sem dados clínicos).',
      newButton: '+ Pedido de 1ª consulta',
      nameLabel: 'Nome do paciente',
      guardianLabel: 'Contato / Responsável (opcional)',
      scheduleLabel: 'Horário pretendido',
      schedulePlaceholder: 'Ex: Quartas à tarde após 15h',
      convertLabel: 'Confirmar consulta',
      convertHref: '/agenda',
      emptyText: 'Nenhum pedido de primeira consulta aguardando retorno.',
    };
  }
  return {
    sectionTitle: 'Quem aguarda retorno',
    sectionSubtitle: 'Retornos combinados de pedidos e propostas — abrir WhatsApp não conclui a tarefa.',
    newButton: '+ Registrar retorno',
    nameLabel: 'Nome do cliente',
    guardianLabel: 'Contato (opcional)',
    scheduleLabel: 'Serviço / Local (opcional)',
    schedulePlaceholder: 'Ex: 2ª instalação — Av. Conceição, 450',
    convertLabel: 'Agendar instalação',
    convertHref: '/orcamentos',
    emptyText: 'Nenhum cliente aguardando retorno no momento.',
  };
}
