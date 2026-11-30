import { Metadata } from 'next';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { ApresentacaoClient } from './ApresentacaoClient';

export const metadata: Metadata = {
  title: 'Apresentação Institucional em Vídeo | W.A. Climatização',
  description: 'Vídeo interativo e apresentação institucional da W.A. Climatização para clientes e parceiros.',
};

export default async function ApresentacaoPage() {
  const ctx = await getAuthenticatedUserContext().catch(() => null);

  const userName = ctx?.profile?.full_name || 'W.A. Climatização';
  const role = ctx?.role || 'admin';

  return (
    <AppShell userName={userName} role={role}>
      <ApresentacaoClient />
    </AppShell>
  );
}
