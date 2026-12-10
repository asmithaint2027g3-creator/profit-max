import { normalizeMetricRecord } from './canonicalMetrics.js';
import { computeKpiLibrary } from './kpiIntelligenceLibrary.js';
import { deriveCanonicalMetricsFromEntities, listStandardEntities } from './standardBusinessModel.js';

export interface RevenueIntelligenceInsight {
  id: string;
  area: 'Pipeline Intelligence' | 'Revenue Intelligence' | 'Marketing Intelligence' | 'Customer Intelligence' | 'Sales Intelligence';
  finding: string;
  supportingData: string;
  reportingPeriod: string;
  whyItMatters: string;
  recommendedAction: string;
  dataQualityQualification: 'VERIFIED_ACTUALS' | 'PARTIAL_DATA' | 'REQUIRES_HISTORICAL_SNAPSHOTS';
}

export interface RevenueIntelligenceSummary {
  reportingPeriod: string;
  currency: string;
  lifecycleCoverage: Array<{ stage: string; status: 'AVAILABLE' | 'PARTIAL' | 'MISSING'; summary: string }>;
  pipelineIntelligence: {
    pipelineValue: number | null;
    stageDistribution: Record<string, number>;
    winRatePct: number | null;
    avgDealValue: number | null;
    salesCycleDays: number | null;
    dealSlippageNote: string;
  };
  revenueIntelligence: {
    totalRevenue: number | null;
    grossMarginPct: number | null;
    arr: number | null;
    mrr: number | null;
  };
  marketingIntelligence: {
    marketingSpend: number | null;
    newLeads: number | null;
    leadToOppPct: number | null;
    cac: number | null;
    marketingRoiPct: number | null;
  };
  customerIntelligence: {
    newCustomers: number | null;
    monthlyChurnPct: number | null;
    retentionPct: number | null;
    ltv: number | null;
    nrrNote: string;
  };
  insights: RevenueIntelligenceInsight[];
  forecasting: {
    available: boolean;
    forecastPeriod: string;
    projectedMonthlyNewRevenue: number | null;
    methodology: string;
    assumptions: string[];
    limitations: string[];
  };
}

export async function buildRevenueIntelligenceSummary(params: {
  tenantId: string;
  manualMetrics?: Record<string, unknown>;
  reportingPeriod?: string;
  currency?: string;
  velocityHistory?: any[];
}): Promise<RevenueIntelligenceSummary> {
  const reportingPeriod = params.reportingPeriod || 'Current Period';
  const currency = params.currency || 'USD';

  const [entityMetrics, opportunities, leads, customers, campaigns, retention] = await Promise.all([
    deriveCanonicalMetricsFromEntities(params.tenantId),
    listStandardEntities(params.tenantId, 'opportunities'),
    listStandardEntities(params.tenantId, 'leads'),
    listStandardEntities(params.tenantId, 'customers'),
    listStandardEntities(params.tenantId, 'marketing_campaigns'),
    listStandardEntities(params.tenantId, 'retention_renewals'),
  ]);

  const manualNorm = normalizeMetricRecord(params.manualMetrics || {}).metrics;
  const combined: Record<string, number> = { ...manualNorm, ...entityMetrics };
  const kpiRes = computeKpiLibrary({
    metrics: combined,
    reportingPeriod,
    currency,
    dataSource: Object.keys(entityMetrics).length > 0 ? 'Connected + Workspace' : 'Workspace',
  });

  const kpiVal = (id: string) => kpiRes.kpis.find((k) => k.id === id)?.value ?? null;

  const stageDistribution: Record<string, number> = {};
  for (const opp of opportunities) {
    const st = String(opp.payload.opportunity_stage || 'Unspecified');
    stageDistribution[st] = (stageDistribution[st] || 0) + 1;
  }

  const latestVel =
    params.velocityHistory && params.velocityHistory.length > 0
      ? params.velocityHistory[params.velocityHistory.length - 1]
      : null;

  const insights: RevenueIntelligenceInsight[] = [];

  if (combined.winRate !== undefined && combined.winRate < 20) {
    insights.push({
      id: 'ri-low-win-rate',
      area: 'Sales Intelligence',
      finding: `Observed win rate is ${combined.winRate}%, indicating conversion friction.`,
      supportingData: `Win Rate = ${combined.winRate}% (${opportunities.length} tracked opportunities)`,
      reportingPeriod,
      whyItMatters: 'Low conversion inflates CAC and consumes selling capacity on non-converting pipeline.',
      recommendedAction: 'Audit stage-to-stage drop-offs using Model 05 (Pipeline Leakage) and enforce exit criteria.',
      dataQualityQualification: opportunities.length > 0 ? 'VERIFIED_ACTUALS' : 'PARTIAL_DATA',
    });
  }

  if (combined.monthlyChurn !== undefined && combined.monthlyChurn > 3) {
    insights.push({
      id: 'ri-churn-risk',
      area: 'Customer Intelligence',
      finding: `Monthly customer churn is ${combined.monthlyChurn}%, compressing LTV and net retention.`,
      supportingData: `Monthly Churn = ${combined.monthlyChurn}%`,
      reportingPeriod,
      whyItMatters: 'Elevated churn erodes compounding recurring revenue and increases CAC payback pressure.',
      recommendedAction: 'Review onboarding handoffs and segment churn by ICP tier.',
      dataQualityQualification: retention.length > 0 ? 'VERIFIED_ACTUALS' : 'PARTIAL_DATA',
    });
  }

  const pipelineVal = kpiVal('kpi-pipeline-value');
  const forecastAvailable =
    combined.opportunities !== undefined && combined.winRate !== undefined && combined.acv !== undefined;
  const projectedMonthlyNewRevenue = forecastAvailable
    ? Number((combined.opportunities * (combined.winRate / 100) * combined.acv).toFixed(2))
    : null;

  const lifecycleCoverage: RevenueIntelligenceSummary['lifecycleCoverage'] = [
    {
      stage: '1. Marketing & Demand',
      status: combined.marketingSpend !== undefined || campaigns.length > 0 ? 'AVAILABLE' : 'MISSING',
      summary: combined.marketingSpend !== undefined ? `Spend recorded (${combined.marketingSpend})` : 'No marketing spend imported',
    },
    {
      stage: '2. Lead Management',
      status: combined.newLeads !== undefined || leads.length > 0 || latestVel?.currentLeads !== undefined ? 'AVAILABLE' : 'MISSING',
      summary: `${leads.length} lead entity record(s)`,
    },
    {
      stage: '3. Sales Pipeline',
      status: pipelineVal !== null || opportunities.length > 0 ? 'AVAILABLE' : 'MISSING',
      summary: pipelineVal !== null ? `Pipeline ${pipelineVal.toLocaleString('en-US')}` : 'No active pipeline value',
    },
    {
      stage: '4. Deal Conversion',
      status: combined.winRate !== undefined ? 'AVAILABLE' : 'MISSING',
      summary: combined.winRate !== undefined ? `Win Rate ${combined.winRate}%` : 'Win rate missing',
    },
    {
      stage: '5. Revenue Generation',
      status: combined.totalRevenue !== undefined ? 'AVAILABLE' : 'MISSING',
      summary: combined.totalRevenue !== undefined ? `Revenue ${combined.totalRevenue.toLocaleString('en-US')}` : 'Revenue missing',
    },
    {
      stage: '6. Customer Retention & Renewals',
      status: combined.monthlyChurn !== undefined || retention.length > 0 || customers.length > 0 ? 'PARTIAL' : 'MISSING',
      summary: combined.monthlyChurn !== undefined ? `Churn ${combined.monthlyChurn}%` : 'Retention cohort data missing',
    },
  ];

  return {
    reportingPeriod,
    currency,
    lifecycleCoverage,
    pipelineIntelligence: {
      pipelineValue: pipelineVal,
      stageDistribution,
      winRatePct: combined.winRate ?? null,
      avgDealValue: combined.acv ?? null,
      salesCycleDays: combined.cycleDays ?? null,
      dealSlippageNote:
        'Deal slippage requires multi-snapshot opportunity close-date history; not inferred from single-point pipeline.',
    },
    revenueIntelligence: {
      totalRevenue: combined.totalRevenue ?? null,
      grossMarginPct: combined.grossMargin ?? null,
      arr: kpiVal('kpi-arr'),
      mrr: kpiVal('kpi-mrr'),
    },
    marketingIntelligence: {
      marketingSpend: combined.marketingSpend ?? null,
      newLeads: combined.newLeads ?? latestVel?.currentLeads ?? null,
      leadToOppPct: kpiVal('kpi-lead-conversion'),
      cac: kpiVal('kpi-cac'),
      marketingRoiPct: kpiVal('kpi-marketing-roi'),
    },
    customerIntelligence: {
      newCustomers: combined.newCustomers ?? null,
      monthlyChurnPct: combined.monthlyChurn ?? null,
      retentionPct: kpiVal('kpi-retention'),
      ltv: kpiVal('kpi-ltv'),
      nrrNote:
        retention.length > 0
          ? `${retention.length} retention/renewal record(s) tracked.`
          : 'NRR/GRR require starting ARR, expansion, contraction, and churn cohort inputs.',
    },
    insights,
    forecasting: {
      available: forecastAvailable,
      forecastPeriod: reportingPeriod,
      projectedMonthlyNewRevenue,
      methodology: 'Expected Monthly New Revenue = Opportunities × (Win Rate / 100) × ACV.',
      assumptions: ['Assumes historical win rate and ACV remain constant over the forecast period.'],
      limitations: forecastAvailable
        ? ['Point-in-time run-rate projection; use Model 09/10 for variance confidence intervals.']
        : ['Insufficient pipeline inputs (requires opportunities, winRate, and acv).'],
    },
  };
}
