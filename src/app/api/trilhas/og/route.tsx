import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const child = (searchParams.get('child') || 'Aventureira').slice(0, 32);
  const title = (searchParams.get('title') || 'Nova Missão de Aprendizagem').slice(0, 72);
  const stage = searchParams.get('stage') === 'aula' ? 'aula' : 'casa';
  const company = (searchParams.get('company') || 'Espaço Casa').slice(0, 36);

  const isAula = stage === 'aula';
  const bgGradient = isAula
    ? 'linear-gradient(135deg, #065f46 0%, #0f766e 55%, #047857 100%)'
    : 'linear-gradient(135deg, #1e3a8a 0%, #4338ca 55%, #6d28d9 100%)';
  const pillBg = isAula ? '#d1fae5' : '#fef3c7';
  const pillColor = isAula ? '#065f46' : '#92400e';
  const pillText = isAula
    ? 'ETAPA 1 · HORA DA MISSÃO!'
    : 'ETAPA 2 · PAR DE CASA · VALE ESTRELAS!';

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 64px',
          background: bgGradient,
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: pillBg,
              color: pillColor,
              fontSize: 26,
              fontWeight: 800,
              padding: '12px 28px',
              borderRadius: 999,
              letterSpacing: '0.03em',
            }}
          >
            {pillText}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 26,
              fontWeight: 700,
              color: 'rgba(255,255,255,0.85)',
            }}
          >
            {company}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div
            style={{
              display: 'flex',
              fontSize: 34,
              fontWeight: 700,
              color: '#fde68a',
            }}
          >
            Oi, {child}! Sua próxima aventura chegou:
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: 56,
              fontWeight: 900,
              lineHeight: 1.12,
              color: '#ffffff',
            }}
          >
            {title}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '2px solid rgba(255,255,255,0.22)',
            paddingTop: 26,
          }}
        >
          <div style={{ display: 'flex', fontSize: 26, color: 'rgba(255,255,255,0.92)', fontWeight: 600 }}>
            Toque para começar e colecionar mais estrelas e figurinhas!
          </div>
          <div
            style={{
              display: 'flex',
              background: '#fbbf24',
              color: '#78350f',
              fontSize: 26,
              fontWeight: 900,
              padding: '12px 28px',
              borderRadius: 16,
            }}
          >
            COMEÇAR AGORA →
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
