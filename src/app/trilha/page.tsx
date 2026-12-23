import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { enrichMissionsWithHomePairs } from '@/lib/home-companion-pairs';
import { TrilhaRunnerClient } from './TrilhaRunnerClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { token?: string; mission?: string; mode?: string };
}): Promise<Metadata> {
  const token = (searchParams.token || '').trim();
  if (!token || token.length < 16) {
    return { title: 'Trilha de Aprendizagem' };
  }

  const admin = createAdminSupabase();
  const { data: trail } = await admin
    .from('learning_trails')
    .select('tenant_id, child_name, missions')
    .eq('share_token', token)
    .maybeSingle();

  if (!trail) {
    return { title: 'Trilha de Aprendizagem' };
  }

  const org = await getOrganizationSettings(trail.tenant_id);
  const company = org.company_name || 'Espaço Casa';
  const enriched = enrichMissionsWithHomePairs(Array.isArray(trail.missions) ? trail.missions : []);
  const targetId = searchParams.mission?.trim();
  const targetMission = targetId ? enriched.find((m) => m.id === targetId) : null;
  const isAula = searchParams.mode === 'aula';

  const missionTitle = targetMission
    ? isAula
      ? targetMission.title
      : targetMission.homeTitle || targetMission.title
    : `Trilha de Missões de ${trail.child_name}`;

  const pageTitle = isAula
    ? `🚀 Missão de ${trail.child_name} · ${missionTitle}`
    : `⭐ Aventura de ${trail.child_name} · ${missionTitle}`;

  const description = targetMission
    ? isAula
      ? `Hora da missão, ${trail.child_name}! Toque para começar "${missionTitle}" e ganhar suas estrelas da Etapa 1.`
      : `Par Complementar de Casa liberado para ${trail.child_name}! Toque para jogar "${missionTitle}" e colecionar mais estrelas ⭐.`
    : `Acompanhe as missões, estrelas e figurinhas de ${trail.child_name} (${company}).`;

  const ogParams = new URLSearchParams({
    child: trail.child_name,
    title: missionTitle,
    stage: isAula ? 'aula' : 'casa',
    company,
  });
  const ogImageUrl = `https://www.sfsolution.com.br/api/trilhas/og?${ogParams.toString()}`;

  return {
    title: pageTitle,
    description,
    openGraph: {
      title: pageTitle,
      description,
      type: 'website',
      images: [{ url: ogImageUrl, width: 1200, height: 630, alt: pageTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function TrilhaPublicPage({
  searchParams,
}: {
  searchParams: { token?: string; mission?: string; mode?: string };
}) {
  const token = (searchParams.token || '').trim();
  if (!token || token.length < 16) notFound();

  const admin = createAdminSupabase();
  const { data: trail } = await admin
    .from('learning_trails')
    .select('id, tenant_id, customer_id, child_name, age_group, missions, reviews, badges, telemetry, speech_rate, share_token')
    .eq('share_token', token)
    .maybeSingle();

  if (!trail) notFound();
  const org = await getOrganizationSettings(trail.tenant_id);
  const enrichedMissions = enrichMissionsWithHomePairs(Array.isArray(trail.missions) ? trail.missions : []);

  return (
    <TrilhaRunnerClient
      token={token}
      customerId={trail.customer_id}
      childName={trail.child_name}
      companyName={org.company_name || 'Espaço Casa'}
      schoolWhatsapp={org.whatsapp || org.phone || ''}
      primaryColor={org.primary_color || '#2F6F5E'}
      initialMissions={enrichedMissions}
      initialReviews={Array.isArray(trail.reviews) ? trail.reviews : []}
      initialBadges={Array.isArray(trail.badges) ? trail.badges : []}
      initialTelemetry={Array.isArray(trail.telemetry) ? trail.telemetry : []}
      initialMissionId={searchParams.mission?.trim() || undefined}
      contextMode={
        searchParams.mode === 'aula'
          ? 'aula'
          : searchParams.mode === 'crianca'
          ? 'crianca'
          : 'casa'
      }
    />
  );
}
