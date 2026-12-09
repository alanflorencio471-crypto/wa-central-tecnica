import AgendarClient from './AgendarClient';

export const metadata = {
  title: 'Agendar Atendimento | Central Operacional',
  description: 'Escolha o dia e o período do seu atendimento.',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function AgendarPage({ searchParams }: { searchParams: { token?: string } }) {
  const params = await Promise.resolve(searchParams);
  return <AgendarClient token={params?.token || ''} />;
}
