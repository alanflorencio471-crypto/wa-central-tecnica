import { NextResponse } from 'next/server';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }

    const { imageBase64, mimeType } = await request.json();
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json({ error: 'Envie uma foto válida da etiqueta.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY não configurada na Vercel.' },
        { status: 500 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');

    const prompt = `Analise esta fotografia de etiqueta técnica de equipamento de ar-condicionado (evaporadora ou condensadora).
Extraia os dados visíveis na etiqueta e responda em português do Brasil de forma objetiva e organizada para um técnico em campo:
1. **Fabricante / Marca**
2. **Código do Modelo** (evaporadora/condensadora)
3. **Capacidade (BTU/h ou kW)**
4. **Fluido Refrigerante e Carga (ex: R-410A, R-32, gramas)**
5. **Alimentação Elétrica / Tensão / Corrente**
6. **Observações Técnicas Rápidas** (bitola típica de tubulação e cuidados importantes).
Se algum dado estiver ilegível na foto, informe "Ilegível na foto" sem inventar valores.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inline_data: {
                    mime_type: mimeType || 'image/jpeg',
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json(
        { error: data?.error?.message || 'Erro ao analisar etiqueta.' },
        { status: response.status }
      );
    }

    const analysis =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'Não foi possível ler a etiqueta nesta imagem.';

    return NextResponse.json({ analysis });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro ao processar foto da etiqueta.' },
      { status: 500 }
    );
  }
}
