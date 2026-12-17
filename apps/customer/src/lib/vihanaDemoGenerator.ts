export const VIHANA_TENANT_ID = 'Vihaana_V';
export const VIHANA_DEMO_DATASET_VERSION = '2026.12.v1';

export function isVihanaDemoUser(userId?: string | null): boolean {
  return String(userId || '').trim().toLowerCase() === VIHANA_TENANT_ID.toLowerCase();
}

export function resolveVihanaDemoActive(
  authenticated: boolean,
  userId?: string | null,
  override?: 'on' | 'off' | null
): boolean {
  if (!authenticated || !isVihanaDemoUser(userId)) {
    return false;
  }
  return override !== 'off';
}

function createRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: T[]): T {
  return list[Math.floor(rng() * list.length)];
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export interface VihanaDemoDataset {
  tenantId: string;
  datasetVersion: string;
  seed: number;
  generatedAt: string;
  currency: 'INR';
  counts: {
    leads: number;
    contacts: number;
    opportunities: number;
    accounts: number;
    dailyTraffic: number;
    campaigns: number;
    monthlyFinancials: number;
  };
  dataQuality: {
    completenessPct: number;
    connectedSources: string[];
    updatedAt: string;
    missingFields: string[];
  };
  recentExecutions: any[];
  demoSyncHistory: any[];
  documentExtractions: any[];
  reports: any[];
  demoRevenueIntelligence: any;
  manualHistory: any[];
  velocityHistory: any[];
  standardEntities: any[];
}

export function generateVihanaDemoDataset(
  userId?: string | null,
  seed = 20261215,
  referenceDateIso = new Date().toISOString().slice(0, 10)
): VihanaDemoDataset | null {
  // Strict Vihana-only isolation: never generate demo data for any other account
  if (!isVihanaDemoUser(userId)) {
    return null;
  }

  const rng = createRng(seed);
  const owners = ['Aarav Mehta', 'Priya Nair', 'Rohan Kulkarni', 'Sneha Iyer'];
  const leadSources = ['Organic Search', 'Paid Search', 'LinkedIn', 'Referral', 'Direct', 'Partner'];
  const leadStatuses = ['NEW', 'OPEN', 'MQL', 'SQL Qualified', 'Converted', 'Unqualified'];
  const segments = ['SaaS', 'FinTech', 'Manufacturing', 'Healthcare', 'E-Commerce'];
  const regions = ['India', 'UAE', 'Singapore', 'UK', 'USA'];
  const products = ['Revenue Intelligence Suite', 'Demand Engine', 'Analytics Pro'];
  const devices = ['desktop', 'mobile', 'tablet'];
  const landingPages = ['/pricing', '/demo', '/platform', '/solutions/revops', '/case-studies'];
  const channels = ['Organic', 'Direct', 'Referral', 'Social', 'Paid'];
  const channelSources: Record<string, string> = {
    Organic: 'google',
    Direct: '(direct)',
    Referral: 'partner-portal',
    Social: 'linkedin.com',
    Paid: 'google_ads',
  };

  const standardEntities: any[] = [];
  const endDate = new Date(`${referenceDateIso}T00:00:00Z`);
  const startDate = new Date(endDate.getTime() - 364 * 86400000);

  // 1. 30 Customer / Account Profiles
  const accountNames: string[] = [];
  for (let i = 1; i <= 30; i++) {
    const name = `Demo Account ${pad2(i)}`;
    accountNames.push(name);
    const region = regions[i % regions.length];
    const industry = segments[i % segments.length];
    const owner = owners[i % owners.length];
    const createdDateObj = new Date(startDate.getTime() + Math.floor(rng() * 300) * 86400000);
    const createdDay = createdDateObj.toISOString().slice(0, 10);
    const churnDay =
      i % 7 === 0
        ? new Date(Math.min(endDate.getTime(), createdDateObj.getTime() + 65 * 86400000)).toISOString().slice(0, 10)
        : null;
    standardEntities.push({
      id: `demo-acc-${i}`,
      tenantId: VIHANA_TENANT_ID,
      entityType: 'accounts',
      provider: 'manual',
      providerRecordId: `demo-acc-${i}`,
      sourceTimestamp: `${createdDay}T09:00:00Z`,
      currency: 'INR',
      reportingPeriod: createdDay.slice(0, 7),
      updatedAt: `${createdDay}T09:00:00Z`,
      payload: {
        account_id: `demo-acc-${i}`,
        account_name: name,
        industry,
        region,
        country: region,
        owner_name: owner,
        created_at: createdDay,
        signup_date: createdDay,
        ...(churnDay ? { churn_date: churnDay } : {}),
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  }

  // 2. 150 Leads (distributed daily across the 12-month window)
  for (let i = 1; i <= 150; i++) {
    const dayOffset = Math.floor((i / 150) * 355 + rng() * 9);
    const d = new Date(Math.min(endDate.getTime(), startDate.getTime() + dayOffset * 86400000));
    const iso = d.toISOString().slice(0, 10);
    const source = leadSources[i % leadSources.length];
    const status = leadStatuses[i % leadStatuses.length];
    const owner = owners[i % owners.length];
    const region = regions[i % regions.length];
    const cityOptions: Record<string, Array<{ state: string; city: string }>> = {
      India: [
        { state: 'Karnataka', city: 'Bengaluru' },
        { state: 'Maharashtra', city: 'Mumbai' },
        { state: 'Tamil Nadu', city: 'Chennai' },
      ],
      UAE: [
        { state: 'Dubai', city: 'Dubai' },
        { state: 'Abu Dhabi', city: 'Abu Dhabi' },
      ],
      Singapore: [
        { state: 'Central', city: 'Singapore' },
        { state: 'East', city: 'Tampines' },
      ],
      UK: [
        { state: 'England', city: 'London' },
        { state: 'Greater Manchester', city: 'Manchester' },
      ],
      USA: [
        { state: 'California', city: 'San Francisco' },
        { state: 'New York', city: 'New York' },
      ],
    };
    const geoChoices = cityOptions[region] || [{ state: region, city: region }];
    const geo = geoChoices[i % geoChoices.length];
    standardEntities.push({
      id: `demo-lead-${i}`,
      tenantId: VIHANA_TENANT_ID,
      entityType: 'leads',
      provider: 'manual',
      providerRecordId: `demo-lead-${i}`,
      sourceTimestamp: `${iso}T10:00:00Z`,
      currency: 'INR',
      reportingPeriod: `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      updatedAt: `${iso}T10:00:00Z`,
      payload: {
        lead_id: `demo-lead-${i}`,
        lead_name: `Prospect ${pad2(i)} (${segments[i % segments.length]})`,
        company: accountNames[i % accountNames.length],
        industry: segments[i % segments.length],
        lead_source: source,
        lead_status: status,
        lead_score: 45 + (i % 50),
        owner_name: owner,
        region,
        country: region,
        state: geo.state,
        city: geo.city,
        lead_created_date: iso,
        event_date: iso,
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  }

  // 3. 100 Contacts
  for (let i = 1; i <= 100; i++) {
    const d = new Date(startDate.getTime() + Math.floor((i / 100) * 350) * 86400000);
    const iso = d.toISOString().slice(0, 10);
    standardEntities.push({
      id: `demo-contact-${i}`,
      tenantId: VIHANA_TENANT_ID,
      entityType: 'contacts',
      provider: 'manual',
      providerRecordId: `demo-contact-${i}`,
      sourceTimestamp: `${iso}T10:00:00Z`,
      currency: 'INR',
      reportingPeriod: `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      updatedAt: `${iso}T10:00:00Z`,
      payload: {
        contact_id: `demo-contact-${i}`,
        lead_name: `Contact ${pad2(i)}`,
        company: accountNames[i % accountNames.length],
        owner_name: owners[i % owners.length],
        lead_source: leadSources[i % leadSources.length],
        created_at: iso,
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  }

  // 4. 50 Opportunities (Discovery, Qualified, Proposal, Negotiation, Closed Won, Closed Lost)
  const stagePool = [
    { stage: 'Discovery', status: 'open', prob: 20 },
    { stage: 'Qualified', status: 'open', prob: 40 },
    { stage: 'Proposal', status: 'open', prob: 65 },
    { stage: 'Negotiation', status: 'open', prob: 80 },
    { stage: 'Closed Won', status: 'won', prob: 100 },
    { stage: 'Closed Lost', status: 'lost', prob: 0 },
  ];
  for (let i = 1; i <= 50; i++) {
    const st = stagePool[i % stagePool.length];
    const dayOffset = Math.floor((i / 50) * 330);
    const createdDate = new Date(startDate.getTime() + dayOffset * 86400000);
    const closeDate = new Date(Math.min(endDate.getTime(), createdDate.getTime() + (20 + Math.floor(rng() * 35)) * 86400000));
    const createdIso = createdDate.toISOString().slice(0, 10);
    const closeIso = closeDate.toISOString().slice(0, 10);
    const dealValue = 25000 + Math.round(rng() * 12) * 15000;
    const owner = owners[i % owners.length];
    const region = regions[i % regions.length];
    standardEntities.push({
      id: `demo-opp-${i}`,
      tenantId: VIHANA_TENANT_ID,
      entityType: 'opportunities',
      provider: 'manual',
      providerRecordId: `demo-opp-${i}`,
      sourceTimestamp: `${createdIso}T11:00:00Z`,
      currency: 'INR',
      reportingPeriod: `${MONTH_LABELS[createdDate.getUTCMonth()]} ${createdDate.getUTCFullYear()}`,
      updatedAt: `${closeIso}T11:00:00Z`,
      payload: {
        opportunity_id: `demo-opp-${i}`,
        deal_name: `${accountNames[i % accountNames.length]} — ${products[i % products.length]}`,
        account_name: accountNames[i % accountNames.length],
        product_name: products[i % products.length],
        opportunity_stage: st.stage,
        closed_status: st.status,
        probability: st.prob,
        deal_value: dealValue,
        currency: 'INR',
        owner_name: owner,
        lead_source: leadSources[i % leadSources.length],
        region,
        country: region,
        created_at: createdIso,
        event_date: createdIso,
        closing_date: closeIso,
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  }

  // 5. 365 Daily Website Analytics Records (Genuine daily timestamps for Calendar Heatmap & Marketing charts)
  for (let dayIdx = 0; dayIdx < 365; dayIdx++) {
    const d = new Date(startDate.getTime() + dayIdx * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const weekdayFactor = d.getUTCDay() === 0 || d.getUTCDay() === 6 ? 0.72 : 1.12;
    const growthFactor = 0.8 + (dayIdx / 365) * 0.5;
    const visitors = Math.round((260 + rng() * 140) * weekdayFactor * growthFactor);
    const newVisitors = Math.round(visitors * (0.62 + rng() * 0.12));
    const returningVisitors = Math.max(0, visitors - newVisitors);
    const sessions = Math.round(visitors * (1.18 + rng() * 0.15));
    const engagedSessions = Math.round(sessions * (0.64 + rng() * 0.14));
    const pageViews = Math.round(sessions * (2.4 + rng() * 0.8));

    const ch = channels[dayIdx % channels.length];
    const orgV = ch === 'Organic' ? Math.round(visitors * 0.42) : Math.round(visitors * 0.28);
    const dirV = ch === 'Direct' ? Math.round(visitors * 0.28) : Math.round(visitors * 0.2);
    const refV = ch === 'Referral' ? Math.round(visitors * 0.18) : Math.round(visitors * 0.14);
    const socV = ch === 'Social' ? Math.round(visitors * 0.2) : Math.round(visitors * 0.16);
    const paidV = Math.max(0, visitors - (orgV + dirV + refV + socV));

    standardEntities.push({
      id: `demo-web-${iso}`,
      tenantId: VIHANA_TENANT_ID,
      entityType: 'website_analytics',
      provider: 'manual',
      providerRecordId: `demo-web-${iso}`,
      sourceTimestamp: `${iso}T00:00:00Z`,
      currency: 'INR',
      reportingPeriod: `${MONTH_LABELS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      updatedAt: `${iso}T23:59:00Z`,
      payload: {
        event_date: iso,
        visitors,
        new_visitors: newVisitors,
        returning_visitors: returningVisitors,
        sessions,
        engaged_sessions: engagedSessions,
        page_views: pageViews,
        organic_visitors: orgV,
        direct_visitors: dirV,
        referral_visitors: refV,
        social_visitors: socV,
        paid_visitors: paidV,
        channel: ch,
        source: channelSources[ch],
        landing_page: landingPages[dayIdx % landingPages.length],
        device: devices[dayIdx % devices.length],
        country: regions[dayIdx % regions.length],
        region: regions[dayIdx % regions.length],
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  }

  // 6. 12 Months of Ads & Social Campaign Performance (60 records: 12 months x 5 campaigns)
  const adCatalog = [
    { name: 'Search Intent Core', platform: 'Google Ads' },
    { name: 'B2B Retargeting', platform: 'Meta Ads' },
    { name: 'RevOps Executive ABM', platform: 'LinkedIn Ads' },
    { name: 'Product Launch Video', platform: 'TikTok Ads' },
    { name: 'Brand Demand Capture', platform: 'Google Ads' },
  ];

  // 6b. 5 Microsoft Clarity Landing Page UX Friction Entities (Demo)
  const latestYmd = endDate.toISOString().slice(0, 10);
  landingPages.forEach((lp, idx) => {
    standardEntities.push({
      id: `demo-clarity-lp-${idx + 1}`,
      userId: VIHANA_TENANT_ID,
      entityType: 'website_analytics',
      provider: 'microsoft_clarity',
      providerRecordId: `demo-clarity-lp-${idx + 1}`,
      sourceTimestamp: `${latestYmd}T00:00:00Z`,
      reportingPeriod: latestYmd.slice(0, 7),
      dataClassification: 'DEMO_DATA',
      payload: {
        clarity_report_type: 'url',
        project_id: 'demo_clarity_proj',
        reporting_window_days: 3,
        event_date: latestYmd,
        landing_page: lp,
        clarity_sessions: 380 + idx * 95,
        clarity_distinct_users: 290 + idx * 70,
        avg_scroll_depth: Number((58 + idx * 5.2).toFixed(1)),
        avg_engagement_time: Number((42 + idx * 7.5).toFixed(1)),
        rage_clicks: 4 + idx * 3,
        dead_clicks: 11 + idx * 4,
        quickback_clicks: 6 + idx * 2,
        source_provider: 'microsoft_clarity',
        data_classification: 'DEMO_DATA',
        demo_tenant: VIHANA_TENANT_ID,
      },
    });
  });

  // 7. 12 Months of Financial & Velocity Records (Jan 2026 .. Dec 2026)
  const manualHistory: any[] = [];
  const velocityHistory: any[] = [];
  const baseDateYear = endDate.getUTCFullYear();

  for (let m = 0; m < 12; m++) {
    const ym = `${baseDateYear}-${pad2(m + 1)}`;
    const eventIso = `${ym}-15`;
    const periodLabel = `${MONTH_LABELS[m]} ${baseDateYear}`;

    const totalRevenue = Math.round(620000 + m * 48000 + (rng() * 30000 - 15000));
    const targetRevenue = Math.round(totalRevenue * 1.08);
    const grossMargin = Number((52 + m * 0.9).toFixed(1));
    const marketingSpend = Math.round(70000 + m * 3500);
    const salesSpend = Math.round(145000 + m * 6000);
    const opportunities = 42 + m * 4;
    const newCustomers = 10 + Math.floor(m * 0.9);
    const winRate = Number((18 + m * 0.7).toFixed(1));
    const acv = Math.round(42000 + m * 900);
    const cycleDays = Math.max(22, 38 - m);
    const arpaMonthly = Math.round(8500 + m * 200);
    const monthlyChurn = Number(Math.max(1.6, 3.4 - m * 0.14).toFixed(1));

    manualHistory.push({
      id: `demo-manual-${ym}`,
      reportingPeriod: periodLabel,
      currency: 'INR',
      status: 'CONFIRMED',
      updatedAt: `${eventIso}T12:00:00Z`,
      createdAt: `${eventIso}T12:00:00Z`,
      dataClassification: 'DEMO_DATA',
      companyName: 'Apex Growth Solutions (Demo)',
      source: 'Demonstration Dataset (Vihaana_V)',
      metrics: {
        totalRevenue,
        targetRevenue,
        grossMargin,
        marketingSpend,
        salesSpend,
        opportunities,
        newCustomers,
        winRate,
        acv,
        cycleDays,
        arpaMonthly,
        monthlyChurn,
      },
    });

    velocityHistory.push({
      id: `demo-vel-${ym}`,
      reportingPeriod: periodLabel,
      updatedAt: `${eventIso}T12:00:00Z`,
      currentLeads: 360 + m * 20,
      currentMqls: 140 + m * 9,
      currentSqls: 60 + m * 4,
      currentOpportunities: opportunities,
      currentWins: newCustomers,
      dataClassification: 'DEMO_DATA',
    });

    for (let cIdx = 0; cIdx < adCatalog.length; cIdx++) {
      const ad = adCatalog[cIdx];
      const spend = Math.round((marketingSpend / adCatalog.length) * (0.85 + rng() * 0.3));
      const impressions = Math.round(spend * (0.65 + rng() * 0.35));
      const clicks = Math.round(impressions * (0.025 + rng() * 0.015));
      const conversions = Math.max(2, Math.round(clicks * (0.04 + rng() * 0.03)));
      const revenue = Math.round(spend * (2.4 + rng() * 1.4));
      standardEntities.push({
        id: `demo-camp-${ym}-${cIdx}`,
        tenantId: VIHANA_TENANT_ID,
        entityType: 'marketing_campaigns',
        provider: 'manual',
        providerRecordId: `demo-camp-${ym}-${cIdx}`,
        sourceTimestamp: `${eventIso}T12:00:00Z`,
        currency: 'INR',
        reportingPeriod: periodLabel,
        updatedAt: `${eventIso}T12:00:00Z`,
        payload: {
          event_date: eventIso,
          campaign_name: ad.name,
          channel: ad.platform,
          platform: ad.platform,
          spend,
          impressions,
          clicks,
          conversions,
          revenue,
          data_classification: 'DEMO_DATA',
          demo_tenant: VIHANA_TENANT_ID,
        },
      });
    }
  }

  const nowIso = new Date().toISOString();
  const latestManual = manualHistory[manualHistory.length - 1];
  const latestRev = latestManual?.metrics?.totalRevenue ?? 0;
  const oppsList = standardEntities.filter((e) => e.entityType === 'opportunities');
  const stageDist: Record<string, number> = {};
  let openPipeVal = 0;
  let wonCount = 0;
  for (const o of oppsList) {
    const st = String(o.payload?.opportunity_stage || 'Open');
    stageDist[st] = (stageDist[st] || 0) + 1;
    if (o.payload?.closed_status === 'won') wonCount++;
    else if (o.payload?.closed_status !== 'lost') openPipeVal += Number(o.payload?.deal_value || 0);
  }

  return {
    tenantId: VIHANA_TENANT_ID,
    datasetVersion: VIHANA_DEMO_DATASET_VERSION,
    seed,
    generatedAt: nowIso,
    currency: 'INR',
    counts: {
      leads: 150,
      contacts: 100,
      opportunities: 50,
      accounts: 30,
      dailyTraffic: 365,
      campaigns: 12 * adCatalog.length,
      monthlyFinancials: 12,
    },
    dataQuality: {
      completenessPct: 100,
      connectedSources: ['DEMO DATA — ILLUSTRATIVE ONLY (Vihaana_V Synthetic Dataset)'],
      updatedAt: nowIso,
      missingFields: [],
    },
    recentExecutions: [
      { id: 'demo-exec-1', tool_name: 'Revenue Calculator (Demo)', created_at: nowIso, status: 'COMPLETED', data_classification: 'DEMO_DATA', summary: `Recognized Revenue: INR ${latestRev.toLocaleString()}` },
      { id: 'demo-exec-2', tool_name: 'CAC vs LTV Diagnostic (Demo)', created_at: nowIso, status: 'COMPLETED', data_classification: 'DEMO_DATA', summary: 'Unit economics healthy (>3:1 LTV:CAC)' },
      { id: 'demo-exec-3', tool_name: 'AAARRR Growth Funnel (Demo)', created_at: nowIso, status: 'COMPLETED', data_classification: 'DEMO_DATA', summary: '6-stage lifecycle populated from synthetic dataset' },
      { id: 'demo-exec-4', tool_name: 'Sales Velocity Diagnostic (Demo)', created_at: nowIso, status: 'COMPLETED', data_classification: 'DEMO_DATA', summary: 'Computed from 50 synthetic opportunities' },
    ],
    demoSyncHistory: [
      { id: 'demo-sync-1', source: 'Synthetic CRM Dataset (Demo)', module: 'Leads, Contacts, Accounts, Deals', status: 'DEMO_ACTIVE', recordsImported: 330, syncedAt: nowIso },
      { id: 'demo-sync-2', source: 'Synthetic Website Traffic (Demo)', module: 'Daily Visitors, Sessions, Landing Pages', status: 'DEMO_ACTIVE', recordsImported: 365, syncedAt: nowIso },
      { id: 'demo-sync-3', source: 'Synthetic Ads & Social (Demo)', module: 'Google, Meta, LinkedIn, TikTok Campaigns', status: 'DEMO_ACTIVE', recordsImported: 60, syncedAt: nowIso },
      { id: 'demo-sync-4', source: 'Synthetic Financial Ledger (Demo)', module: '12-Month Revenue, Margin, Spend, Targets', status: 'DEMO_ACTIVE', recordsImported: 12, syncedAt: nowIso },
    ],
    documentExtractions: [
      { id: 'demo-doc-1', filename: 'Apex_Growth_FY2026_Revenue_Summary_DEMO.xlsx', extraction_status: 'CONFIRMED', created_at: nowIso, data_classification: 'DEMO_DATA', extracted_metrics: { totalRevenue: latestRev, grossMargin: latestManual?.metrics?.grossMargin } },
      { id: 'demo-doc-2', filename: 'Apex_Growth_CRM_Pipeline_Snapshot_DEMO.csv', extraction_status: 'CONFIRMED', created_at: nowIso, data_classification: 'DEMO_DATA', extracted_metrics: { opportunities: 50, openPipelineValue: openPipeVal } },
    ],
    reports: [
      { id: 'demo-rep-1', title: 'Executive Revenue Intelligence Brief (DEMO DATA — ILLUSTRATIVE ONLY)', reporting_period: latestManual?.reportingPeriod || 'December 2026', created_at: nowIso, data_classification: 'DEMO_DATA', summary: `Illustrative demo brief for Vihaana_V: Revenue INR ${latestRev.toLocaleString()}, Open Pipeline INR ${openPipeVal.toLocaleString()}, ${wonCount} Closed Won deals.` },
      { id: 'demo-rep-2', title: 'AAARRR & Demand Conversion Audit (DEMO DATA — ILLUSTRATIVE ONLY)', reporting_period: 'Full Year 2026', created_at: nowIso, data_classification: 'DEMO_DATA', summary: 'Illustrative 12-month funnel and acquisition channel analysis (150 leads, 365 daily traffic logs).' },
    ],
    demoRevenueIntelligence: {
      reportingPeriod: latestManual?.reportingPeriod || 'December 2026',
      dataClassification: 'DEMO_DATA',
      marketingDemand: { spend: latestManual?.metrics?.marketingSpend ?? 0, campaigns: 60 },
      leadManagement: { totalLeads: 150, qualifiedLeads: 65, qualificationRate: 43.3 },
      salesPipeline: { openOpportunities: oppsList.length - wonCount, openPipelineValue: openPipeVal },
      dealConversion: { wonDeals: wonCount, winRate: latestManual?.metrics?.winRate ?? 25 },
      revenueGeneration: { recognizedRevenue: latestRev, grossMarginPct: latestManual?.metrics?.grossMargin ?? 60 },
      retentionRenewal: { retentionPct: 100 - (latestManual?.metrics?.monthlyChurn ?? 2), monthlyChurnPct: latestManual?.metrics?.monthlyChurn ?? 2 },
      stageDistribution: stageDist,
    },
    manualHistory,
    velocityHistory,
    standardEntities,
  };
}
