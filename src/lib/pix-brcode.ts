// =============================================================================
// GERADOR OFICIAL DE PIX BR CODE (EMVCo / BANCO CENTRAL) — TAXA ZERO
// Gera código "PIX Copia e Cola" compatível com Nubank, Itaú, Inter, Bradesco, etc.
// =============================================================================

function tlv(id: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${id}${len}${value}`;
}

function normalizeText(str: string, maxLen: number): string {
  return (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9 .\-]/g, '')
    .trim()
    .slice(0, maxLen)
    .toUpperCase();
}

function crc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function generatePixBrCode(params: {
  pixKey: string;
  merchantName: string;
  merchantCity?: string;
  amount?: number;
  txid?: string;
  description?: string;
}): string {
  const key = params.pixKey.trim();
  if (!key) return '';

  const name = normalizeText(params.merchantName || 'EMPRESA', 25) || 'EMPRESA';
  const city = normalizeText(params.merchantCity || 'INDAIATUBA', 15) || 'SAO PAULO';
  const txid = (params.txid || '***').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***';
  const desc = params.description ? normalizeText(params.description, 40) : '';

  const merchantAccount =
    tlv('00', 'br.gov.bcb.pix') +
    tlv('01', key) +
    (desc ? tlv('02', desc) : '');

  const parts = [
    tlv('00', '01'), // Payload Format Indicator
    tlv('26', merchantAccount), // Merchant Account Info (PIX)
    tlv('52', '0000'), // Merchant Category Code
    tlv('53', '986'), // Currency (BRL)
    ...(params.amount && params.amount > 0 ? [tlv('54', params.amount.toFixed(2))] : []),
    tlv('58', 'BR'), // Country Code
    tlv('59', name), // Merchant Name
    tlv('60', city), // Merchant City
    tlv('62', tlv('05', txid)), // Additional Data Field (TXID)
  ];

  const payloadWithoutCrc = `${parts.join('')}6304`;
  return `${payloadWithoutCrc}${crc16Ccitt(payloadWithoutCrc)}`;
}
