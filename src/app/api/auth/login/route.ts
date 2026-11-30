import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';

const EMAIL_ALIASES: Record<string, string> = {
  alan: 'alanflorencio471@gmail.com',
  natalia: 'natalia@waarcondicionado.com.br',
  william: 'william@waarcondicionado.com.br',
  flavia: 'flavia@waarcondicionado.com.br',
};

const NAME_ALIASES: Record<string, string> = {
  'alanflorencio471@gmail.com': 'Alan Florêncio',
  'natalia@waarcondicionado.com.br': 'Natália Milani',
  'william@waarcondicionado.com.br': 'William Andrade',
  'flavia@waarcondicionado.com.br': 'Flávia',
};

export async function POST(request: Request) {
  try {
    const { username, email, password } = await request.json();

    const userInput = String(email || username || '').trim().toLowerCase();
    const resolvedEmail = EMAIL_ALIASES[userInput] || userInput;

    const origin = request.headers.get('origin') || '*';
    const corsHeaders = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (!resolvedEmail || !password) {
      return NextResponse.json(
        { error: 'Informe usuário/e-mail e senha.' },
        { status: 400, headers: corsHeaders }
      );
    }

    let response = NextResponse.json({ success: true });

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            // @ts-ignore
            return request.cookies ? request.cookies.getAll() : [];
          },
          setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const { data, error } = await supabase.auth.signInWithPassword({
      email: resolvedEmail,
      password: String(password).trim(),
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: 'Usuário ou senha incorretos no Supabase.' },
        { status: 401, headers: corsHeaders }
      );
    }

    const displayName =
      data.user.user_metadata?.full_name ||
      NAME_ALIASES[resolvedEmail] ||
      resolvedEmail.split('@')[0];

    // Adiciona headers de CORS para permitir requisições de waarcondicionado.com.br e localhost
    const origin = request.headers.get('origin') || '*';
    const jsonBody = {
      success: true,
      user: {
        id: data.user.id,
        email: data.user.email,
        name: displayName,
      },
    };

    response = NextResponse.json(jsonBody);
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Access-Control-Allow-Credentials', 'true');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    return response;
  } catch (err: any) {
    const origin = request.headers.get('origin') || '*';
    return NextResponse.json(
      { error: err?.message || 'Erro interno na autenticação.' },
      {
        status: 500,
        headers: {
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        },
      }
    );
  }
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get('origin') || '*';
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
