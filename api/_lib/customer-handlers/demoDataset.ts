export interface ManualPeriodRecord {
  id?: string;
  reportingPeriod: string;
  currency: string;
  metrics: Record<string, number>;
  status: string;
  updatedAt: string;
  createdAt?: string;
  dataClassification?: 'ACTUAL_DATA' | 'DEMO_DATA';
  companyName?: string;
  source?: string;
}

export const APEX_DEMO_COMPANY = 'Apex Growth Solutions';
export const VIHANA_DEMO_TENANT_ID = 'Vihaana_V';

export function isVihanaDemoAccount(tenantId: string): boolean {
  return (tenantId || '').trim() === VIHANA_DEMO_TENANT_ID;
}

export const APEX_DEMO_RECORDS: Array<{
  reportingPeriod: string;
  currency: string;
  metrics: Record<string, number>;
}> = [
  {
    reportingPeriod: 'October 2026',
    currency: 'INR',
    metrics: {
      totalRevenue: 800000,
      grossMargin: 55,
      marketingSpend: 80000,
      salesSpend: 180000,
      opportunities: 65,
      newCustomers: 13,
      winRate: 20,
      acv: 45000,
      cycleDays: 35,
      arpaMonthly: 9000,
      monthlyChurn: 3,
    },
  },
  {
    reportingPeriod: 'November 2026',
    currency: 'INR',
    metrics: {
      totalRevenue: 1000000,
      grossMargin: 60,
      marketingSpend: 100000,
      salesSpend: 200000,
      opportunities: 80,
      newCustomers: 20,
      winRate: 25,
      acv: 50000,
      cycleDays: 30,
      arpaMonthly: 10000,
      monthlyChurn: 2,
    },
  },
];

const MONTH_INDEX: Record<string, number> = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

export function parseReportingPeriodSortKey(period: string): number {
  const clean = (period || '').trim().toLowerCase();
  const monthYear = clean.match(/^([a-z]+)\s+(\d{4})$/);
  if (monthYear && MONTH_INDEX[monthYear[1]]) {
    return Number(monthYear[2]) * 100 + MONTH_INDEX[monthYear[1]];
  }
  const quarterYear = clean.match(/^q([1-4])\s+(\d{4})$/);
  if (quarterYear) {
    return Number(quarterYear[2]) * 100 + Number(quarterYear[1]) * 3;
  }
  const fyYear = clean.match(/^fy\s+(\d{4})$/);
  if (fyYear) {
    return Number(fyYear[1]) * 100 + 12;
  }
  const isoYm = clean.match(/^(\d{4})-(\d{2})$/);
  if (isoYm) {
    return Number(isoYm[1]) * 100 + Number(isoYm[2]);
  }
  return 0;
}

export function sortManualHistoryChronologically(records: ManualPeriodRecord[]): ManualPeriodRecord[] {
  return [...records].sort((a, b) => {
    const ka = parseReportingPeriodSortKey(a.reportingPeriod);
    const kb = parseReportingPeriodSortKey(b.reportingPeriod);
    if (ka !== 0 && kb !== 0 && ka !== kb) return ka - kb;
    const ta = new Date(a.createdAt || a.updatedAt || 0).getTime();
    const tb = new Date(b.createdAt || b.updatedAt || 0).getTime();
    return ta - tb;
  });
}

function createVihanaRng(seed: number) {
  let a = seed >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/**
 * Deterministic, server-safe, read-only synthetic Vihana demo entities for Demand Discovery.
 * Strictly isolated: returns null for any tenantId !== 'Vihaana_V'.
 * Never writes to Supabase.
 */
export function buildVihanaDemoAgentEntities(
  tenantId: string,
  referenceDateIso = new Date().toISOString().slice(0, 10),
  seed = 20261215
): { accounts: any[]; opportunities: any[] } | null {
  if (!isVihanaDemoAccount(tenantId)) {
    return null;
  }

  const rng = createVihanaRng(seed);
  const segments = ['SaaS', 'FinTech', 'Manufacturing', 'Healthcare', 'E-Commerce'];
  const regions = ['India', 'UAE', 'Singapore', 'UK', 'USA'];
  const products = ['Revenue Intelligence Suite', 'Demand Engine', 'Analytics Pro'];
  const techStacks = [
    ['Salesforce', 'Snowflake'],
    ['HubSpot', 'AWS'],
    ['Zoho CRM', 'BigQuery'],
  ];
  const painThemes = [
    ['Manual RevOps overhead'],
    ['Margin pressure', 'Pipeline visibility gap'],
    ['High CAC payback'],
  ];
  const lossReasons: Array<string | null> = [
    'Timing / Q1 budget freeze',
    'Postponed due to internal bandwidth',
    'Selected incumbent competitor',
    null,
  ];
  const stagePool: Array<{ stage: string; status: 'open' | 'won' | 'lost'; prob: number }> = [
    { stage: 'Discovery', status: 'open', prob: 20 },
    { stage: 'Qualified', status: 'open', prob: 40 },
    { stage: 'Proposal', status: 'open', prob: 65 },
    { stage: 'Negotiation', status: 'open', prob: 80 },
    { stage: 'Closed Won', status: 'won', prob: 100 },
    { stage: 'Closed Lost', status: 'lost', prob: 0 },
  ];

  const endDate = new Date(`${referenceDateIso}T00:00:00Z`);
  const startDate = new Date(endDate.getTime() - 364 * 86400000);

  const accountNames: string[] = [];
  const accounts: any[] = [];
  for (let i = 1; i <= 30; i++) {
    const name = `Demo Account ${pad2(i)}`;
    accountNames.push(name);
    const region = regions[i % regions.length];
    const industry = segments[i % segments.length];
    const createdDay = new Date(startDate.getTime() + Math.floor(rng() * 300) * 86400000).toISOString().slice(0, 10);

    // Keep some optional fields null on subset of accounts so missing data & dataGaps remain honest
    const hasTech = i % 3 !== 0;
    const hasPain = i % 2 === 1;
    const hasMargin = i % 4 !== 0;

    accounts.push({
      id: `demo-acc-${i}`,
      tenantId: VIHANA_DEMO_TENANT_ID,
      entityType: 'accounts' as const,
      provider: 'manual' as const,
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
        tech_stack: hasTech ? techStacks[i % techStacks.length] : null,
        pain_points: hasPain ? painThemes[i % painThemes.length] : null,
        gross_margin: hasMargin ? 68 + (i % 15) : null,
        created_at: createdDay,
        dataClassification: 'DEMO_DATA',
        is_demo: true,
      },
    });
  }

  const opportunities: any[] = [];
  for (let i = 1; i <= 50; i++) {
    const st = stagePool[i % stagePool.length];
    const dayOffset = Math.floor((i / 50) * 330);
    const createdDate = new Date(startDate.getTime() + dayOffset * 86400000);
    const closeDate = new Date(
      Math.min(endDate.getTime(), createdDate.getTime() + (20 + Math.floor(rng() * 35)) * 86400000)
    );
    const createdIso = createdDate.toISOString().slice(0, 10);
    const closeIso = closeDate.toISOString().slice(0, 10);
    const dealValue = 25000 + Math.round(rng() * 12) * 15000;
    const accIdx = i % accountNames.length;
    const region = regions[i % regions.length];
    const industry = segments[i % segments.length];
    const lossReason = st.status === 'lost' ? lossReasons[i % lossReasons.length] : null;

    opportunities.push({
      id: `demo-opp-${i}`,
      tenantId: VIHANA_DEMO_TENANT_ID,
      entityType: 'opportunities' as const,
      provider: 'manual' as const,
      providerRecordId: `demo-opp-${i}`,
      sourceTimestamp: `${createdIso}T11:00:00Z`,
      currency: 'INR',
      reportingPeriod: createdIso.slice(0, 7),
      updatedAt: `${closeIso}T11:00:00Z`,
      payload: {
        account_id: `demo-acc-${accIdx + 1}`,
        opportunity_id: `demo-opp-${i}`,
        deal_name: `${accountNames[accIdx]} — ${products[i % products.length]}`,
        account_name: accountNames[accIdx],
        industry,
        region,
        country: region,
        opportunity_stage: st.stage,
        closed_status: st.status,
        loss_reason: lossReason,
        deal_value: dealValue,
        gross_margin: st.status === 'won' ? 72 + (i % 12) : null,
        currency: 'INR',
        created_at: `${createdIso}T11:00:00Z`,
        last_activity_at: `${closeIso}T11:00:00Z`,
        actual_close_date: st.status !== 'open' ? closeIso : null,
        dataClassification: 'DEMO_DATA',
        is_demo: true,
      },
    });
  }

  return { accounts, opportunities };
}
