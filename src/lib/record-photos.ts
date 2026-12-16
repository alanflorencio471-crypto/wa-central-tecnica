const PHOTO_TAG_REGEX = /\n?\[FOTOS_JSON:(\[[\s\S]*?\])\]\s*$/;

export function encodeSummaryWithPhotos(summary: string, photos: string[]): string {
  const cleanText = (summary || '').replace(PHOTO_TAG_REGEX, '').trim();
  const validPhotos = (photos || []).filter((u) => typeof u === 'string' && u.startsWith('http'));
  if (validPhotos.length === 0) return cleanText;
  return `${cleanText}${cleanText ? '\n' : ''}[FOTOS_JSON:${JSON.stringify(validPhotos)}]`;
}

export function parseSummaryAndPhotos(raw?: string | null): { text: string; photos: string[] } {
  const str = String(raw || '');
  const match = str.match(PHOTO_TAG_REGEX);
  if (!match) return { text: str.trim(), photos: [] };
  let photos: string[] = [];
  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed)) {
      photos = parsed.filter((u) => typeof u === 'string' && u.startsWith('http'));
    }
  } catch {
    photos = [];
  }
  return {
    text: str.replace(PHOTO_TAG_REGEX, '').trim(),
    photos,
  };
}
