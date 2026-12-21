import { notFound } from 'next/navigation';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { enrichMissionsWithHomePairs } from '@/lib/home-companion-pairs';
import { TrilhaRunnerClient } from './TrilhaRunnerClient';

export const dynamic = 'force-dynamic';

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
