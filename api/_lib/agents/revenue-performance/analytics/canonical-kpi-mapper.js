import { assertFiniteOrNull, validateCanonicalKpiIntegrity } from '../validation/kpi-validator.js';

/**
 * Map pre-computed canonical KPIs without recalculating formulas independently.
 * @param {Record<string, any>} input
 * @returns {{ kpis: any[], dataGaps: any[], dataClassification: string }}
 */
export function buildServerControlledKpis(input) {
  const { analytics, metricCalculationDetails, isDemoMode } = input;
  const totalRev = assertFiniteOrNull(analytics.current.totalRevenue, 'analytics.current.totalRevenue');
  const prevRev = assertFiniteOrNull(analytics.previous?.totalRevenue, 'analytics.previous.totalRevenue');
  const grossMargin = assertFiniteOrNull(analytics.current.grossMargin, 'analytics.current.grossMargin');
  const prevMargin = assertFiniteOrNull(analytics.previous?.grossMargin, 'analytics.previous.grossMargin');
  const grossProfit = assertFiniteOrNull(analytics.cohort.grossProfit, 'analytics.cohort.grossProfit');
  const pipelineVal = assertFiniteOrNull(analytics.snapshot.pipelineValue, 'analytics.snapshot.pipelineValue');
  const pipelineCov = assertFiniteOrNull(analytics.snapshot.pipelineCoverage, 'analytics.snapshot.pipelineCoverage');
  const winRate = assertFiniteOrNull(analytics.cohort.winRate, 'analytics.cohort.winRate');

  const revDelta = assertFiniteOrNull(analytics.deltas?.totalRevenue, 'analytics.deltas.totalRevenue');
  const pipeDelta = assertFiniteOrNull(analytics.deltas?.pipelineValue, 'analytics.deltas.pipelineValue');
  const covDelta = assertFiniteOrNull(analytics.deltas?.pipelineCoverage, 'analytics.deltas.pipelineCoverage');
  const winDelta = assertFiniteOrNull(analytics.deltas?.winRate, 'analytics.deltas.winRate');

  const mixedCurrency = Boolean(analytics.mixedCurrenciesDetected);
  const dataGaps = [];

  if (mixedCurrency) {
    dataGaps.push({
      metricId: 'total_revenue',
      missingFields: ['normalizedCurrency'],
      remediationHint: 'Mixed currencies detected across records; standardize currency before aggregation.',
    });
  }

  const totalRevStatus = mixedCurrency || totalRev === null ? 'UNAVAILABLE' : 'CALCULATED';
  if (totalRev === null && !mixedCurrency) {
    dataGaps.push({
      metricId: 'total_revenue',
      missingFields: ['totalRevenue'],
      remediationHint: 'Connect a Sales Google Sheet or enter confirmed period revenue.',
    });
  }

  const gpStatus =
    mixedCurrency || totalRev === null || grossMargin === null || grossProfit === null ? 'UNAVAILABLE' : 'CALCULATED';
  if (gpStatus === 'UNAVAILABLE' && !mixedCurrency) {
    const missing = [];
    if (totalRev === null) missing.push('totalRevenue');
    if (grossMargin === null) missing.push('grossMargin');
    dataGaps.push({
      metricId: 'gross_profit',
      missingFields: missing.length > 0 ? missing : ['grossProfit'],
      remediationHint: 'Provide both totalRevenue and grossMargin % to compute Gross Profit.',
    });
  }

  const gmStatus = grossMargin === null ? 'UNAVAILABLE' : 'CALCULATED';
  if (grossMargin === null) {
    dataGaps.push({
      metricId: 'gross_margin',
      missingFields: ['grossMargin'],
      remediationHint: 'Supply Gross Margin % in Sales Sheets or manual period metrics.',
    });
  }

  const detailPvStatus = metricCalculationDetails?.pipeline_value?.calculationStatus;
  const pvStatus =
    mixedCurrency || pipelineVal === null
      ? 'UNAVAILABLE'
      : detailPvStatus === 'CALCULATED' || detailPvStatus === 'ESTIMATED'
        ? detailPvStatus
        : 'ESTIMATED';
  if (pipelineVal === null && !mixedCurrency) {
    dataGaps.push({
      metricId: 'pipeline_value',
      missingFields: ['pipelineValue', 'deal_value'],
      remediationHint: 'Connect a CRM (Zoho, Salesforce, HubSpot, Pipedrive) or CRM Google Sheet with deal_value.',
    });
  }

  const covValid = !mixedCurrency && pipelineVal !== null && totalRev !== null && totalRev > 0 && pipelineCov !== null;
  const covStatus = covValid ? 'CALCULATED' : 'UNAVAILABLE';
  if (!covValid && !mixedCurrency) {
    dataGaps.push({
      metricId: 'pipeline_coverage',
      missingFields: totalRev === 0 ? ['totalRevenue > 0'] : ['pipelineValue', 'totalRevenue'],
      remediationHint:
        totalRev === 0
          ? 'Pipeline Coverage is unavailable when period Total Revenue is 0.'
          : 'Requires both Open Pipeline Value and non-zero Total Revenue.',
    });
  }

  const wrStatus = winRate === null ? 'UNAVAILABLE' : 'CALCULATED';
  if (winRate === null) {
    dataGaps.push({
      metricId: 'win_rate',
      missingFields: ['closed_status'],
      remediationHint: 'Sync closed won/lost CRM opportunities to compute Win Rate.',
    });
  }

  const kpis = [
    {
      metricId: 'total_revenue',
      metricName: 'Total Revenue',
      metricType: 'PERIOD',
      value: mixedCurrency ? null : totalRev,
      previousValue: mixedCurrency ? null : prevRev,
      deltaPct: mixedCurrency ? null : revDelta,
      status: totalRevStatus,
    },
    {
      metricId: 'gross_profit',
      metricName: 'Gross Profit',
      metricType: 'PERIOD',
      value: gpStatus === 'UNAVAILABLE' ? null : grossProfit,
      previousValue: null,
      deltaPct: null,
      status: gpStatus,
    },
    {
      metricId: 'gross_margin',
      metricName: 'Gross Margin',
      metricType: 'COHORT',
      value: grossMargin,
      previousValue: prevMargin,
      deltaPct: null,
      status: gmStatus,
    },
    {
      metricId: 'pipeline_value',
      metricName: 'Open Pipeline Value',
      metricType: 'SNAPSHOT',
      value: mixedCurrency ? null : pipelineVal,
      previousValue: null,
      deltaPct: mixedCurrency ? null : pipeDelta,
      status: pvStatus,
    },
    {
      metricId: 'pipeline_coverage',
      metricName: 'Pipeline Coverage',
      metricType: 'SNAPSHOT',
      value: covValid ? pipelineCov : null,
      previousValue: null,
      deltaPct: covValid ? covDelta : null,
      status: covStatus,
    },
    {
      metricId: 'win_rate',
      metricName: 'Opportunity Win Rate',
      metricType: 'COHORT',
      value: winRate,
      previousValue: null,
      deltaPct: winDelta,
      status: wrStatus,
    },
  ];

  validateCanonicalKpiIntegrity(kpis);

  const recordsCount = analytics.recordsEvaluatedCount ?? 0;
  const anyAvailable = kpis.some((k) => k.status !== 'UNAVAILABLE');
  const anyUnavailable = kpis.some((k) => k.status === 'UNAVAILABLE');

  let dataClassification;
  if (isDemoMode) {
    dataClassification = 'DEMO_DATA';
  } else if ((recordsCount === 0 && !anyAvailable) || !anyAvailable) {
    dataClassification = 'UNAVAILABLE';
  } else if (anyUnavailable || mixedCurrency) {
    dataClassification = 'PARTIAL_DATA';
  } else {
    dataClassification = 'VERIFIED_ACTUALS';
  }

  return { kpis, dataGaps, dataClassification };
}
