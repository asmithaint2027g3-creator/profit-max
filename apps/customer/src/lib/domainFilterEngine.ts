import { computeExecutiveOverviewState, ExecutiveAnalyticsOutput } from './executiveAnalyticsEngine';
import {
  DEFAULT_REPORTING_FILTER,
  ReportingPeriodFilterState,
  ResolvedDateWindow,
  resolveRecordBounds,
  resolveReportingWindow,
} from './reportingPeriod';

export interface SharedDomainFilters {
  dateFilter: ReportingPeriodFilterState;
  dataSource: string; // 'all' | provider
  currency: string;
  region: string;
  // CRM filters
  salesOwner: string;
  leadSource: string;
  dealStage: string;
  dealStatus: string;
  product: string;
  // Marketing filters
  trafficSource: string;
  landingPage: string;
  device: string;
  country: string;
  // Ads & Social filters
  platform: string;
  campaign: string;
}

export const DEFAULT_SHARED_DOMAIN_FILTERS: SharedDomainFilters = {
  dateFilter: DEFAULT_REPORTING_FILTER,
  dataSource: 'all',
  currency: 'USD',
  region: 'all',
  salesOwner: 'all',
  leadSource: 'all',
  dealStage: 'all',
  dealStatus: 'all',
  product: 'all',
  trafficSource: 'all',
  landingPage: 'all',
  device: 'all',
  country: 'all',
  platform: 'all',
  campaign: 'all',
};

export interface CrmIntelligenceMetrics {
  totalLeads: number | null;
  qualifiedLeads: number | null;
  leadConversionRate: number | null;
  openOpportunities: number | null;
  openPipelineValue: number | null;
  wonDeals: number | null;
  lostDeals: number | null;
  winRate: number | null;
  lossRate: number | null;
  avgDealValue: number | null;
  avgSalesCycle: number | null;
  salesVelocity: number | null; // (Opportunities * Avg Deal Value * (Win Rate / 100)) / Avg Sales Cycle
  pipelineCoverage: number | null;
  stageDistribution: Array<{ name: string; count: number; value: number }>;
  leadSourcePerformance: Array<{ source: string; leads: number; value: number }>;
  salespersonPerformance: Array<{ owner: string; deals: number; value: number; won: number }>;
  dealAgingRows: Array<{
    id: string;
    name: string;
    owner: string;
    stage: string;
    value: number | null;
    daysOpen: number | null;
    stalled: boolean;
  }>;
}

export interface DomainFilterEvaluation {
  resolvedWindow: ResolvedDateWindow;
  analytics: ExecutiveAnalyticsOutput;
  crm: CrmIntelligenceMetrics;
  matchingEntities: any[];
  options: {
    dataSources: string[];
    regions: string[];
    salesOwners: string[];
    leadSources: string[];
    dealStages: string[];
    products: string[];
    landingPages: string[];
    devices: string[];
    campaigns: string[];
  };
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function uniq(vals: Array<unknown>): string[] {
  const set = new Set<string>();
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) set.add(v.trim());
  }
  return Array.from(set).sort();
}

export function evaluateDomainIntelligence(params: {
  manualHistory: any[];
  velocityHistory: any[];
  standardEntities: any[];
  filters: SharedDomainFilters;
  domain: 'crm' | 'marketing' | 'ads' | 'customer' | 'revenue' | 'insights';
  now?: Date;
}): DomainFilterEvaluation {
  const { manualHistory, velocityHistory, standardEntities, filters, domain, now } = params;
  const resolvedWindow = resolveReportingWindow(filters.dateFilter, now);
  const activeEntities = (standardEntities || []).filter((e) => e?.payload?.is_deleted !== true);

  const options = {
    dataSources: uniq(activeEntities.map((e) => e.provider)),
    regions: uniq(activeEntities.map((e) => e.payload?.country || e.payload?.region)),
    salesOwners: uniq(activeEntities.map((e) => e.payload?.owner_name || e.payload?.salesperson)),
    leadSources: uniq(activeEntities.map((e) => e.payload?.lead_source)),
    dealStages: uniq(activeEntities.map((e) => e.payload?.opportunity_stage || e.payload?.lead_status)),
    products: uniq(activeEntities.map((e) => e.payload?.product_name)),
    landingPages: uniq(activeEntities.map((e) => e.payload?.landing_page)),
    devices: uniq(activeEntities.map((e) => e.payload?.device)),
    campaigns: uniq(activeEntities.map((e) => e.payload?.campaign_name)),
  };

  // Apply global + domain-scoped filters without mutating unrelated records
  const filteredEntities = activeEntities.filter((e) => {
    const p = e.payload || {};
    if (filters.dataSource !== 'all' && e.provider !== filters.dataSource) return false;
    if (filters.region !== 'all' && (p.country || p.region) !== filters.region) return false;

    if (domain === 'crm' && (e.entityType === 'leads' || e.entityType === 'opportunities' || e.entityType === 'contacts')) {
      if (filters.salesOwner !== 'all' && (p.owner_name || p.salesperson) !== filters.salesOwner) return false;
      if (filters.leadSource !== 'all' && p.lead_source !== filters.leadSource) return false;
      if (filters.dealStage !== 'all' && (p.opportunity_stage || p.lead_status) !== filters.dealStage) return false;
      if (filters.dealStatus !== 'all' && p.closed_status !== filters.dealStatus) return false;
      if (filters.product !== 'all' && p.product_name !== filters.product) return false;
    }

    if (domain === 'marketing' && e.entityType === 'website_analytics') {
      if (filters.landingPage !== 'all' && p.landing_page !== filters.landingPage) return false;
      if (filters.device !== 'all' && p.device !== filters.device) return false;
      if (filters.country !== 'all' && (p.country || p.region) !== filters.country) return false;
      if (filters.trafficSource !== 'all') {
        const keyMap: Record<string, string> = {
          organic: 'organic_visitors',
          direct: 'direct_visitors',
          referral: 'referral_visitors',
          social: 'social_visitors',
          paid: 'paid_visitors',
        };
        const col = keyMap[filters.trafficSource];
        if (col && !(numOrNull(p[col]) && Number(p[col]) > 0)) return false;
      }
    }

    if (domain === 'ads' && e.entityType === 'marketing_campaigns') {
      if (filters.platform !== 'all' && (p.channel || p.platform) !== filters.platform) return false;
      if (filters.campaign !== 'all' && p.campaign_name !== filters.campaign) return false;
    }

    return true;
  });

  const filteredManual =
    filters.dataSource === 'all' || filters.dataSource === 'manual' ? manualHistory : [];
  const filteredVelocity =
    filters.dataSource === 'all' || filters.dataSource === 'manual' ? velocityHistory : [];

  const analytics = computeExecutiveOverviewState({
    manualHistory: filteredManual,
    velocityHistory: filteredVelocity,
    standardEntities: filteredEntities,
    resolvedWindow,
    currency: filters.currency,
  });

  // Filter entities inside active date window for CRM metrics & drill-down
  const matchingEntities = filteredEntities.filter((e) => {
    const p = e.payload || {};
    const raw = p.event_date || p.lead_created_date || p.closing_date || e.sourceTimestamp || e.updatedAt || null;
    const iso =
      typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)
        ? raw.slice(0, 10)
        : resolveRecordBounds(e.reportingPeriod, raw)?.end || null;
    if (!resolvedWindow.startDate && !resolvedWindow.endDate) return true;
    if (!iso) return false;
    if (resolvedWindow.startDate && iso < resolvedWindow.startDate) return false;
    if (resolvedWindow.endDate && iso > resolvedWindow.endDate) return false;
    return true;
  });

  const leadRows = matchingEntities.filter((e) => e.entityType === 'leads');
  const oppRows = matchingEntities.filter((e) => e.entityType === 'opportunities');
  const allCrmRows = [...leadRows, ...oppRows];

  const totalLeads =
    leadRows.length > 0 ? leadRows.length : analytics.current.newLeads;
  const qualifiedLeads =
    leadRows.filter((r) => /qualif|sql|mql/i.test(String(r.payload?.lead_status || ''))).length ||
    (filteredVelocity.length > 0 ? numOrNull(filteredVelocity[filteredVelocity.length - 1]?.currentSqls) : null);

  const leadConversionRate =
    totalLeads !== null && totalLeads > 0 && qualifiedLeads !== null
      ? Number(((qualifiedLeads / totalLeads) * 100).toFixed(1))
      : null;

  const openOppsList = oppRows.filter((r) => r.payload?.closed_status !== 'won' && r.payload?.closed_status !== 'lost');
  const wonOppsList = oppRows.filter((r) => r.payload?.closed_status === 'won');
  const lostOppsList = oppRows.filter((r) => r.payload?.closed_status === 'lost');

  const openOpportunities =
    openOppsList.length > 0 ? openOppsList.length : analytics.snapshot.opportunities;
  const openPipelineValue =
    openOppsList.some((r) => numOrNull(r.payload?.deal_value) !== null)
      ? Math.round(openOppsList.reduce((acc, r) => acc + (numOrNull(r.payload?.deal_value) ?? 0), 0))
      : analytics.snapshot.pipelineValue;

  const wonDeals = wonOppsList.length > 0 ? wonOppsList.length : analytics.current.newCustomers;
  const lostDeals = lostOppsList.length > 0 ? lostOppsList.length : null;
  const closedTotal = wonOppsList.length + lostOppsList.length;
  const winRate =
    closedTotal > 0 ? Number(((wonOppsList.length / closedTotal) * 100).toFixed(1)) : analytics.cohort.winRate;
  const lossRate = winRate !== null ? Number((100 - winRate).toFixed(1)) : null;

  const dealValues = allCrmRows.map((r) => numOrNull(r.payload?.deal_value)).filter((v): v is number => v !== null);
  const avgDealValue =
    dealValues.length > 0
      ? Math.round(dealValues.reduce((a, b) => a + b, 0) / dealValues.length)
      : numOrNull(filteredManual[filteredManual.length - 1]?.metrics?.acv);

  const avgSalesCycle = numOrNull(filteredManual[filteredManual.length - 1]?.metrics?.cycleDays);

  // Exact formula: (Opportunities * Average Deal Value * (Win Rate / 100)) / Average Sales Cycle
  const salesVelocity =
    openOpportunities !== null &&
    avgDealValue !== null &&
    winRate !== null &&
    avgSalesCycle !== null &&
    avgSalesCycle > 0
      ? Number(((openOpportunities * avgDealValue * (winRate / 100)) / avgSalesCycle).toFixed(2))
      : null;

  const stageMap = new Map<string, { name: string; count: number; value: number }>();
  const sourceMap = new Map<string, { source: string; leads: number; value: number }>();
  const ownerMap = new Map<string, { owner: string; deals: number; value: number; won: number }>();

  const refEndMs = resolvedWindow.endDate ? new Date(`${resolvedWindow.endDate}T00:00:00Z`).getTime() : Date.now();
  const dealAgingRows: CrmIntelligenceMetrics['dealAgingRows'] = [];

  for (const r of allCrmRows) {
    const p = r.payload || {};
    const stage = String(p.opportunity_stage || p.lead_status || '').trim();
    const val = numOrNull(p.deal_value) ?? 0;
    if (stage) {
      const cur = stageMap.get(stage) || { name: stage, count: 0, value: 0 };
      cur.count++;
      cur.value += val;
      stageMap.set(stage, cur);
    }
    if (p.lead_source) {
      const src = String(p.lead_source).trim();
      const cur = sourceMap.get(src) || { source: src, leads: 0, value: 0 };
      cur.leads++;
      cur.value += val;
      sourceMap.set(src, cur);
    }
    const owner = String(p.owner_name || p.salesperson || '').trim();
    if (owner) {
      const cur = ownerMap.get(owner) || { owner, deals: 0, value: 0, won: 0 };
      cur.deals++;
      cur.value += val;
      if (p.closed_status === 'won') cur.won++;
      ownerMap.set(owner, cur);
    }
    if (p.closed_status !== 'won' && p.closed_status !== 'lost') {
      const created = p.created_at || p.lead_created_date || p.event_date || r.sourceTimestamp;
      const cMs = created ? new Date(created).getTime() : NaN;
      const daysOpen = Number.isFinite(cMs) ? Math.max(0, Math.round((refEndMs - cMs) / 86400000)) : null;
      dealAgingRows.push({
        id: r.providerRecordId,
        name: String(p.deal_name || p.lead_name || p.source_metadata?.name || p.account_name || r.providerRecordId),
        owner: owner || 'Unassigned',
        stage: stage || 'Open',
        value: numOrNull(p.deal_value),
        daysOpen,
        stalled: daysOpen !== null && daysOpen > 30,
      });
    }
  }

  return {
    resolvedWindow,
    analytics,
    crm: {
      totalLeads,
      qualifiedLeads,
      leadConversionRate,
      openOpportunities,
      openPipelineValue,
      wonDeals,
      lostDeals,
      winRate,
      lossRate,
      avgDealValue,
      avgSalesCycle,
      salesVelocity,
      pipelineCoverage: analytics.snapshot.pipelineCoverage,
      stageDistribution: Array.from(stageMap.values()),
      leadSourcePerformance: Array.from(sourceMap.values()),
      salespersonPerformance: Array.from(ownerMap.values()),
      dealAgingRows: [...dealAgingRows]
        .sort((a, b) => (b.value !== null ? 1 : 0) - (a.value !== null ? 1 : 0) || (b.daysOpen ?? 0) - (a.daysOpen ?? 0))
        .slice(0, 50),
    },
    matchingEntities,
    options,
  };
}
