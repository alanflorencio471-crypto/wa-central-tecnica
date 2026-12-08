import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { headers } from 'next/headers';
import './globals.css';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { BLANK_ORGANIZATION, getOrganizationSettings } from '@/lib/organization';
import { resolveTenantByHost } from '@/lib/tenant-domain';
import { TenantProvider } from '@/components/tenant/TenantProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Central Técnica & ERP | Gestão Inteligente para Climatização',
  description:
    'Plataforma integrada de gestão empresarial (ERP), orçamentos, ordens de serviço de campo, estoque auditável e inteligência técnica HVAC.',
  manifest: '/manual/manifest.json',
  icons: {
    icon: [
      { url: '/manual/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/manual/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/manual/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Central ERP',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: '#091E3A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let tenant = BLANK_ORGANIZATION;
  let memberships: any[] = [];
  let isPlatformAdmin = false;
  let userRole: any = null;
  let userName: string | null = null;

  try {
    const authCtx = await getAuthenticatedUserContext();
    if (authCtx) {
      memberships = authCtx.memberships || [];
      isPlatformAdmin = authCtx.isPlatformAdmin || false;
      userRole = authCtx.role || null;
      userName = authCtx.profile?.full_name || null;
      tenant = await getOrganizationSettings(authCtx.tenantId);
    } else {
      const hdrs = headers();
      const host = hdrs.get('x-tenant-host') || hdrs.get('x-forwarded-host') || hdrs.get('host');
      const hostTenant = await resolveTenantByHost(host);
      tenant = hostTenant?.tenantId
        ? await getOrganizationSettings(hostTenant.tenantId)
        : BLANK_ORGANIZATION;
    }
  } catch {
    tenant = BLANK_ORGANIZATION;
  }

  return (
    <html
      lang="pt-BR"
      style={
        {
          '--tenant-primary': tenant.primary_color || '#0B2545',
          '--tenant-accent': tenant.accent_color || '#0EA5E9',
        } as React.CSSProperties
      }
    >
      <body className={`${inter.className} antialiased min-h-screen bg-slate-100 text-slate-900`}>
        <script
          dangerouslySetInnerHTML={{
            __html: `window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredInstallPrompt=e;});`,
          }}
        />
        <TenantProvider
          tenant={tenant}
          memberships={memberships}
          isPlatformAdmin={isPlatformAdmin}
          userRole={userRole}
          userName={userName}
        >
          {children}
        </TenantProvider>
      </body>
    </html>
  );
}
