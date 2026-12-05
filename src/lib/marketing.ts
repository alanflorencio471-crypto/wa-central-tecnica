export type MarketingChannel = 'google_ads' | 'meta_ads' | 'organico' | 'indicacao' | 'outro';
export type MarketingStatus = 'ativa' | 'pausada' | 'concluida';

export interface MarketingCampaign {
  id: string;
  tenant_id: string;
  channel: MarketingChannel;
  name: string;
  external_campaign_id?: string | null;
  sync_source: 'manual' | 'google_ads_api' | 'meta_ads_api';
  status: MarketingStatus;
  period_start: string;
  period_end?: string | null;
  spend: number;
  impressions: number;
  clicks: number;
  leads_reported: number;
  notes?: string | null;
  last_synced_at?: string | null;
  created_at: string;
}

export const CHANNEL_META: Record<
  MarketingChannel,
  { label: string; badgeCls: string }
> = {
  google_ads: {
    label: 'Google Ads',
    badgeCls: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  meta_ads: {
    label: 'Instagram / Meta Ads',
    badgeCls: 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200',
  },
  organico: {
    label: 'Orgânico (Google / Site)',
    badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  indicacao: {
    label: 'Indicação / Parceiros',
    badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  outro: {
    label: 'Outro Canal',
    badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

export interface AdIntegrationStatus {
  googleAdsConnected: boolean;
  metaAdsConnected: boolean;
}

export function getAdIntegrationStatus(): AdIntegrationStatus {
  return {
    googleAdsConnected: Boolean(
      process.env.GOOGLE_ADS_DEVELOPER_TOKEN &&
        process.env.GOOGLE_ADS_CLIENT_ID &&
        process.env.GOOGLE_ADS_CLIENT_SECRET &&
        process.env.GOOGLE_ADS_REFRESH_TOKEN &&
        process.env.GOOGLE_ADS_CUSTOMER_ID
    ),
    metaAdsConnected: Boolean(
      process.env.META_ADS_ACCESS_TOKEN && process.env.META_ADS_AD_ACCOUNT_ID
    ),
  };
}

/**
 * Classifica a origem de um orçamento do ERP usando UTM / gclid / fbclid gravados nas notas.
 */
export function detectQuoteMarketingChannel(notes?: string | null): MarketingChannel {
  if (!notes) return 'organico';
  const lower = notes.toLowerCase();
  if (lower.includes('gclid') || lower.includes('google_ads') || lower.includes('"utm_source":"google"')) {
    return 'google_ads';
  }
  if (
    lower.includes('fbclid') ||
    lower.includes('instagram') ||
    lower.includes('meta_ads') ||
    lower.includes('"utm_source":"facebook"') ||
    lower.includes('"utm_source":"ig"')
  ) {
    return 'meta_ads';
  }
  if (lower.includes('indicacao') || lower.includes('indicação')) {
    return 'indicacao';
  }
  return 'organico';
}
