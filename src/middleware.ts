import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const incomingHost =
    request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
  if (incomingHost) {
    requestHeaders.set('x-tenant-host', incomingHost);
  }

  let response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const pathname = request.nextUrl.pathname;
  const isPublicClientPage =
    pathname === '/plataforma' ||
    pathname.startsWith('/plataforma/') ||
    pathname === '/redefinir-senha' ||
    pathname === '/proposta' ||
    pathname.startsWith('/proposta/') ||
    pathname === '/agendar' ||
    pathname.startsWith('/agendar/') ||
    pathname === '/acompanhar' ||
    pathname.startsWith('/acompanhar/') ||
    pathname === '/laudo' ||
    pathname.startsWith('/laudo/') ||
    pathname === '/ordem-servico' ||
    pathname.startsWith('/ordem-servico/') ||
    pathname === '/pmoc/certificado' ||
    pathname.startsWith('/pmoc/certificado/') ||
    pathname === '/pmoc/levantamento' ||
    pathname.startsWith('/pmoc/levantamento/') ||
    pathname === '/contratos/relatorio' ||
    pathname.startsWith('/contratos/relatorio/') ||
    pathname === '/contratos/documento' ||
    pathname.startsWith('/contratos/documento/') ||
    pathname === '/solicitar' ||
    pathname.startsWith('/solicitar/') ||
    pathname === '/campo' ||
    pathname.startsWith('/campo/') ||
    pathname === '/evolucao' ||
    pathname.startsWith('/evolucao/') ||
    pathname === '/trilha' ||
    pathname.startsWith('/trilha/') ||
    pathname === '/recibo' ||
    pathname.startsWith('/recibo/') ||
    pathname.startsWith('/preview/');

  // Curto-circuito para páginas públicas do cliente/família/técnico: evita chamada de rede ao Supabase Auth
  if (isPublicClientPage) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Raiz "/" mostra a vitrine da SF Solution para visitantes e o painel para quem já está logado
  if (pathname === '/') {
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = user ? '/dashboard' : '/plataforma';
    return NextResponse.redirect(targetUrl);
  }

  const isPublicAuthPage =
    pathname === '/login' || pathname === '/recuperar-senha';

  if (!user && !isPublicAuthPage) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  if (user && isPublicAuthPage) {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = '/dashboard';
    return NextResponse.redirect(dashUrl);
  }

  if (user && pathname.startsWith('/admin')) {
    const isMaster = user.app_metadata?.is_platform_admin === true;
    if (!isMaster) {
      const [{ data: roleData }, { data: memberRows }] = await Promise.all([
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('tenant_memberships')
          .select('role')
          .eq('user_id', user.id)
          .eq('status', 'active'),
      ]);

      const isTenantAdmin =
        roleData?.role === 'admin' ||
        (Array.isArray(memberRows) &&
          memberRows.some((m: any) => m.role === 'owner' || m.role === 'admin'));

      if (!isTenantAdmin) {
        const dashUrl = request.nextUrl.clone();
        dashUrl.pathname = '/dashboard';
        return NextResponse.redirect(dashUrl);
      }
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icon.svg|icon-192.png|icon-512.png|apple-touch-icon.png|api/).*)',
  ],
};
