import { Metadata } from 'next';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { ApresentacaoClient } from './ApresentacaoClient';

export const metadata: Metadata = {
  title: 'Apresentação Institucional | W.A. Climatização',
  description: 'Apresentação interativa da W.A. Climatização para clientes e parceiros.',
};

export default async function ApresentacaoPage() {
  const ctx = await getAuthenticatedUserContext().catch(() => null);

  if (ctx) {
    return (
      <AppShell userName={ctx.profile.full_name} role={ctx.role}>
        <ApresentacaoClient />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-6 px-4">
      <div className="max-w-5xl mx-auto">
        <ApresentacaoClient />
      </div>
    </div>
  );
}
