export type IntegrationProviderKey =
  | 'zoho_crm'
  | 'pipedrive'
  | 'salesforce'
  | 'hubspot'
  | 'google_sheets'
  | 'google_analytics_4'
  | 'microsoft_clarity'
  | 'meta_ads';

export interface ProviderDefinition {
  key: IntegrationProviderKey;
  name: string;
  description: string;
  supportedModules: string[];
  requiredEnvVars: string[];
  oauthScopes: string[];
  defaultFieldMappings: Record<string, string>;
}

export const PROVIDER_CATALOG: Record<IntegrationProviderKey, ProviderDefinition> = {
  zoho_crm: {
    key: 'zoho_crm',
    name: 'Zoho CRM',
    description: 'Sync Leads, Contacts, Accounts, Deals, and Pipeline stages via Zoho OAuth 2.0.',
    supportedModules: ['Leads', 'Contacts', 'Accounts', 'Deals', 'Pipeline'],
    requiredEnvVars: ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REDIRECT_URI'],
    oauthScopes: ['ZohoCRM.modules.READ', 'ZohoCRM.settings.READ'],
    defaultFieldMappings: {
      Amount: 'deal_value',
      Stage: 'pipeline_stage',
      Closing_Date: 'expected_close_date',
      Lead_Source: 'acquisition_channel',
    },
  },
  pipedrive: {
    key: 'pipedrive',
    name: 'Pipedrive',
    description: 'Sync Persons, Organizations, Deals, Activities, and Pipeline stages via Pipedrive OAuth.',
    supportedModules: ['Persons', 'Organizations', 'Deals', 'Activities', 'Pipeline Stages'],
    requiredEnvVars: ['PIPEDRIVE_CLIENT_ID', 'PIPEDRIVE_CLIENT_SECRET', 'PIPEDRIVE_REDIRECT_URI'],
    oauthScopes: ['deals:read', 'contacts:read', 'activities:read'],
    defaultFieldMappings: {
      value: 'deal_value',
      currency: 'currency',
      stage_id: 'pipeline_stage',
      won_time: 'closed_won_at',
    },
  },
  salesforce: {
    key: 'salesforce',
    name: 'Salesforce',
    description: 'Sync Leads, Contacts, Accounts, Opportunities, and Sales Pipeline via Salesforce OAuth.',
    supportedModules: ['Leads', 'Contacts', 'Accounts', 'Opportunities', 'Sales Pipeline'],
    requiredEnvVars: ['SALESFORCE_CLIENT_ID', 'SALESFORCE_CLIENT_SECRET', 'SALESFORCE_REDIRECT_URI'],
    oauthScopes: ['api', 'refresh_token'],
    defaultFieldMappings: {
      Amount: 'deal_value',
      StageName: 'pipeline_stage',
      CloseDate: 'expected_close_date',
      IsWon: 'is_won',
    },
  },
  hubspot: {
    key: 'hubspot',
    name: 'HubSpot CRM',
    description: 'Sync Contacts, Companies, Deals, Owners, and Pipelines via HubSpot OAuth 2.0 (read-only).',
    supportedModules: ['Contacts', 'Companies', 'Deals', 'Owners', 'Pipelines & Stages'],
    requiredEnvVars: ['HUBSPOT_CLIENT_ID', 'HUBSPOT_CLIENT_SECRET', 'HUBSPOT_REDIRECT_URI'],
    oauthScopes: [
      'crm.objects.contacts.read',
      'crm.objects.companies.read',
      'crm.objects.deals.read',
      'crm.objects.owners.read',
      'crm.schemas.contacts.read',
      'crm.schemas.companies.read',
      'crm.schemas.deals.read',
    ],
    defaultFieldMappings: {
      amount: 'deal_value',
      dealstage: 'pipeline_stage',
      closedate: 'expected_close_date',
      hs_analytics_source: 'acquisition_channel',
    },
  },
  google_sheets: {
    key: 'google_sheets',
    name: 'Google Sheets',
    description: 'Connect spreadsheets, select sheet ranges, preview data, map fields, and export reports.',
    supportedModules: ['Spreadsheet Selection', 'Sheet & Range Preview', 'Data Import', 'Approved Report Export'],
    requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET', 'GOOGLE_OAUTH_REDIRECT_URI'],
    oauthScopes: [
      'https://www.googleapis.com/auth/spreadsheets.readonly',
      'https://www.googleapis.com/auth/drive.metadata.readonly',
    ],
    defaultFieldMappings: {
      Revenue: 'total_revenue',
      Marketing_Spend: 'marketing_spend',
      Qualified_Opportunities: 'qualified_opportunities',
      Win_Rate: 'win_rate_pct',
    },
  },
  google_analytics_4: {
    key: 'google_analytics_4',
    name: 'Google Analytics 4',
    description: 'Sync real GA4 traffic, engagement, acquisition channels, landing pages, devices, geography, and key events.',
    supportedModules: ['Account Summaries', 'Properties & Streams', 'Traffic & Engagement', 'Acquisition & Landing Pages'],
    requiredEnvVars: ['GOOGLE_OAUTH_CLIENT_ID', 'GOOGLE_OAUTH_CLIENT_SECRET'],
    oauthScopes: ['https://www.googleapis.com/auth/analytics.readonly'],
    defaultFieldMappings: {
      totalUsers: 'visitors',
      newUsers: 'new_visitors',
      sessions: 'sessions',
      screenPageViews: 'page_views',
      engagementRate: 'engagement_rate',
      bounceRate: 'bounce_rate',
      landingPagePlusQueryString: 'landing_page',
      sessionDefaultChannelGroup: 'channel',
    },
  },
  microsoft_clarity: {
    key: 'microsoft_clarity',
    name: 'Microsoft Clarity',
    description: 'Behavioral UX insights via Clarity Data Export API: scroll depth, engagement time, rage clicks, dead clicks, and landing-page friction.',
    supportedModules: ['Project Live Insights (1-3d)', 'UX Friction (Rage/Dead Clicks)', 'Scroll Depth & Engagement', 'URL / Channel / Campaign Breakdown'],
    requiredEnvVars: ['INTEGRATION_TOKEN_ENCRYPTION_KEY'],
    oauthScopes: ['Data Export API Bearer Token (Read-Only, 10 req/day/project)'],
    defaultFieldMappings: {
      TotalSessionCount: 'clarity_sessions',
      DistinctUserCount: 'clarity_distinct_users',
      ScrollDepth: 'avg_scroll_depth',
      EngagementTime: 'avg_engagement_time',
      DeadClickCount: 'dead_clicks',
      RageClickCount: 'rage_clicks',
      QuickbackClick: 'quickback_clicks',
      ErrorClickCount: 'error_clicks',
      ScriptErrorCount: 'script_errors',
    },
  },
  meta_ads: {
    key: 'meta_ads',
    name: 'Meta Ads',
    description: 'Read-only Facebook & Instagram campaign performance, spend, reach, clicks, CTR, CPC, CPM, leads, purchases, and ROAS via Meta Marketing API.',
    supportedModules: ['Ad Accounts', 'Campaigns', 'Ad Sets', 'Ads', 'Daily Insights'],
    requiredEnvVars: ['META_APP_ID', 'META_APP_SECRET', 'META_REDIRECT_URI'],
    oauthScopes: ['ads_read'],
    defaultFieldMappings: {
      spend: 'spend',
      impressions: 'impressions',
      reach: 'reach',
      frequency: 'frequency',
      clicks: 'clicks',
      ctr: 'ctr',
      cpc: 'cpc',
      cpm: 'cpm',
      leads: 'leads',
      purchases: 'purchases',
      conversion_value: 'revenue',
      roas: 'roas',
    },
  },
};

export function getProviderCredentialStatus(key: IntegrationProviderKey): {
  credentialsConfigured: boolean;
  missingEnvVars: string[];
} {
  const def = PROVIDER_CATALOG[key];
  const missingEnvVars = def.requiredEnvVars.filter((envName) => !process.env[envName]?.trim());
  return {
    credentialsConfigured: missingEnvVars.length === 0,
    missingEnvVars,
  };
}

export function buildProviderAuthorizeUrl(
  key: IntegrationProviderKey,
  stateToken: string
): { url: string | null; missingEnvVars: string[] } {
  const cred = getProviderCredentialStatus(key);
  if (!cred.credentialsConfigured) {
    return { url: null, missingEnvVars: cred.missingEnvVars };
  }

  const def = PROVIDER_CATALOG[key];
  const scope = encodeURIComponent(def.oauthScopes.join(' '));
  const state = encodeURIComponent(stateToken);

  if (key === 'microsoft_clarity') {
    return { url: null, missingEnvVars: [] };
  }

  if (key === 'zoho_crm') {
    const clientId = encodeURIComponent(process.env.ZOHO_CLIENT_ID!);
    const redirectUri = encodeURIComponent(process.env.ZOHO_REDIRECT_URI!);
    const zohoScope = encodeURIComponent(def.oauthScopes.join(','));
    const accountsHost = (process.env.ZOHO_ACCOUNTS_URL || 'https://accounts.zoho.com').replace(/\/+$/, '');
    return {
      url: `${accountsHost}/oauth/v2/auth?scope=${zohoScope}&client_id=${clientId}&response_type=code&access_type=offline&prompt=consent&redirect_uri=${redirectUri}&state=${state}`,
      missingEnvVars: [],
    };
  }

  if (key === 'pipedrive') {
    const clientId = encodeURIComponent(process.env.PIPEDRIVE_CLIENT_ID!);
    const redirectUri = encodeURIComponent(process.env.PIPEDRIVE_REDIRECT_URI!);
    return {
      url: `https://oauth.pipedrive.com/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&state=${state}`,
      missingEnvVars: [],
    };
  }

  if (key === 'salesforce') {
    const clientId = encodeURIComponent(process.env.SALESFORCE_CLIENT_ID!);
    const redirectUri = encodeURIComponent(process.env.SALESFORCE_REDIRECT_URI!);
    const loginHost = (process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com').replace(/\/+$/, '');
    return {
      url: `${loginHost}/services/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}&state=${state}`,
      missingEnvVars: [],
    };
  }

  if (key === 'hubspot') {
    const clientId = encodeURIComponent(process.env.HUBSPOT_CLIENT_ID!);
    const redirectUri = encodeURIComponent(process.env.HUBSPOT_REDIRECT_URI!);
    return {
      url: `https://app.hubspot.com/oauth/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${scope}&state=${state}`,
      missingEnvVars: [],
    };
  }

  if (key === 'google_analytics_4') {
    const clientId = encodeURIComponent(process.env.GOOGLE_OAUTH_CLIENT_ID!);
    const fallbackRedirect = process.env.GOOGLE_OAUTH_REDIRECT_URI
      ? `${new URL(process.env.GOOGLE_OAUTH_REDIRECT_URI).origin}/api/customer?route=google-analytics-callback`
      : '';
    const redirectUri = encodeURIComponent((process.env.GOOGLE_GA4_REDIRECT_URI || fallbackRedirect).trim());
    if (!redirectUri) {
      return { url: null, missingEnvVars: ['GOOGLE_GA4_REDIRECT_URI'] };
    }
    return {
      url: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}`,
      missingEnvVars: [],
    };
  }

  if (key === 'meta_ads') {
    const version = (process.env.META_GRAPH_API_VERSION || 'v27.0').trim();
    const clientId = encodeURIComponent(process.env.META_APP_ID!);
    const redirectUri = encodeURIComponent(process.env.META_REDIRECT_URI!);
    const metaScope = encodeURIComponent(def.oauthScopes.join(','));
    return {
      url: `https://www.facebook.com/${version}/dialog/oauth?client_id=${clientId}&redirect_uri=${redirectUri}&scope=${metaScope}&response_type=code&state=${state}`,
      missingEnvVars: [],
    };
  }

  const clientId = encodeURIComponent(process.env.GOOGLE_OAUTH_CLIENT_ID!);
  const redirectUri = encodeURIComponent(process.env.GOOGLE_OAUTH_REDIRECT_URI!);
  return {
    url: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${state}`,
    missingEnvVars: [],
  };
}
