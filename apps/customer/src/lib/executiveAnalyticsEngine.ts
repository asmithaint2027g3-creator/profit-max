import { formatCurrencyValue } from './currency';
import {
  filterRecordsByWindow,
  ReportingPeriodPreset,
  ResolvedDateWindow,
  resolveRecordBounds,
} from './reportingPeriod';

function extractRecordIsoDate(r: any): string | null {
  const raw = r?.eventDate || r?.sourceTimestamp || r?.updatedAt || r?.createdAt || null;
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  const bounds = resolveRecordBounds(r?.reportingPeriod, raw);
  return bounds ? bounds.end : null;
}

export type ChartGranularity = 'hourly' | 'daily' | 'weekly' | 'monthly' | 'quarterly';

export interface PeriodKpiSummary {
  totalRevenue: number | null;
  marketingSpend: number | null;
  salesSpend: number | null;
  salesMarketingSpend: number | null;
  newLeads: number | null;
  newCustomers: number | null;
  visitors: number | null;
  sessions: number | null;
  pageViews: number | null;
  newVisitors: number | null;
  returningVisitors: number | null;
  organicVisitors: number | null;
  directVisitors: number | null;
  referralVisitors: number | null;
  socialVisitors: number | null;
  paidVisitors: number | null;
  websiteLeads: number | null;
  clicks: number | null;
  impressions: number | null;
  attributedRevenue: number | null;
  operatingExpenses: number | null;
  repeatCustomers: number | null;
  conversions: number | null;
  engagedVisitors: number | null;
  activeUsers: number | null;
  bounceRate: number | null;
  avgEngagementTime: number | null;
  grossMargin: number | null;
  arpaMonthly: number | null;
  monthlyChurn: number | null;
}

export interface SnapshotKpiSummary {
  pipelineValue: number | null;
  opportunities: number | null;
  activeCustomers: number | null;
  pipelineCoverage: number | null;
  snapshotDate: string | null;
}

export interface CohortKpiSummary {
  winRate: number | null;
  retentionPct: number | null;
  cac: number | null;
  ltv: number | null;
  ltvCacRatio: number | null;
  visitorToLeadRate: number | null;
  grossProfit: number | null;
  ctr: number | null;
  cpc: number | null;
  cpl: number | null;
  roas: number | null;
}

export interface ExecutiveAnalyticsOutput {
  granularity: ChartGranularity;
  granularityNote: string;
  hasAnyData: boolean;
  recordsEvaluatedCount: number;
  dataSourcesUsed: string[];
  current: PeriodKpiSummary;
  previous: PeriodKpiSummary;
  snapshot: SnapshotKpiSummary;
  prevSnapshot: SnapshotKpiSummary;
  cohort: CohortKpiSummary;
  prevCohort: CohortKpiSummary;
  deltas: Record<string, number | null>;
  // Existing 10 charts
  revenueTrendSeries: Array<{ period: string; revenue: number; grossMargin: number | null; spend: number | null }>;
  revVsSpendSeries: Array<{ period: string; revenue: number | null; marketingSpend: number | null; salesSpend: number | null }>;
  oppWinRateSeries: Array<{ period: string; opportunities: number | null; winRate: number | null }>;
  pipelineCoverageSeries: Array<{ period: string; pipelineValue: number | null; coverage: number | null }>;
  cacLtvSeries: Array<{ metric: string; value: number }>;
  customerAcqRetSeries: Array<{ period: string; newCustomers: number | null; retentionPct: number | null }>;
  msEfficiencySeries: Array<{ period: string; spend: number | null; revenuePerSpend: number | null }>;
  forecastSeries: Array<{
    period: string;
    historicalActual: number | null;
    currentActual: number | null;
    futureForecast: number | null;
  }>;
  forecastAvailable: boolean;
  forecastNote: string;
  pipelineDistribution: Array<{ name: string; value: number }>;
  salesFunnelRows: Array<{ stage: string; count: number | null }>;
  // Website Traffic & Acquisition (7 charts)
  trafficTrendsSeries: Array<{ bucket: string; visitors: number; sessions: number; pageViews: number }>;
  trafficSourceDistribution: Array<{ name: string; visitors: number; leads: number; conversionRate: number | null }>;
  visitorAcquisitionSeries: Array<{ name: string; value: number }>;
  landingPageRows: Array<{ page: string; visitors: number; sessions: number; leads: number | null; conversions: number | null }>;
  trafficFunnelRows: Array<{ stage: string; count: number | null }>;
  pageEngagementSeries: Array<{ bucket: string; pageViews: number; conversions: number | null; bounceRate: number | null }>;
  hasTrafficData: boolean;
  marketingSeries: Array<{ period: string; spend: number | null; impressions: number | null; clicks: number | null; attributedRevenue: number | null }>;
  profitabilitySeries: Array<{ period: string; revenue: number | null; grossProfit: number | null; operatingExpenses: number | null }>;
  revenueByProductSeries: Array<{ name: string; revenue: number }>;
  revenueByRegionSeries: Array<{ name: string; revenue: number }>;
  revenueBySalespersonSeries: Array<{ name: string; revenue: number }>;
  unifiedFunnelRows: Array<{ stage: string; count: number | null; conversionPct: number | null; dropOffPct: number | null; denominatorLabel: string }>;
  insights: string[];
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function pctDelta(prev: number | null | undefined, curr: number | null | undefined): number | null {
  if (prev === null || prev === undefined || curr === null || curr === undefined || prev === 0) return null;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

function sumField(items: Array<Record<string, any>>, key: string): number | null {
  let sum = 0;
  let found = false;
  for (const item of items) {
    const val = numOrNull(item[key]);
    if (val !== null) {
      sum += val;
      found = true;
    }
  }
  return found ? Number(sum.toFixed(2)) : null;
}

function avgField(items: Array<Record<string, any>>, key: string): number | null {
  let sum = 0;
  let count = 0;
  for (const item of items) {
    const val = numOrNull(item[key]);
    if (val !== null) {
      sum += val;
      count++;
    }
  }
  return count > 0 ? Number((sum / count).toFixed(2)) : null;
}

function entityIsoDate(e: any): string | null {
  const p = e?.payload || {};
  return (
    extractRecordIsoDate({
      eventDate: p.event_date || p.lead_created_date || p.closing_date,
      sourceTimestamp: e?.sourceTimestamp,
      reportingPeriod: e?.reportingPeriod,
      updatedAt: e?.updatedAt,
    }) || null
  );
}

function isDateInWindow(iso: string | null, startDate: string | null, endDate: string | null): boolean {
  if (!startDate && !endDate) return true;
  if (!iso) return false;
  if (startDate && iso < startDate) return false;
  if (endDate && iso > endDate) return false;
  return true;
}

function isMonthlyOnlyDataset(datedRows: Array<{ iso: string | null; reportingPeriod?: string | null }>): boolean {
  if (datedRows.length === 0) return true;
  // If every record's event_date is missing and only reportingPeriod like "October 2026" exists, treat as monthly
  const hasGranularDay = datedRows.some((r) => {
    const p = String(r.reportingPeriod || '');
    const isMonthName = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}$/i.test(p.trim());
    return !isMonthName && Boolean(r.iso);
  });
  return !hasGranularDay;
}

export function resolveDynamicGranularity(
  preset: ReportingPeriodPreset,
  startDate: string | null,
  endDate: string | null,
  datedRows: Array<{ iso: string | null; reportingPeriod?: string | null }>
): { granularity: ChartGranularity; note: string } {
  if (isMonthlyOnlyDataset(datedRows)) {
    return {
      granularity: 'monthly',
      note: 'Monthly granularity (source records contain monthly aggregates; daily values are never fabricated).',
    };
  }
  if (preset === 'today' || preset === 'yesterday') {
    return { granularity: 'daily', note: 'Daily granularity for single-day window.' };
  }
  if (preset === 'last_7_days' || preset === 'last_30_days' || preset === 'this_month' || preset === 'last_month') {
    return { granularity: 'daily', note: 'Daily granularity across selected date window.' };
  }
  if (preset === 'this_quarter' || preset === 'last_quarter') {
    return { granularity: 'weekly', note: 'Weekly granularity across quarterly window.' };
  }
  if (preset === 'ytd' || preset === 'last_year') {
    return { granularity: 'monthly', note: 'Monthly granularity across annual window.' };
  }
  if (preset === 'custom' && startDate && endDate) {
    const days = Math.max(
      1,
      Math.round((new Date(`${endDate}T00:00:00Z`).getTime() - new Date(`${startDate}T00:00:00Z`).getTime()) / 86400000) + 1
    );
    if (days <= 45) return { granularity: 'daily', note: `Daily granularity (${days}-day custom range).` };
    if (days <= 140) return { granularity: 'weekly', note: `Weekly granularity (${days}-day custom range).` };
    return { granularity: 'monthly', note: `Monthly granularity (${days}-day custom range).` };
  }
  return { granularity: 'monthly', note: 'Monthly granularity across All Time history.' };
}

function toBucketKey(iso: string, granularity: ChartGranularity): string {
  if (granularity === 'daily' || granularity === 'hourly') return iso;
  if (granularity === 'weekly') {
    const d = new Date(`${iso}T00:00:00Z`);
    const day = d.getUTCDay();
    const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff));
    return `Wk ${monday.toISOString().slice(0, 10)}`;
  }
  if (granularity === 'quarterly') {
    const y = iso.slice(0, 4);
    const m = Number(iso.slice(5, 7));
    return `${y} Q${Math.floor((m - 1) / 3) + 1}`;
  }
  return iso.slice(0, 7); // YYYY-MM
}

function buildPeriodSummary(
  manualRows: any[],
  velocityRows: any[],
  entityRows: any[]
): PeriodKpiSummary {
  // Sort entities by source_precedence (lowest number = highest priority)
  const activeEntities = [...entityRows]
    .filter((e) => e?.payload?.is_deleted !== true)
    .sort((a, b) => Number(a?.payload?.source_precedence ?? 100) - Number(b?.payload?.source_precedence ?? 100));

  const trafficPayloads = activeEntities
    .filter((e) => e.entityType === 'website_analytics')
    .map((e) => e.payload || {});
  const salesPayloads = activeEntities
    .filter((e) => e.entityType === 'revenue' || e.entityType === 'finance')
    .map((e) => e.payload || {});
  const marketingPayloads = activeEntities
    .filter((e) => e.entityType === 'marketing_campaigns')
    .map((e) => e.payload || {});
  const crmLeadsPayloads = activeEntities
    .filter((e) => e.entityType === 'leads' || e.entityType === 'opportunities')
    .map((e) => e.payload || {});
  const customerPayloads = activeEntities
    .filter((e) => e.entityType === 'customers' || e.entityType === 'retention_renewals')
    .map((e) => e.payload || {});

  const manualMetricsList = manualRows.map((r) => r.metrics || {});

  // Anti-double-counting: use highest-precedence source per domain (imported Sheets entities OR manual/velocity)
  const totalRevenue = sumField(salesPayloads, 'totalRevenue') ?? sumField(manualMetricsList, 'totalRevenue');
  const marketingSpend =
    sumField(marketingPayloads, 'marketingSpend') ?? sumField(manualMetricsList, 'marketingSpend');
  const salesSpend = sumField(salesPayloads, 'salesSpend') ?? sumField(manualMetricsList, 'salesSpend');
  const salesMarketingSpend =
    marketingSpend !== null && salesSpend !== null
      ? marketingSpend + salesSpend
      : sumField(manualMetricsList, 'salesMarketingSpend') ?? marketingSpend ?? salesSpend;

  const visitors =
    sumField(trafficPayloads, 'visitors') ??
    sumField(velocityRows.map((v) => ({ visitors: v.currentVisitors })), 'visitors') ??
    sumField(manualMetricsList, 'visitors');
  const sessions = sumField(trafficPayloads, 'sessions');
  const pageViews = sumField(trafficPayloads, 'page_views');
  const newVisitors = sumField(trafficPayloads, 'new_visitors');
  const returningVisitors = sumField(trafficPayloads, 'returning_visitors');
  const organicVisitors = sumField(trafficPayloads, 'organic_visitors');
  const directVisitors = sumField(trafficPayloads, 'direct_visitors');
  const referralVisitors = sumField(trafficPayloads, 'referral_visitors');
  const socialVisitors = sumField(trafficPayloads, 'social_visitors');
  const paidVisitors = sumField(trafficPayloads, 'paid_visitors');
  const clicks = sumField(marketingPayloads, 'clicks') ?? sumField(trafficPayloads, 'clicks');
  const impressions = sumField(marketingPayloads, 'impressions');
  const attributedRevenue = sumField(marketingPayloads, 'attributed_revenue');
  const operatingExpenses = sumField(salesPayloads, 'operating_expenses');
  const repeatCustomers = sumField(customerPayloads, 'repeat_customers');
  const conversions = sumField(trafficPayloads, 'conversions') ?? sumField(trafficPayloads, 'key_events');
  const engagedVisitors = sumField(trafficPayloads, 'engaged_visitors');
  const activeUsers = sumField(trafficPayloads, 'active_users');
  const bounceVals = trafficPayloads
    .map((p) => numOrNull(p.bounce_rate))
    .filter((v): v is number => v !== null);
  const bounceRate =
    bounceVals.length > 0 ? Number((bounceVals.reduce((a, b) => a + b, 0) / bounceVals.length).toFixed(2)) : null;
  const engTimeVals = trafficPayloads
    .map((p) => numOrNull(p.avg_engagement_time))
    .filter((v): v is number => v !== null);
  const avgEngagementTime =
    engTimeVals.length > 0
      ? Number((engTimeVals.reduce((a, b) => a + b, 0) / engTimeVals.length).toFixed(1))
      : null;

  const websiteLeads =
    sumField(trafficPayloads, 'newLeads') ??
    sumField(velocityRows.map((v) => ({ newLeads: v.currentLeads })), 'newLeads');
  const crmLeadsCount = crmLeadsPayloads.length > 0 ? crmLeadsPayloads.length : null;
  const newLeads =
    websiteLeads ??
    crmLeadsCount ??
    sumField(marketingPayloads, 'newLeads') ??
    sumField(manualMetricsList, 'newLeads');

  const newCustomers =
    sumField(customerPayloads, 'newCustomers') ?? sumField(manualMetricsList, 'newCustomers');

  const grossMargin = avgField(salesPayloads, 'grossMargin') ?? avgField(manualMetricsList, 'grossMargin');
  const arpaMonthly = avgField(customerPayloads, 'arpaMonthly') ?? avgField(manualMetricsList, 'arpaMonthly');
  const monthlyChurn = avgField(customerPayloads, 'monthlyChurn') ?? avgField(manualMetricsList, 'monthlyChurn');

  return {
    totalRevenue,
    marketingSpend,
    salesSpend,
    salesMarketingSpend,
    newLeads,
    newCustomers,
    visitors,
    sessions,
    pageViews,
    newVisitors,
    returningVisitors,
    organicVisitors,
    directVisitors,
    referralVisitors,
    socialVisitors,
    paidVisitors,
    websiteLeads,
    clicks,
    impressions,
    attributedRevenue,
    operatingExpenses,
    repeatCustomers,
    conversions,
    engagedVisitors,
    activeUsers,
    bounceRate,
    avgEngagementTime,
    grossMargin,
    arpaMonthly,
    monthlyChurn,
  };
}

function buildSnapshotSummary(
  manualRowsUpToEnd: any[],
  entityRowsUpToEnd: any[],
  periodRevenue: number | null
): SnapshotKpiSummary {
  const latestManual = manualRowsUpToEnd.length > 0 ? manualRowsUpToEnd[manualRowsUpToEnd.length - 1] : null;
  const m = latestManual?.metrics || {};
  const oppEntities = entityRowsUpToEnd.filter((e) => e.entityType === 'opportunities' || e.entityType === 'leads');
  const crmDealSum = oppEntities.reduce((acc, e) => acc + (numOrNull(e.payload?.deal_value) ?? 0), 0);
  const hasCrmDealValues = oppEntities.some((e) => numOrNull(e.payload?.deal_value) !== null);

  const opportunities =
    numOrNull(m.opportunities) ?? (oppEntities.length > 0 ? oppEntities.length : null);
  const acv = numOrNull(m.acv);
  const pipelineValue =
    numOrNull(m.pipelineValue) ??
    (hasCrmDealValues ? Math.round(crmDealSum) : opportunities !== null && acv !== null ? Math.round(opportunities * acv) : null);

  const customerEntities = entityRowsUpToEnd.filter((e) => e.entityType === 'customers');
  const activeCustomers =
    sumField(customerEntities.map((e) => e.payload || {}), 'active_customers') ?? numOrNull(m.newCustomers);

  const pipelineCoverage =
    pipelineValue !== null && periodRevenue !== null && periodRevenue > 0
      ? Number((pipelineValue / periodRevenue).toFixed(2))
      : null;

  const snapshotDate = latestManual
    ? extractRecordIsoDate(latestManual)
    : entityRowsUpToEnd.length > 0
      ? entityIsoDate(entityRowsUpToEnd[entityRowsUpToEnd.length - 1])
      : null;

  return { pipelineValue, opportunities, activeCustomers, pipelineCoverage, snapshotDate };
}

function buildCohortSummary(
  period: PeriodKpiSummary,
  manualRows: any[],
  entityRows: any[]
): CohortKpiSummary {
  const latestManual = manualRows.length > 0 ? manualRows[manualRows.length - 1]?.metrics || {} : {};
  const salesPayloads = entityRows.filter((e) => e.entityType === 'revenue').map((e) => e.payload || {});
  const customerPayloads = entityRows
    .filter((e) => e.entityType === 'customers' || e.entityType === 'retention_renewals')
    .map((e) => e.payload || {});

  const winRate = avgField(salesPayloads, 'winRate') ?? numOrNull(latestManual.winRate);
  const renewalRate = avgField(customerPayloads, 'renewal_rate');
  const retentionPct =
    renewalRate !== null
      ? renewalRate
      : period.monthlyChurn !== null
        ? Number((100 - period.monthlyChurn).toFixed(1))
        : null;

  const cac =
    period.salesMarketingSpend !== null && period.newCustomers !== null && period.newCustomers > 0
      ? Math.round(period.salesMarketingSpend / period.newCustomers)
      : null;

  const ltv =
    period.arpaMonthly !== null &&
    period.grossMargin !== null &&
    period.monthlyChurn !== null &&
    period.monthlyChurn > 0
      ? Math.round((period.arpaMonthly * (period.grossMargin / 100)) / (period.monthlyChurn / 100))
      : null;

  const ltvCacRatio = cac !== null && cac > 0 && ltv !== null ? Number((ltv / cac).toFixed(2)) : null;

  const visitorToLeadRate =
    period.visitors !== null && period.visitors > 0 && period.websiteLeads !== null
      ? Number(((period.websiteLeads / period.visitors) * 100).toFixed(2))
      : null;

  const grossProfit =
    period.totalRevenue !== null && period.grossMargin !== null
      ? Math.round(period.totalRevenue * (period.grossMargin / 100))
      : null;
  const ctr =
    period.impressions !== null && period.impressions > 0 && period.clicks !== null
      ? Number(((period.clicks / period.impressions) * 100).toFixed(2))
      : null;
  const cpc =
    period.clicks !== null && period.clicks > 0 && period.marketingSpend !== null
      ? Number((period.marketingSpend / period.clicks).toFixed(2))
      : null;
  const cpl =
    period.newLeads !== null && period.newLeads > 0 && period.marketingSpend !== null
      ? Number((period.marketingSpend / period.newLeads).toFixed(2))
      : null;
  const roas =
    period.marketingSpend !== null && period.marketingSpend > 0 && period.attributedRevenue !== null
      ? Number((period.attributedRevenue / period.marketingSpend).toFixed(2))
      : null;

  return { winRate, retentionPct, cac, ltv, ltvCacRatio, visitorToLeadRate, grossProfit, ctr, cpc, cpl, roas };
}

export function computeExecutiveOverviewState(params: {
  manualHistory: any[];
  velocityHistory: any[];
  standardEntities: any[];
  resolvedWindow: ResolvedDateWindow;
  currency: string;
}): ExecutiveAnalyticsOutput {
  const { manualHistory, velocityHistory, standardEntities, resolvedWindow, currency } = params;

  const activeEntities = (standardEntities || []).filter((e) => e?.payload?.is_deleted !== true);

  const currManual = filterRecordsByWindow(manualHistory, resolvedWindow.startDate, resolvedWindow.endDate);
  const currVelocity = filterRecordsByWindow(velocityHistory, resolvedWindow.startDate, resolvedWindow.endDate);
  const currEntities = activeEntities.filter((e) =>
    isDateInWindow(entityIsoDate(e), resolvedWindow.startDate, resolvedWindow.endDate)
  );

  const hasPrevWindow = Boolean(resolvedWindow.previousStartDate && resolvedWindow.previousEndDate);
  const prevManual = hasPrevWindow
    ? filterRecordsByWindow(manualHistory, resolvedWindow.previousStartDate, resolvedWindow.previousEndDate)
    : [];
  const prevVelocity = hasPrevWindow
    ? filterRecordsByWindow(velocityHistory, resolvedWindow.previousStartDate, resolvedWindow.previousEndDate)
    : [];
  const prevEntities = hasPrevWindow
    ? activeEntities.filter((e) =>
        isDateInWindow(entityIsoDate(e), resolvedWindow.previousStartDate, resolvedWindow.previousEndDate)
      )
    : [];

  // Snapshot records up to endDate
  const manualUpToEnd = filterRecordsByWindow(manualHistory, null, resolvedWindow.endDate);
  const entitiesUpToEnd = activeEntities.filter((e) => isDateInWindow(entityIsoDate(e), null, resolvedWindow.endDate));
  const manualUpToPrevEnd = hasPrevWindow
    ? filterRecordsByWindow(manualHistory, null, resolvedWindow.previousEndDate)
    : [];
  const entitiesUpToPrevEnd = hasPrevWindow
    ? activeEntities.filter((e) => isDateInWindow(entityIsoDate(e), null, resolvedWindow.previousEndDate))
    : [];

  const current = buildPeriodSummary(currManual, currVelocity, currEntities);
  const previous = buildPeriodSummary(prevManual, prevVelocity, prevEntities);
  const snapshot = buildSnapshotSummary(manualUpToEnd, entitiesUpToEnd, current.totalRevenue);
  const prevSnapshot = buildSnapshotSummary(manualUpToPrevEnd, entitiesUpToPrevEnd, previous.totalRevenue);
  const cohort = buildCohortSummary(current, currManual, currEntities);
  const prevCohort = buildCohortSummary(previous, prevManual, prevEntities);

  const deltas: Record<string, number | null> = {
    totalRevenue: pctDelta(previous.totalRevenue, current.totalRevenue),
    pipelineValue: pctDelta(prevSnapshot.pipelineValue, snapshot.pipelineValue),
    pipelineCoverage: pctDelta(prevSnapshot.pipelineCoverage, snapshot.pipelineCoverage),
    winRate: pctDelta(prevCohort.winRate, cohort.winRate),
    marketingSpend: pctDelta(previous.marketingSpend, current.marketingSpend),
    cac: pctDelta(prevCohort.cac, cohort.cac),
    ltv: pctDelta(prevCohort.ltv, cohort.ltv),
    retentionPct: pctDelta(prevCohort.retentionPct, cohort.retentionPct),
    visitors: pctDelta(previous.visitors, current.visitors),
    sessions: pctDelta(previous.sessions, current.sessions),
    pageViews: pctDelta(previous.pageViews, current.pageViews),
    websiteLeads: pctDelta(previous.websiteLeads, current.websiteLeads),
    visitorToLeadRate: pctDelta(prevCohort.visitorToLeadRate, cohort.visitorToLeadRate),
  };

  // Granularity
  const datedRows = [
    ...currManual.map((r) => ({ iso: extractRecordIsoDate(r), reportingPeriod: r.reportingPeriod })),
    ...currEntities.map((e) => ({ iso: entityIsoDate(e), reportingPeriod: e.reportingPeriod })),
  ];
  const { granularity, note: granularityNote } = resolveDynamicGranularity(
    resolvedWindow.preset,
    resolvedWindow.startDate,
    resolvedWindow.endDate,
    datedRows
  );

  // Build Revenue/Spend/Opp/Customer series from date-filtered manual + entity records
  const bucketMap = new Map<
    string,
    {
      period: string;
      revenue: number | null;
      grossMarginSum: number;
      grossMarginCount: number;
      marketingSpend: number | null;
      salesSpend: number | null;
      opportunities: number | null;
      winRateSum: number;
      winRateCount: number;
      pipelineValue: number | null;
      newCustomers: number | null;
      churnSum: number;
      churnCount: number;
    }
  >();

  const ensureBucket = (label: string) => {
    let b = bucketMap.get(label);
    if (!b) {
      b = {
        period: label,
        revenue: null,
        grossMarginSum: 0,
        grossMarginCount: 0,
        marketingSpend: null,
        salesSpend: null,
        opportunities: null,
        winRateSum: 0,
        winRateCount: 0,
        pipelineValue: null,
        newCustomers: null,
        churnSum: 0,
        churnCount: 0,
      };
      bucketMap.set(label, b);
    }
    return b;
  };

  for (const r of currManual) {
    const iso = extractRecordIsoDate(r);
    const label = r.reportingPeriod || (iso ? toBucketKey(iso, granularity) : 'Period');
    const b = ensureBucket(label);
    const m = r.metrics || {};
    if (typeof m.totalRevenue === 'number') b.revenue = (b.revenue ?? 0) + m.totalRevenue;
    if (typeof m.grossMargin === 'number') {
      b.grossMarginSum += m.grossMargin;
      b.grossMarginCount++;
    }
    if (typeof m.marketingSpend === 'number') b.marketingSpend = (b.marketingSpend ?? 0) + m.marketingSpend;
    if (typeof m.salesSpend === 'number') b.salesSpend = (b.salesSpend ?? 0) + m.salesSpend;
    if (typeof m.opportunities === 'number') b.opportunities = Math.max(b.opportunities ?? 0, m.opportunities);
    if (typeof m.winRate === 'number') {
      b.winRateSum += m.winRate;
      b.winRateCount++;
    }
    const pv =
      typeof m.pipelineValue === 'number'
        ? m.pipelineValue
        : typeof m.opportunities === 'number' && typeof m.acv === 'number'
          ? m.opportunities * m.acv
          : null;
    if (pv !== null) b.pipelineValue = Math.max(b.pipelineValue ?? 0, pv);
    if (typeof m.newCustomers === 'number') b.newCustomers = (b.newCustomers ?? 0) + m.newCustomers;
    if (typeof m.monthlyChurn === 'number') {
      b.churnSum += m.monthlyChurn;
      b.churnCount++;
    }
  }

  for (const e of currEntities) {
    if (e.entityType === 'website_analytics') continue;
    const iso = entityIsoDate(e);
    const label = iso ? toBucketKey(iso, granularity) : e.reportingPeriod || 'Period';
    const b = ensureBucket(label);
    const p = e.payload || {};
    if (numOrNull(p.totalRevenue) !== null) b.revenue = (b.revenue ?? 0) + Number(p.totalRevenue);
    if (numOrNull(p.marketingSpend) !== null) b.marketingSpend = (b.marketingSpend ?? 0) + Number(p.marketingSpend);
    if (numOrNull(p.salesSpend) !== null) b.salesSpend = (b.salesSpend ?? 0) + Number(p.salesSpend);
    if (numOrNull(p.newCustomers) !== null) b.newCustomers = (b.newCustomers ?? 0) + Number(p.newCustomers);
    if (numOrNull(p.grossMargin) !== null) {
      b.grossMarginSum += Number(p.grossMargin);
      b.grossMarginCount++;
    }
  }

  const buckets = Array.from(bucketMap.values());
  const revenueTrendSeries = buckets
    .filter((b) => b.revenue !== null)
    .map((b) => ({
      period: b.period,
      revenue: b.revenue as number,
      grossMargin: b.grossMarginCount > 0 ? Number((b.grossMarginSum / b.grossMarginCount).toFixed(1)) : null,
      spend:
        b.marketingSpend !== null || b.salesSpend !== null
          ? (b.marketingSpend ?? 0) + (b.salesSpend ?? 0)
          : null,
    }));

  const revVsSpendSeries = buckets
    .filter((b) => b.revenue !== null || b.marketingSpend !== null || b.salesSpend !== null)
    .map((b) => ({
      period: b.period,
      revenue: b.revenue,
      marketingSpend: b.marketingSpend,
      salesSpend: b.salesSpend,
    }));

  const oppWinRateSeries = buckets
    .filter((b) => b.opportunities !== null || b.winRateCount > 0)
    .map((b) => ({
      period: b.period,
      opportunities: b.opportunities,
      winRate: b.winRateCount > 0 ? Number((b.winRateSum / b.winRateCount).toFixed(1)) : null,
    }));

  const pipelineCoverageSeries = buckets
    .filter((b) => b.pipelineValue !== null)
    .map((b) => ({
      period: b.period,
      pipelineValue: b.pipelineValue,
      coverage: b.revenue && b.revenue > 0 && b.pipelineValue ? Number((b.pipelineValue / b.revenue).toFixed(2)) : null,
    }));

  const cacLtvSeries =
    cohort.cac !== null && cohort.ltv !== null
      ? [
          { metric: 'CAC', value: cohort.cac },
          { metric: 'LTV', value: cohort.ltv },
        ]
      : [];

  const customerAcqRetSeries = buckets
    .filter((b) => b.newCustomers !== null || b.churnCount > 0)
    .map((b) => ({
      period: b.period,
      newCustomers: b.newCustomers,
      retentionPct: b.churnCount > 0 ? Number((100 - b.churnSum / b.churnCount).toFixed(1)) : null,
    }));

  const msEfficiencySeries = buckets
    .filter((b) => b.revenue !== null && (b.marketingSpend !== null || b.salesSpend !== null))
    .map((b) => {
      const sp = (b.marketingSpend ?? 0) + (b.salesSpend ?? 0);
      return {
        period: b.period,
        spend: sp,
        revenuePerSpend: sp > 0 && b.revenue !== null ? Number((b.revenue / sp).toFixed(2)) : null,
      };
    });

  // Forecast anchored to resolvedWindow.endDate (requires >= 3 historical actual points)
  const forecastAvailable = revenueTrendSeries.length >= 3;
  const forecastSeries: ExecutiveAnalyticsOutput['forecastSeries'] = [];
  if (forecastAvailable) {
    const n = revenueTrendSeries.length;
    revenueTrendSeries.forEach((pt, idx) => {
      const isLast = idx === n - 1;
      forecastSeries.push({
        period: pt.period,
        historicalActual: isLast ? null : pt.revenue,
        currentActual: isLast ? pt.revenue : null,
        futureForecast: isLast ? pt.revenue : null,
      });
    });
    const avgStep =
      (revenueTrendSeries[n - 1].revenue - revenueTrendSeries[0].revenue) / Math.max(1, n - 1);
    const lastRev = revenueTrendSeries[n - 1].revenue;
    for (let f = 1; f <= 3; f++) {
      forecastSeries.push({
        period: `Forecast +${f}`,
        historicalActual: null,
        currentActual: null,
        futureForecast: Math.max(0, Math.round(lastRev + avgStep * f)),
      });
    }
  }

  // CRM Pipeline Distribution from date-filtered CRM entities
  const stageCounts = new Map<string, number>();
  for (const e of currEntities) {
    if (e.entityType !== 'opportunities' && e.entityType !== 'leads') continue;
    const st = String(e.payload?.opportunity_stage || e.payload?.lead_status || '').trim();
    if (st) stageCounts.set(st, (stageCounts.get(st) ?? 0) + 1);
  }
  const pipelineDistribution = Array.from(stageCounts.entries()).map(([name, value]) => ({ name, value }));

  const salesFunnelRows = [
    { stage: 'Leads', count: current.newLeads },
    {
      stage: 'Qualified',
      count: currVelocity.length > 0 ? numOrNull(currVelocity[currVelocity.length - 1]?.currentSqls) : null,
    },
    { stage: 'Opportunities', count: snapshot.opportunities },
    { stage: 'Proposal', count: stageCounts.get('Proposal') ?? null },
    { stage: 'Won', count: current.newCustomers },
  ];

  // Website Traffic & Acquisition (from WEBSITE_TRAFFIC_DATA / website_analytics entities)
  const trafficEntities = currEntities.filter((e) => e.entityType === 'website_analytics');
  const trafficBucketMap = new Map<
    string,
    { bucket: string; visitors: number; sessions: number; pageViews: number; conversions: number; hasConv: boolean }
  >();
  const landingMap = new Map<
    string,
    { page: string; visitors: number; sessions: number; leads: number; hasLeads: boolean; conversions: number; hasConv: boolean }
  >();

  for (const e of trafficEntities) {
    const p = e.payload || {};
    const iso = entityIsoDate(e) || resolvedWindow.endDate || 'Period';
    const bKey = iso.length >= 10 ? toBucketKey(iso, granularity) : iso;
    const tb = trafficBucketMap.get(bKey) || {
      bucket: bKey,
      visitors: 0,
      sessions: 0,
      pageViews: 0,
      conversions: 0,
      hasConv: false,
    };
    tb.visitors += numOrNull(p.visitors) ?? 0;
    tb.sessions += numOrNull(p.sessions) ?? 0;
    tb.pageViews += numOrNull(p.page_views) ?? 0;
    const convVal = numOrNull(p.conversions) ?? numOrNull(p.key_events);
    if (convVal !== null) {
      tb.conversions += convVal;
      tb.hasConv = true;
    }
    trafficBucketMap.set(bKey, tb);

    if (p.landing_page) {
      const lp = String(p.landing_page).trim();
      const lr = landingMap.get(lp) || {
        page: lp,
        visitors: 0,
        sessions: 0,
        leads: 0,
        hasLeads: false,
        conversions: 0,
        hasConv: false,
      };
      lr.visitors += numOrNull(p.visitors) ?? 0;
      lr.sessions += numOrNull(p.sessions) ?? 0;
      if (numOrNull(p.newLeads) !== null) {
        lr.leads += Number(p.newLeads);
        lr.hasLeads = true;
      }
      const lpConvVal = numOrNull(p.conversions) ?? numOrNull(p.key_events);
      if (lpConvVal !== null) {
        lr.conversions += lpConvVal;
        lr.hasConv = true;
      }
      landingMap.set(lp, lr);
    }
  }

  const trafficTrendsSeries = Array.from(trafficBucketMap.values()).sort((a, b) => a.bucket.localeCompare(b.bucket));
  const pageEngagementSeries = trafficTrendsSeries.map((t) => ({
    bucket: t.bucket,
    pageViews: t.pageViews,
    conversions: t.hasConv ? t.conversions : null,
    bounceRate: null,
  }));

  const trafficSourceDistribution: ExecutiveAnalyticsOutput['trafficSourceDistribution'] = [];
  const sourceDefs: Array<{ name: string; val: number | null }> = [
    { name: 'Organic', val: current.organicVisitors },
    { name: 'Direct', val: current.directVisitors },
    { name: 'Referral', val: current.referralVisitors },
    { name: 'Social', val: current.socialVisitors },
    { name: 'Paid', val: current.paidVisitors },
  ];
  for (const s of sourceDefs) {
    if (s.val !== null && s.val > 0) {
      trafficSourceDistribution.push({ name: s.name, visitors: s.val, leads: 0, conversionRate: null });
    }
  }

  const visitorAcquisitionSeries: Array<{ name: string; value: number }> = [];
  if (current.newVisitors !== null) visitorAcquisitionSeries.push({ name: 'New Visitors', value: current.newVisitors });
  if (current.returningVisitors !== null)
    visitorAcquisitionSeries.push({ name: 'Returning Visitors', value: current.returningVisitors });

  const landingPageRows = Array.from(landingMap.values()).map((l) => ({
    page: l.page,
    visitors: l.visitors,
    sessions: l.sessions,
    leads: l.hasLeads ? l.leads : null,
    conversions: l.hasConv ? l.conversions : null,
  }));

  const trafficFunnelRows = [
    { stage: 'Website Visitors', count: current.visitors },
    { stage: 'Engaged Visitors', count: current.engagedVisitors },
    { stage: 'Website Leads', count: current.websiteLeads },
    {
      stage: 'Qualified Leads',
      count: currVelocity.length > 0 ? numOrNull(currVelocity[currVelocity.length - 1]?.currentMqls) : null,
    },
  ];

  const hasTrafficData =
    trafficEntities.length > 0 ||
    current.visitors !== null ||
    current.sessions !== null ||
    current.pageViews !== null;

  // Grounded Business Insights
  const insights: string[] = [];
  if (current.totalRevenue !== null) {
    if (deltas.totalRevenue !== null && resolvedWindow.previousLabel) {
      insights.push(
        `Revenue ${deltas.totalRevenue >= 0 ? 'increased' : 'decreased'} by ${Math.abs(deltas.totalRevenue)}% (${formatCurrencyValue(
          current.totalRevenue,
          currency
        )}) in ${resolvedWindow.label} vs. ${resolvedWindow.previousLabel}.`
      );
    } else {
      insights.push(`Confirmed revenue of ${formatCurrencyValue(current.totalRevenue, currency)} in ${resolvedWindow.label}.`);
    }
  }
  if (current.visitors !== null) {
    const trafficPart =
      deltas.visitors !== null && resolvedWindow.previousLabel
        ? `Website traffic ${deltas.visitors >= 0 ? 'grew' : 'declined'} by ${Math.abs(deltas.visitors)}% to ${current.visitors.toLocaleString()} visitors`
        : `Website traffic reached ${current.visitors.toLocaleString()} visitors`;
    const orgShare =
      current.organicVisitors !== null && current.visitors > 0
        ? ` (${((current.organicVisitors / current.visitors) * 100).toFixed(1)}% from Organic)`
        : '';
    insights.push(`${trafficPart}${orgShare} in ${resolvedWindow.label}.`);
  }
  if (current.websiteLeads !== null && cohort.visitorToLeadRate !== null) {
    insights.push(
      `Website traffic generated ${current.websiteLeads.toLocaleString()} leads at a ${cohort.visitorToLeadRate}% visitor-to-lead conversion rate.`
    );
  }
  if (cohort.retentionPct !== null && deltas.retentionPct !== null) {
    insights.push(
      `Customer retention is ${cohort.retentionPct}% (${deltas.retentionPct >= 0 ? '+' : ''}${deltas.retentionPct}% vs. ${
        resolvedWindow.previousLabel || 'prior period'
      }).`
    );
  }
  if (insights.length === 0) {
    insights.push(
      'Connect Google Sheets (CRM, Traffic, Marketing, Sales, Customer) or enter confirmed metrics to generate period-scoped insights.'
    );
  }

  const dataSourcesUsed = Array.from(
    new Set([
      ...(currManual.length > 0 ? ['Manual / Workspace'] : []),
      ...currEntities.map((e) =>
        e.provider === 'google_sheets' ? `Google Sheets (${e.payload?.spreadsheet_name || e.entityType})` : e.provider
      ),
    ])
  );

  const hasAnyData =
    currManual.length > 0 || currVelocity.length > 0 || currEntities.length > 0 || current.totalRevenue !== null;
  const recordsEvaluatedCount = currManual.length + currVelocity.length + currEntities.length;

  // Marketing Performance Series
  const mktMap = new Map<string, { period: string; spend: number | null; impressions: number | null; clicks: number | null; attributedRevenue: number | null }>();
  for (const e of currEntities) {
    if (e.entityType !== 'marketing_campaigns') continue;
    const iso = entityIsoDate(e);
    const label = iso ? toBucketKey(iso, granularity) : e.reportingPeriod || 'Period';
    const cur = mktMap.get(label) || { period: label, spend: null, impressions: null, clicks: null, attributedRevenue: null };
    const p = e.payload || {};
    if (numOrNull(p.marketingSpend) !== null) cur.spend = (cur.spend ?? 0) + Number(p.marketingSpend);
    if (numOrNull(p.impressions) !== null) cur.impressions = (cur.impressions ?? 0) + Number(p.impressions);
    if (numOrNull(p.clicks) !== null) cur.clicks = (cur.clicks ?? 0) + Number(p.clicks);
    if (numOrNull(p.attributed_revenue) !== null) cur.attributedRevenue = (cur.attributedRevenue ?? 0) + Number(p.attributed_revenue);
    mktMap.set(label, cur);
  }
  const marketingSeries = Array.from(mktMap.values());

  // Profitability Series
  const profitabilitySeries = buckets
    .filter((b) => b.revenue !== null)
    .map((b) => {
      const gm = b.grossMarginCount > 0 ? b.grossMarginSum / b.grossMarginCount : null;
      const gp = b.revenue !== null && gm !== null ? Math.round(b.revenue * (gm / 100)) : null;
      const exp =
        b.marketingSpend !== null || b.salesSpend !== null
          ? (b.marketingSpend ?? 0) + (b.salesSpend ?? 0)
          : null;
      return {
        period: b.period,
        revenue: b.revenue,
        grossProfit: gp,
        operatingExpenses: exp,
      };
    });

  // Revenue by Product, Region, and Salesperson (from date-filtered revenue/finance/won entities)
  const prodRevMap = new Map<string, number>();
  const regRevMap = new Map<string, number>();
  const repRevMap = new Map<string, number>();
  for (const e of currEntities) {
    const isRevEntity =
      e.entityType === 'revenue' ||
      e.entityType === 'finance' ||
      (e.entityType === 'opportunities' && e.payload?.closed_status === 'won');
    if (!isRevEntity) continue;
    const p = e.payload || {};
    const rev = numOrNull(p.totalRevenue) ?? numOrNull(p.deal_value);
    if (rev === null) continue;
    if (p.product_name) {
      const k = String(p.product_name).trim();
      if (k) prodRevMap.set(k, (prodRevMap.get(k) ?? 0) + rev);
    }
    const regionVal = p.region || p.country;
    if (regionVal) {
      const k = String(regionVal).trim();
      if (k) regRevMap.set(k, (regRevMap.get(k) ?? 0) + rev);
    }
    const repVal = p.owner_name || p.salesperson;
    if (repVal) {
      const k = String(repVal).trim();
      if (k) repRevMap.set(k, (repRevMap.get(k) ?? 0) + rev);
    }
  }
  const revenueByProductSeries = Array.from(prodRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue: Number(revenue.toFixed(2)) }))
    .sort((a, b) => b.revenue - a.revenue);
  const revenueByRegionSeries = Array.from(regRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue: Number(revenue.toFixed(2)) }))
    .sort((a, b) => b.revenue - a.revenue);
  const revenueBySalespersonSeries = Array.from(repRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue: Number(revenue.toFixed(2)) }))
    .sort((a, b) => b.revenue - a.revenue);

  // Unified Funnel (Website Visitors -> Leads -> Qualified Leads -> Opportunities -> Won Customers)
  const rawUnified = [
    { stage: 'Website Visitors', count: current.visitors, denomLabel: 'Period Visitors' },
    { stage: 'Leads', count: current.newLeads, denomLabel: 'Website Visitors' },
    {
      stage: 'Qualified Leads',
      count: currVelocity.length > 0 ? numOrNull(currVelocity[currVelocity.length - 1]?.currentMqls) : null,
      denomLabel: 'Total Leads',
    },
    { stage: 'Opportunities', count: snapshot.opportunities, denomLabel: 'Qualified Leads' },
    { stage: 'Won Customers', count: current.newCustomers, denomLabel: 'Opportunities' },
  ];
  const unifiedFunnelRows = rawUnified.map((s, idx) => {
    const prev = idx > 0 ? rawUnified[idx - 1].count : null;
    const conv =
      s.count !== null && prev !== null && prev > 0 ? Number(((s.count / prev) * 100).toFixed(1)) : null;
    const drop = conv !== null ? Number((100 - conv).toFixed(1)) : null;
    return {
      stage: s.stage,
      count: s.count,
      conversionPct: conv,
      dropOffPct: drop,
      denominatorLabel: s.denomLabel,
    };
  });

  return {
    granularity,
    granularityNote,
    hasAnyData,
    recordsEvaluatedCount,
    dataSourcesUsed,
    current,
    previous,
    snapshot,
    prevSnapshot,
    cohort,
    prevCohort,
    deltas,
    revenueTrendSeries,
    revVsSpendSeries,
    oppWinRateSeries,
    pipelineCoverageSeries,
    cacLtvSeries,
    customerAcqRetSeries,
    msEfficiencySeries,
    forecastSeries,
    forecastAvailable,
    forecastNote: forecastAvailable
      ? `Anchored to ${resolvedWindow.endDate || 'latest period'} using ${revenueTrendSeries.length} actual periods.`
      : `Forecast unavailable: requires at least 3 actual revenue periods in the active window (currently ${revenueTrendSeries.length}).`,
    pipelineDistribution,
    salesFunnelRows,
    trafficTrendsSeries,
    trafficSourceDistribution,
    visitorAcquisitionSeries,
    landingPageRows,
    trafficFunnelRows,
    pageEngagementSeries,
    hasTrafficData,
    marketingSeries,
    profitabilitySeries,
    revenueByProductSeries,
    revenueByRegionSeries,
    revenueBySalespersonSeries,
    unifiedFunnelRows,
    insights,
  };
}
