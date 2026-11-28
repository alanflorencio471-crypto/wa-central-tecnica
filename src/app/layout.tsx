import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'WA Central Técnica | Inteligência Técnica em Climatização',
  description:
    'Plataforma corporativa de inteligência técnica HVAC, manuais, diagramas, códigos de erro e diagnósticos da W.A. Ar-Condicionado.',
  manifest: '/manual/manifest.json',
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} antialiased min-h-screen bg-slate-100 text-slate-900`}>
        {children}
      </body>
    </html>
  );
}
