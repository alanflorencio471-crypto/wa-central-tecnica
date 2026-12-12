import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';

export const maxDuration = 30;

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const org = await getOrganizationSettings(ctx.tenantId);
  if (org.segment === 'saude_estetica') {
    return NextResponse.json(
      {
        error:
          'Transcrição por IA desativada por padrão para prontuários clínicos (proteção de sigilo e LGPD).',
      },
      { status: 403 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY não configurada.' }, { status: 500 });
  }

  try {
    const body = await req.json();
    const imageBase64 = String(body?.imageBase64 || '').trim();
    const mimeType = String(body?.mimeType || 'image/jpeg').trim();
    const segment = String(body?.segment || 'educacao');

    if (!imageBase64) {
      return NextResponse.json({ error: 'Envie a foto da anotação.' }, { status: 400 });
    }

    const contextHint =
      segment === 'saude_estetica'
        ? 'Você está transcrevendo anotações manuscritas de uma sessão clínica/psicológica/médica.'
        : 'Você está transcrevendo anotações manuscritas de uma aula particular / reforço escolar.';

    const prompt = `${contextHint}
Leia com atenção a imagem da folha/caderno e organize em JSON puro neste formato:
{
  "title": "Título curto do tema da aula ou sessão (máx 70 caracteres)",
  "summary": "Transcrição clara e bem organizada dos pontos principais anotados",
  "next_steps": "Tarefas, combinações ou próximos passos anotados (vazio se não houver)"
}`;

    for (const model of GEMINI_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { inline_data: { mime_type: mimeType, data: imageBase64 } },
                    { text: prompt },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(25000),
          }
        );

        const data = await res.json();
        if (!res.ok) continue;
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!rawText) continue;

        const parsed = JSON.parse(rawText);
        return NextResponse.json({
          success: true,
          title: String(parsed?.title || '').trim(),
          summary: String(parsed?.summary || '').trim(),
          next_steps: String(parsed?.next_steps || '').trim(),
        });
      } catch {
        continue;
      }
    }

    return NextResponse.json(
      { error: 'Não foi possível ler a imagem agora. Tente uma foto mais nítida ou com boa iluminação.' },
      { status: 500 }
    );
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao transcrever anotação.' }, { status: 500 });
  }
}
