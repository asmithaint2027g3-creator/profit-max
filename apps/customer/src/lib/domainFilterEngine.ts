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
  // CRM & Geo filters
  salesOwner: string;
  team: string;
  leadSource: string;
  leadStatus: string;
  dealStage: string;
  dealStatus: string;
  product: string;
  industry: string;
  state: string;
  city: string;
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
  team: 'all',
  leadSource: 'all',
  leadStatus: 'all',
  dealStage: 'all',
  dealStatus: 'all',
  product: 'all',
  industry: 'all',
  state: 'all',
  city: 'all',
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
  attributedWonRevenue: number | null;
  revenuePerLead: number | null;
  responseTime: {
    avgHours: number | null;
    medianHours: number | null;
    withinSlaPct: number | null;
    leadsWithResponse: number;
    leadsWithoutResponse: number;
    byOwner: Array<{ owner: string; avgHours: number; count: number; matchIds: string[] }>;
    bySource: Array<{ source: string; avgHours: number; count: number; matchIds: string[] }>;
    distribution: Array<{ bucket: string; count: number; matchIds: string[] }>;
  };
  followUpSla: {
    dueCount: number | null;
    overdueCount: number | null;
    completedCount: number | null;
    missedCount: number | null;
    completionRatePct: number | null;
    avgCompletionHours: number | null;
    leadsWithoutFollowUp: number | null;
    byOwner: Array<{ owner: string; due: number; completed: number; overdue: number; completionPct: number | null; matchIds: string[] }>;
  };
  qualification: {
    qualifiedCount: number | null;
    disqualifiedCount: number | null;
    eligibleCount: number;
    qualificationRatePct: number | null;
    disqualificationRatePct: number | null;
    disqualificationReasons: Array<{ reason: string; count: number; matchIds: string[] }>;
  };
  stageHistory: {
    hasStageHistory: boolean;
    avgTimeByStage: Array<{ stage: string; avgDays: number; count: number }>;
    closeDateSlippageCount: number | null;
    avgSlippageDays: number | null;
  };
  lossAnalysis: {
    lostCount: number | null;
    lostValue: number | null;
    lossReasons: Array<{ reason: string; count: number; value: number; matchIds: string[] }>;
  };
  geoBreakdown: Array<{
    region: string;
    country: string;
    state: string;
    city: string;
    leads: number;
    qualified: number;
    disqualified: number;
    wonDeals: number;
    wonRevenue: number;
    matchIds: string[];
  }>;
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
    countries: string[];
    states: string[];
    cities: string[];
    salesOwners: string[];
    teams: string[];
    leadSources: string[];
    leadStatuses: string[];
    dealStages: string[];
    products: string[];
    industries: string[];
    landingPages: string[];
    devices: string[];
    platforms: string[];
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
    countries: uniq(activeEntities.map((e) => e.payload?.country)),
    states: uniq(activeEntities.map((e) => e.payload?.state)),
    cities: uniq(activeEntities.map((e) => e.payload?.city)),
    salesOwners: uniq(activeEntities.map((e) => e.payload?.owner_name || e.payload?.salesperson)),
    teams: uniq(activeEntities.map((e) => e.payload?.team || e.payload?.team_name)),
    leadSources: uniq(activeEntities.map((e) => e.payload?.lead_source)),
    leadStatuses: uniq(activeEntities.map((e) => e.payload?.lead_status)),
    dealStages: uniq(activeEntities.map((e) => e.payload?.opportunity_stage || e.payload?.lead_status)),
    products: uniq(activeEntities.map((e) => e.payload?.product_name)),
    industries: uniq(activeEntities.map((e) => e.payload?.industry)),
    landingPages: uniq(activeEntities.map((e) => e.payload?.landing_page)),
    devices: uniq(activeEntities.map((e) => e.payload?.device)),
    platforms: uniq(activeEntities.map((e) => e.payload?.platform || e.payload?.channel)),
    campaigns: uniq(activeEntities.map((e) => e.payload?.campaign_name)),
  };

  // Apply global + domain-scoped filters without mutating unrelated records
  const filteredEntities = activeEntities.filter((e) => {
    const p = e.payload || {};
    if (filters.dataSource !== 'all' && e.provider !== filters.dataSource) return false;
    if (filters.region !== 'all' && (p.country || p.region) !== filters.region) return false;
    if (filters.country && filters.country !== 'all' && (p.country || p.region) !== filters.country) return false;
    if (filters.state && filters.state !== 'all' && p.state !== filters.state) return false;
    if (filters.city && filters.city !== 'all' && p.city !== filters.city) return false;
    if (filters.industry && filters.industry !== 'all' && p.industry !== filters.industry) return false;

    if (domain === 'crm' && (e.entityType === 'leads' || e.entityType === 'opportunities' || e.entityType === 'contacts' || e.entityType === 'activities')) {
      if (filters.salesOwner !== 'all' && (p.owner_name || p.salesperson) !== filters.salesOwner) return false;
      if (filters.team && filters.team !== 'all' && (p.team || p.team_name) !== filters.team) return false;
      if (filters.leadSource !== 'all' && p.lead_source !== filters.leadSource) return false;
      if (filters.leadStatus && filters.leadStatus !== 'all' && e.entityType === 'leads' && p.lead_status !== filters.leadStatus) return false;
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
  const geoMap = new Map<
    string,
    {
      region: string;
      country: string;
      state: string;
      city: string;
      leads: number;
      qualified: number;
      disqualified: number;
      wonDeals: number;
      wonRevenue: number;
      matchIds: string[];
    }
  >();
  let attributedWonSum = 0;
  let hasWonRevenue = false;

  // Response time, qualification, follow-up SLA, stage history, loss analysis accumulators
  const responseHoursList: number[] = [];
  let leadsWithoutResponse = 0;
  const respByOwner = new Map<string, { sum: number; count: number; matchIds: string[] }>();
  const respBySource = new Map<string, { sum: number; count: number; matchIds: string[] }>();
  const respBuckets: Record<string, { count: number; matchIds: string[] }> = {
    '< 1h': { count: 0, matchIds: [] },
    '1-4h': { count: 0, matchIds: [] },
    '4-24h': { count: 0, matchIds: [] },
    '> 24h': { count: 0, matchIds: [] },
  };
  let disqCount = 0;
  let eligibleLeadCount = 0;
  const disqReasonMap = new Map<string, { count: number; matchIds: string[] }>();
  const lossReasonMap = new Map<string, { count: number; value: number; matchIds: string[] }>();
  let lostValSum = 0;
  const stageDurationMap = new Map<string, { sumDays: number; count: number }>();
  let slippageCount = 0;
  let slippageDaysSum = 0;
  let slippageEvaluated = 0;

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
    if (p.closed_status === 'won' && val > 0) {
      attributedWonSum += val;
      hasWonRevenue = true;
    }
    if (p.closed_status === 'lost') {
      lostValSum += val;
      const reason = String(p.loss_reason || p.competitor_name || 'Unspecified').trim();
      const lr = lossReasonMap.get(reason) || { count: 0, value: 0, matchIds: [] };
      lr.count++;
      lr.value += val;
      lr.matchIds.push(r.providerRecordId);
      lossReasonMap.set(reason, lr);
    }
    if (r.entityType === 'leads') {
      const stLower = String(p.lead_status || '').trim().toLowerCase();
      if (stLower && stLower !== 'unknown') {
        eligibleLeadCount++;
      }
      if (stLower.includes('disqualif') || stLower === 'unqualified') {
        disqCount++;
        if (p.disqualification_reason) {
          const drKey = String(p.disqualification_reason).trim();
          const cur = disqReasonMap.get(drKey) || { count: 0, matchIds: [] };
          cur.count++;
          cur.matchIds.push(r.providerRecordId);
          disqReasonMap.set(drKey, cur);
        }
      }
      const createdTs = p.created_at || p.lead_created_date;
      const firstContactTs = p.first_contacted_at || p.first_contact_at;
      const cMs = createdTs ? new Date(createdTs).getTime() : NaN;
      const fMs = firstContactTs ? new Date(firstContactTs).getTime() : NaN;
      if (Number.isFinite(cMs) && Number.isFinite(fMs) && fMs >= cMs) {
        const hrs = (fMs - cMs) / 3600000;
        responseHoursList.push(hrs);
        const oKey = String(p.owner_name || p.salesperson || 'Unassigned').trim();
        const ro = respByOwner.get(oKey) || { sum: 0, count: 0, matchIds: [] };
        ro.sum += hrs;
        ro.count++;
        ro.matchIds.push(r.providerRecordId);
        respByOwner.set(oKey, ro);
        const sKey = String(p.lead_source || 'Direct').trim();
        const rs = respBySource.get(sKey) || { sum: 0, count: 0, matchIds: [] };
        rs.sum += hrs;
        rs.count++;
        rs.matchIds.push(r.providerRecordId);
        respBySource.set(sKey, rs);
        const bName = hrs < 1 ? '< 1h' : hrs < 4 ? '1-4h' : hrs <= 24 ? '4-24h' : '> 24h';
        respBuckets[bName].count++;
        respBuckets[bName].matchIds.push(r.providerRecordId);
      } else {
        leadsWithoutResponse++;
      }
    }
    if (r.entityType === 'opportunities') {
      if (Array.isArray(p.stage_history)) {
        for (const ev of p.stage_history) {
          const stName = String(ev?.stage || '').trim();
          const enMs = ev?.stage_entered_at ? new Date(ev.stage_entered_at).getTime() : NaN;
          const exMs = ev?.stage_exited_at ? new Date(ev.stage_exited_at).getTime() : NaN;
          if (stName && Number.isFinite(enMs) && Number.isFinite(exMs) && exMs >= enMs) {
            const d = (exMs - enMs) / 86400000;
            const cur = stageDurationMap.get(stName) || { sumDays: 0, count: 0 };
            cur.sumDays += d;
            cur.count++;
            stageDurationMap.set(stName, cur);
          }
        }
      } else if (p.stage_entered_at && p.stage_exited_at && p.opportunity_stage) {
        const enMs = new Date(p.stage_entered_at).getTime();
        const exMs = new Date(p.stage_exited_at).getTime();
        if (Number.isFinite(enMs) && Number.isFinite(exMs) && exMs >= enMs) {
          const stName = String(p.opportunity_stage).trim();
          const cur = stageDurationMap.get(stName) || { sumDays: 0, count: 0 };
          cur.sumDays += (exMs - enMs) / 86400000;
          cur.count++;
          stageDurationMap.set(stName, cur);
        }
      }
      if (p.expected_close_date && p.actual_close_date) {
        const expMs = new Date(p.expected_close_date).getTime();
        const actMs = new Date(p.actual_close_date).getTime();
        if (Number.isFinite(expMs) && Number.isFinite(actMs)) {
          slippageEvaluated++;
          if (actMs > expMs) {
            slippageCount++;
            slippageDaysSum += (actMs - expMs) / 86400000;
          }
        }
      }
    }
    const ctry = String(p.country || p.region || '').trim();
    const stGeo = String(p.state || '').trim();
    const cityGeo = String(p.city || '').trim();
    const geoKey = [ctry, stGeo, cityGeo].filter(Boolean).join(' / ');
    if (ctry) {
      const gCur = geoMap.get(geoKey) || {
        region: ctry,
        country: ctry,
        state: stGeo || '—',
        city: cityGeo || '—',
        leads: 0,
        qualified: 0,
        disqualified: 0,
        wonDeals: 0,
        wonRevenue: 0,
        matchIds: [],
      };
      gCur.matchIds.push(r.providerRecordId);
      if (r.entityType === 'leads') {
        gCur.leads++;
        const stLower = String(p.lead_status || '').toLowerCase();
        if (stLower.includes('qualif') && !stLower.includes('disqualif') && stLower !== 'unqualified') {
          gCur.qualified++;
        } else if (stLower === 'mql' || stLower === 'sql' || stLower === 'converted') {
          gCur.qualified++;
        } else if (stLower.includes('disqualif') || stLower === 'unqualified') {
          gCur.disqualified++;
        }
      }
      if (p.closed_status === 'won') {
        gCur.wonDeals++;
        gCur.wonRevenue += val;
      }
      geoMap.set(geoKey, gCur);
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

  // Activities & Follow-up SLA (computed strictly from activities entities)
  const activityRows = matchingEntities.filter((e) => e.entityType === 'activities');
  const leadIdsWithActivity = new Set<string>();
  let dueCount = 0;
  let overdueCount = 0;
  let completedCount = 0;
  let missedCount = 0;
  const compHoursList: number[] = [];
  const slaByOwner = new Map<string, { due: number; completed: number; overdue: number; matchIds: string[] }>();

  for (const act of activityRows) {
    const ap = act.payload || {};
    if (ap.lead_id) leadIdsWithActivity.add(String(ap.lead_id));
    const st = String(ap.activity_status || '').toLowerCase();
    const dueMs = ap.due_at ? new Date(ap.due_at).getTime() : NaN;
    const compMs = ap.completed_at ? new Date(ap.completed_at).getTime() : NaN;
    const owner = String(ap.owner_name || ap.owner_id || 'Unassigned').trim();
    const so = slaByOwner.get(owner) || { due: 0, completed: 0, overdue: 0, matchIds: [] };
    so.matchIds.push(act.providerRecordId);

    if (Number.isFinite(dueMs) || st === 'due' || st === 'completed' || st === 'overdue' || st === 'missed') {
      dueCount++;
      so.due++;
    }
    if (st === 'completed' || Number.isFinite(compMs)) {
      completedCount++;
      so.completed++;
      const startMs = ap.activity_date || ap.created_at ? new Date(ap.activity_date || ap.created_at).getTime() : NaN;
      if (Number.isFinite(startMs) && Number.isFinite(compMs) && compMs >= startMs) {
        compHoursList.push((compMs - startMs) / 3600000);
      }
    } else if (st === 'missed') {
      missedCount++;
      overdueCount++;
      so.overdue++;
    } else if (st === 'overdue' || (Number.isFinite(dueMs) && dueMs < refEndMs)) {
      overdueCount++;
      so.overdue++;
    }
    slaByOwner.set(owner, so);
  }

  const activeLeadsCountNoActivity =
    activityRows.length > 0
      ? allCrmRows.filter(
          (r) =>
            r.entityType === 'leads' &&
            r.payload?.lead_id &&
            !leadIdsWithActivity.has(String(r.payload.lead_id))
        ).length
      : null;

  const sortedResp = [...responseHoursList].sort((a, b) => a - b);
  const medianResp =
    sortedResp.length > 0
      ? sortedResp.length % 2 === 1
        ? sortedResp[(sortedResp.length - 1) / 2]
        : (sortedResp[sortedResp.length / 2 - 1] + sortedResp[sortedResp.length / 2]) / 2
      : null;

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
      attributedWonRevenue: hasWonRevenue ? attributedWonSum : null,
      revenuePerLead:
        hasWonRevenue && totalLeads !== null && totalLeads > 0
          ? Math.round(attributedWonSum / totalLeads)
          : null,
      responseTime: {
        avgHours:
          responseHoursList.length > 0
            ? Number((responseHoursList.reduce((a, b) => a + b, 0) / responseHoursList.length).toFixed(1))
            : null,
        medianHours: medianResp !== null ? Number(medianResp.toFixed(1)) : null,
        withinSlaPct:
          responseHoursList.length > 0
            ? Number(((responseHoursList.filter((h) => h <= 24).length / responseHoursList.length) * 100).toFixed(1))
            : null,
        leadsWithResponse: responseHoursList.length,
        leadsWithoutResponse,
        byOwner: Array.from(respByOwner.entries()).map(([owner, v]) => ({
          owner,
          avgHours: Number((v.sum / v.count).toFixed(1)),
          count: v.count,
          matchIds: v.matchIds,
        })),
        bySource: Array.from(respBySource.entries()).map(([source, v]) => ({
          source,
          avgHours: Number((v.sum / v.count).toFixed(1)),
          count: v.count,
          matchIds: v.matchIds,
        })),
        distribution: Object.entries(respBuckets).map(([bucket, v]) => ({
          bucket,
          count: v.count,
          matchIds: v.matchIds,
        })),
      },
      followUpSla: {
        dueCount: activityRows.length > 0 ? dueCount : null,
        overdueCount: activityRows.length > 0 ? overdueCount : null,
        completedCount: activityRows.length > 0 ? completedCount : null,
        missedCount: activityRows.length > 0 ? missedCount : null,
        completionRatePct:
          activityRows.length > 0 && dueCount > 0 ? Number(((completedCount / dueCount) * 100).toFixed(1)) : null,
        avgCompletionHours:
          compHoursList.length > 0
            ? Number((compHoursList.reduce((a, b) => a + b, 0) / compHoursList.length).toFixed(1))
            : null,
        leadsWithoutFollowUp: activeLeadsCountNoActivity,
        byOwner: Array.from(slaByOwner.entries()).map(([owner, v]) => ({
          owner,
          due: v.due,
          completed: v.completed,
          overdue: v.overdue,
          completionPct: v.due > 0 ? Number(((v.completed / v.due) * 100).toFixed(1)) : null,
          matchIds: v.matchIds,
        })),
      },
      qualification: {
        qualifiedCount: qualifiedLeads,
        disqualifiedCount: eligibleLeadCount > 0 ? disqCount : null,
        eligibleCount: eligibleLeadCount,
        qualificationRatePct:
          eligibleLeadCount > 0 && qualifiedLeads !== null
            ? Number(((qualifiedLeads / eligibleLeadCount) * 100).toFixed(1))
            : null,
        disqualificationRatePct:
          eligibleLeadCount > 0 ? Number(((disqCount / eligibleLeadCount) * 100).toFixed(1)) : null,
        disqualificationReasons: Array.from(disqReasonMap.entries()).map(([reason, v]) => ({
          reason,
          count: v.count,
          matchIds: v.matchIds,
        })),
      },
      stageHistory: {
        hasStageHistory: stageDurationMap.size > 0,
        avgTimeByStage: Array.from(stageDurationMap.entries()).map(([stage, v]) => ({
          stage,
          avgDays: Number((v.sumDays / v.count).toFixed(1)),
          count: v.count,
        })),
        closeDateSlippageCount: slippageEvaluated > 0 ? slippageCount : null,
        avgSlippageDays:
          slippageCount > 0 ? Number((slippageDaysSum / slippageCount).toFixed(1)) : null,
      },
      lossAnalysis: {
        lostCount: lostDeals,
        lostValue: lostDeals !== null && lostDeals > 0 ? lostValSum : null,
        lossReasons: Array.from(lossReasonMap.entries()).map(([reason, v]) => ({
          reason,
          count: v.count,
          value: v.value,
          matchIds: v.matchIds,
        })),
      },
      geoBreakdown: Array.from(geoMap.values()).sort((a, b) => b.wonRevenue - a.wonRevenue || b.leads - a.leads),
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
