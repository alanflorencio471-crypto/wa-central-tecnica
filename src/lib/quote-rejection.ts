export const QUOTE_REJECTION_CATEGORIES = [
  'Segurança do Trabalho / SST / NR',
  'Preço / Fora do orçamento',
  'Prazo / Agenda indisponível',
  'Cliente fechou com concorrente',
  'Serviço adiado / cancelado pelo cliente',
  'Inviabilidade técnica / Escopo',
  'Outro motivo',
] as const;

export type QuoteRejectionCategory = (typeof QUOTE_REJECTION_CATEGORIES)[number];

export interface QuoteRejectionInfo {
  category: string;
  reason: string;
  recordedAt?: string;
}

const RECUSA_TAG_REGEX = /\|?\s*\[RECUSA:\s*([^\]]+)\]/g;

/**
 * Extrai a justificativa documentada de recusa salva em quotes.notes.
 */
export function extractQuoteRejection(notes?: string | null): QuoteRejectionInfo | null {
  if (!notes) return null;

  // 1. Tenta ler a tag estruturada [RECUSA: Categoria — Detalhe (dd/mm/aaaa hh:mm)]
  const match = notes.match(/\[RECUSA:\s*([^\]]+)\]/);
  if (match && match[1]) {
    const raw = match[1].trim();
    const dateMatch = raw.match(/\((\d{2}\/\d{2}\/\d{4}(?:\s+\d{2}:\d{2})?)\)\s*$/);
    const recordedAt = dateMatch ? dateMatch[1] : undefined;
    const withoutDate = dateMatch ? raw.slice(0, dateMatch.index).trim() : raw;
    const sepIdx = withoutDate.indexOf('—');
    if (sepIdx !== -1) {
      return {
        category: withoutDate.slice(0, sepIdx).trim(),
        reason: withoutDate.slice(sepIdx + 1).trim(),
        recordedAt,
      };
    }
    return {
      category: 'Outro motivo',
      reason: withoutDate,
      recordedAt,
    };
  }

  // 2. Fallback: tenta ler se estiver dentro de JSON nas notas
  try {
    const cleaned = notes
      .replace(/\|?\s*\[WA:(?:[1-5]|NR_SENT|NR|WAIT_EQUIP|WAIT_OBRA|WAIT_APPROVAL)\][^|]*/g, '')
      .trim();
    if (cleaned.startsWith('{')) {
      const parsed = JSON.parse(cleaned);
      if (parsed?.motivo_recusa) {
        return {
          category: parsed.categoria_recusa || 'Outro motivo',
          reason: String(parsed.motivo_recusa),
          recordedAt: parsed.data_recusa,
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export function stripQuoteRejectionTag(notes?: string | null): string {
  if (!notes) return '';
  return notes.replace(RECUSA_TAG_REGEX, '').replace(/\s*\|\s*$/, '').trim();
}

export function buildQuoteRejectionTag(category: string, reason: string, stamp?: string): string {
  const safeCategory = (category || 'Outro motivo').replace(/[\[\]|]/g, '').trim();
  const safeReason = (reason || '').replace(/[\[\]|]/g, '').replace(/\s+/g, ' ').trim();
  const datePart = stamp ? ` (${stamp})` : '';
  return `[RECUSA: ${safeCategory} — ${safeReason}${datePart}]`;
}
