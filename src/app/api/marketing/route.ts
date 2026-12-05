import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import {
  detectQuoteMarketingChannel,
  getAdIntegrationStatus,
  type MarketingChannel,
} from '@/lib/marketing';

export const dynamic = 'force-dynamic';

export async function GET() {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminOrCommercial(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão para Marketing & Campanhas.' }, { status: 403 });
  }

  const tenantId = authCtx.tenantId;
  const admin = createAdminSupabase();

  const [campRes, quotesRes, finRes] = await Promise.all([
    admin
      .from('marketing_campaigns')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('period_start', { ascending: false })
      .order('created_at', { ascending: false }),
    admin
      .from('quotes')
      .select('id, quote_number, customer_name, status, total, notes, created_at')
      .eq('tenant_id', tenantId),
    admin
      .from('financial_entries')
      .select('id, entry_type, amount, status, category')
      .eq('tenant_id', tenantId),
  ]);

  const migrated = !campRes.error;
  const campaigns = migrated ? campRes.data || [] : [];
  const quotes = quotesRes.data || [];
  const fin = finRes.data || [];

  const totalLeads = quotes.length;
  const approvedQuotes = quotes.filter((q: any) => q.status === 'Aprovado');
  const closedDeals = approvedQuotes.length;
  const closedValue = approvedQuotes.reduce((s: number, q: any) => s + (Number(q.total) || 0), 0);
  const cashReceived = fin
    .filter((f: any) => f.entry_type === 'receita' && f.status === 'pago')
    .reduce((s: number, f: any) => s + (Number(f.amount) || 0), 0);

  // Quebra de leads por origem (UTM/gclid/fbclid)
  const leadsByChannel: Record<MarketingChannel, { leads: number; closed: number; value: number }> = {
    google_ads: { leads: 0, closed: 0, value: 0 },
    meta_ads: { leads: 0, closed: 0, value: 0 },
    organico: { leads: 0, closed: 0, value: 0 },
    indicacao: { leads: 0, closed: 0, value: 0 },
    outro: { leads: 0, closed: 0, value: 0 },
  };
  for (const q of quotes as any[]) {
    const ch = detectQuoteMarketingChannel(q.notes);
    leadsByChannel[ch].leads += 1;
    if (q.status === 'Aprovado') {
      leadsByChannel[ch].closed += 1;
      leadsByChannel[ch].value += Number(q.total) || 0;
    }
  }

  return NextResponse.json({
    migrated,
    campaigns,
    integrations: getAdIntegrationStatus(),
    erpFunnel: {
      totalLeads,
      closedDeals,
      closedValue,
      cashReceived,
      leadsByChannel,
    },
  });
}

export async function POST(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) {
    return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  }
  if (!isAdminOrCommercial(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();

    // Sincronização direta via API (Google Ads / Meta Marketing API)
    if (body.action === 'sync_api') {
      const status = getAdIntegrationStatus();
      if (!status.googleAdsConnected && !status.metaAdsConnected) {
        return NextResponse.json(
          {
            connected: false,
            error:
              'API Google Ads / Meta ainda não conectada. Configure GOOGLE_ADS_DEVELOPER_TOKEN + GOOGLE_ADS_REFRESH_TOKEN + GOOGLE_ADS_CUSTOMER_ID (ou META_ADS_ACCESS_TOKEN + META_ADS_AD_ACCOUNT_ID) na Vercel para sincronização automática.',
          },
          { status: 400 }
        );
      }

      const admin = createAdminSupabase();
      const synced: string[] = [];

      // Meta Marketing API (pull direto de insights de campanhas)
      if (status.metaAdsConnected) {
        const accountId = process.env.META_ADS_AD_ACCOUNT_ID!.replace(/^act_/, '');
        const token = process.env.META_ADS_ACCESS_TOKEN!;
        const metaRes = await fetch(
          `https://graph.facebook.com/v20.0/act_${accountId}/campaigns?fields=id,name,status,insights.date_preset(last_30d){spend,impressions,clicks}&access_token=${encodeURIComponent(token)}`
        );
        const metaData = await metaRes.json().catch(() => ({}));
        if (metaRes.ok && Array.isArray(metaData.data)) {
          for (const c of metaData.data) {
            const ins = c.insights?.data?.[0] || {};
            await admin
              .from('marketing_campaigns')
              .upsert(
                {
                  tenant_id: authCtx.tenantId,
                  channel: 'meta_ads',
                  name: c.name || 'Campanha Meta Ads',
                  external_campaign_id: String(c.id),
                  sync_source: 'meta_ads_api',
                  status: c.status === 'ACTIVE' ? 'ativa' : 'pausada',
                  spend: Number(ins.spend) || 0,
                  impressions: Number(ins.impressions) || 0,
                  clicks: Number(ins.clicks) || 0,
                  last_synced_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'tenant_id,channel,external_campaign_id' }
              );
            synced.push(`Meta: ${c.name}`);
          }
        }
      }

      return NextResponse.json({
        ok: true,
        syncedCount: synced.length,
        synced,
      });
    }

    // Criação manual de campanha
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Informe o nome da campanha.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data, error } = await admin
      .from('marketing_campaigns')
      .insert({
        tenant_id: authCtx.tenantId,
        channel: body.channel || 'google_ads',
        name,
        external_campaign_id: body.external_campaign_id || null,
        sync_source: 'manual',
        status: body.status || 'ativa',
        period_start: body.period_start || new Date().toISOString().slice(0, 10),
        period_end: body.period_end || null,
        spend: Math.max(0, Number(body.spend) || 0),
        impressions: Math.max(0, Math.round(Number(body.impressions) || 0)),
        clicks: Math.max(0, Math.round(Number(body.clicks) || 0)),
        leads_reported: Math.max(0, Math.round(Number(body.leads_reported) || 0)),
        notes: body.notes ? String(body.notes).trim() : null,
        created_by: authCtx.user.id,
      })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ campaign: data }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar campanha.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const body = await req.json();
  const id = String(body.id || '').trim();
  if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from('marketing_campaigns')
    .update({
      ...(body.status ? { status: body.status } : {}),
      ...(body.spend !== undefined ? { spend: Math.max(0, Number(body.spend) || 0) } : {}),
      ...(body.clicks !== undefined ? { clicks: Math.max(0, Math.round(Number(body.clicks) || 0)) } : {}),
      ...(body.impressions !== undefined
        ? { impressions: Math.max(0, Math.round(Number(body.impressions) || 0)) }
        : {}),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('tenant_id', authCtx.tenantId)
    .select('*')
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ campaign: data });
}

export async function DELETE(req: NextRequest) {
  const authCtx = await getAuthenticatedUserContext();
  if (!authCtx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(authCtx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'ID obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { error } = await admin
    .from('marketing_campaigns')
    .delete()
    .eq('id', id)
    .eq('tenant_id', authCtx.tenantId);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
