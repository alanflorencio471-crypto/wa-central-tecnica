import { NextResponse } from 'next/server';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { getCredentialedCorsHeaders } from '@/lib/security';

export async function POST(request: Request) {
  const corsHeaders = getCredentialedCorsHeaders(request, 'POST, OPTIONS');

  try {
    const { username, email, password } = await request.json();

    const resolvedEmail = String(email || username || '').trim().toLowerCase();

    if (!resolvedEmail || !resolvedEmail.includes('@') || !password) {
      return NextResponse.json(
        { error: 'Informe um e-mail válido e a senha.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];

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
            cookiesToSet.forEach((c) => pendingCookies.push(c));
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
        { error: 'Usuário ou senha incorretos.' },
        { status: 401, headers: corsHeaders }
      );
    }

    const displayName =
      data.user.user_metadata?.full_name ||
      resolvedEmail.split('@')[0];

    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: data.user.id,
          email: data.user.email,
          name: displayName,
        },
      },
      { headers: corsHeaders }
    );

    // Aplica todos os cookies de sessão emitidos pelo Supabase SSR na resposta final
    pendingCookies.forEach(({ name, value, options }) => {
      response.cookies.set(name, value, options);
    });

    return response;
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Erro interno na autenticação.' },
      { status: 500, headers: corsHeaders }
    );
  }
}

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 204,
    headers: getCredentialedCorsHeaders(request, 'POST, OPTIONS'),
  });
}
