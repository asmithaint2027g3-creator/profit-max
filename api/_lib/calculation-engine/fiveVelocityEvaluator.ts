import type { CalculationChartSeries, CalculationOutputKpi, ValidationIssue } from './types.js';

export interface VelocityPeriodRecord {
  reportingPeriod: string;
  previousVisitors?: number | null;
  currentVisitors?: number | null;
  previousLeads?: number | null;
  currentLeads?: number | null;
  previousMqls?: number | null;
  currentMqls?: number | null;
  previousSqls?: number | null;
  currentSqls?: number | null;
  qualifiedOpportunities?: number | null;
  winRatePct?: number | null; // Entered as percentage (0 - 100), converted to winRatePct / 100
  avgDealValue?: number | null;
  avgSalesCycleDays?: number | null;
}

export interface VelocityMetricCardResult {
  key: 'traffic' | 'lead' | 'mql' | 'sql' | 'sales';
  label: string;
  currentValue: number | null;
  previousValue: number | null;
  formattedCurrent: string;
  formattedPrevious: string;
  growthPct: number | null;
  formattedGrowth: string;
  trend: 'UP' | 'DOWN' | 'FLAT' | 'N/A';
  comparisonNote: string;
  calculationPeriod: string;
  unit: string;
}

export interface FiveVelocityOutput {
  reportingPeriod: string;
  normalizedInputs: Record<string, unknown>;
  cards: VelocityMetricCardResult[];
  conversions: {
    leadToMqlPct: number | null;
    mqlToSqlPct: number | null;
    sqlToOpportunityPct: number | null;
  };
  pipelinePerformance: {
    qualifiedOpportunities: number | null;
    winRatePct: number | null;
    avgDealValue: number | null;
    avgSalesCycleDays: number | null;
    dailySalesVelocity: number | null;
    monthlySalesVelocity30d: number | null;
  };
  bottleneck: {
    stage: string;
    reason: string;
  } | null;
  supportingKpis: CalculationOutputKpi[];
  charts: CalculationChartSeries[];
  methodology: string;
  interpretation: string;
  assumptionsAndLimitations: string[];
}

function fmtNum(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return 'Not provided';
  return Math.round(n).toLocaleString('en-US');
}

function fmtUsd(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return 'Not provided';
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

function optNonNeg(
  raw: Record<string, unknown>,
  key: string,
  label: string,
  issues: ValidationIssue[]
): number | null {
  const v = raw[key];
  if (v === undefined || v === null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n) || n < 0) {
    issues.push({ field: key, message: `${label} must be a non-negative finite number.` });
    return null;
  }
  return n;
}

function computeGrowthMetric(
  key: 'traffic' | 'lead' | 'mql' | 'sql',
  label: string,
  unit: string,
  prev: number | null,
  curr: number | null,
  period: string
): VelocityMetricCardResult {
  if (curr === null || prev === null) {
    return {
      key,
      label,
      currentValue: curr,
      previousValue: prev,
      formattedCurrent: fmtNum(curr),
      formattedPrevious: fmtNum(prev),
      growthPct: null,
      formattedGrowth: 'N/A',
      trend: 'N/A',
      comparisonNote: 'Requires both previous-period and current-period values.',
      calculationPeriod: period,
      unit,
    };
  }

  if (prev === 0) {
    return {
      key,
      label,
      currentValue: curr,
      previousValue: prev,
      formattedCurrent: fmtNum(curr),
      formattedPrevious: fmtNum(prev),
      growthPct: null,
      formattedGrowth: 'N/A (0 baseline)',
      trend: curr > 0 ? 'UP' : 'FLAT',
      comparisonNote: 'Growth percentage undefined when previous-period value is 0.',
      calculationPeriod: period,
      unit,
    };
  }

  const growthPct = Number((((curr - prev) / prev) * 100).toFixed(2));
  const trend: 'UP' | 'DOWN' | 'FLAT' =
    growthPct > 0.01 ? 'UP' : growthPct < -0.01 ? 'DOWN' : 'FLAT';

  return {
    key,
    label,
    currentValue: curr,
    previousValue: prev,
    formattedCurrent: fmtNum(curr),
    formattedPrevious: fmtNum(prev),
    growthPct,
    formattedGrowth: `${growthPct >= 0 ? '+' : ''}${growthPct.toFixed(1)}%`,
    trend,
    comparisonNote: '((Current - Previous) / Previous) × 100',
    calculationPeriod: period,
    unit,
  };
}

export function evaluateFiveVelocity(
  raw: Record<string, unknown>
): { issues: ValidationIssue[]; output?: FiveVelocityOutput } {
  const issues: ValidationIssue[] = [];
  const reportingPeriod = String(raw.reportingPeriod || '').trim();
  if (!reportingPeriod) {
    issues.push({ field: 'reportingPeriod', message: 'Reporting period is required.' });
  }

  const previousVisitors = optNonNeg(raw, 'previousVisitors', 'Previous-period visitors', issues);
  const currentVisitors = optNonNeg(raw, 'currentVisitors', 'Current-period visitors', issues);
  const previousLeads = optNonNeg(raw, 'previousLeads', 'Previous-period new leads', issues);
  const currentLeads = optNonNeg(raw, 'currentLeads', 'Current-period new leads', issues);
  const previousMqls = optNonNeg(raw, 'previousMqls', 'Previous-period new MQLs', issues);
  const currentMqls = optNonNeg(raw, 'currentMqls', 'Current-period new MQLs', issues);
  const previousSqls = optNonNeg(raw, 'previousSqls', 'Previous-period new SQLs', issues);
  const currentSqls = optNonNeg(raw, 'currentSqls', 'Current-period new SQLs', issues);

  const qualifiedOpportunities = optNonNeg(raw, 'qualifiedOpportunities', 'Qualified opportunities', issues);
  const winRatePct = optNonNeg(raw, 'winRatePct', 'Win rate (%)', issues);
  if (winRatePct !== null && winRatePct > 100) {
    issues.push({ field: 'winRatePct', message: 'Win rate (%) must be between 0 and 100.' });
  }
  const avgDealValue = optNonNeg(raw, 'avgDealValue', 'Average deal value ($)', issues);
  const avgSalesCycleDays = optNonNeg(raw, 'avgSalesCycleDays', 'Average sales cycle length (days)', issues);
  if (avgSalesCycleDays !== null && avgSalesCycleDays < 1) {
    issues.push({ field: 'avgSalesCycleDays', message: 'Average sales cycle length must be >= 1 day.' });
  }

  const hasAnyMetric = [
    previousVisitors, currentVisitors, previousLeads, currentLeads,
    previousMqls, currentMqls, previousSqls, currentSqls,
    qualifiedOpportunities, winRatePct, avgDealValue, avgSalesCycleDays,
  ].some((v) => v !== null);

  if (!hasAnyMetric) {
    issues.push({ field: 'metrics', message: 'At least one velocity metric input must be provided.' });
  }

  if (issues.length) return { issues };

  const trafficCard = computeGrowthMetric('traffic', 'Traffic Velocity', 'visitors', previousVisitors, currentVisitors, reportingPeriod);
  const leadCard = computeGrowthMetric('lead', 'Lead Velocity', 'leads', previousLeads, currentLeads, reportingPeriod);
  const mqlCard = computeGrowthMetric('mql', 'MQL Velocity', 'MQLs', previousMqls, currentMqls, reportingPeriod);
  const sqlCard = computeGrowthMetric('sql', 'SQL Velocity', 'SQLs', previousSqls, currentSqls, reportingPeriod);

  let dailySalesVelocity: number | null = null;
  let monthlySalesVelocity30d: number | null = null;
  if (
    qualifiedOpportunities !== null &&
    winRatePct !== null &&
    avgDealValue !== null &&
    avgSalesCycleDays !== null
  ) {
    dailySalesVelocity = Number(
      ((qualifiedOpportunities * (winRatePct / 100) * avgDealValue) / avgSalesCycleDays).toFixed(2)
    );
    monthlySalesVelocity30d = Number((dailySalesVelocity * 30).toFixed(2));
  }

  const salesCard: VelocityMetricCardResult = {
    key: 'sales',
    label: 'Sales Velocity',
    currentValue: dailySalesVelocity,
    previousValue: null,
    formattedCurrent: dailySalesVelocity !== null ? `${fmtUsd(dailySalesVelocity)} / day` : 'Not provided',
    formattedPrevious: monthlySalesVelocity30d !== null ? `${fmtUsd(monthlySalesVelocity30d)} / 30d` : 'N/A',
    growthPct: null,
    formattedGrowth:
      winRatePct !== null && avgSalesCycleDays !== null
        ? `${winRatePct}% win · ${avgSalesCycleDays}d cycle`
        : 'Needs 4 pipeline inputs',
    trend: dailySalesVelocity !== null && dailySalesVelocity > 0 ? 'UP' : 'N/A',
    comparisonNote: 'Win Rate entered as percentage (0–100) and converted to decimal (Win Rate / 100).',
    calculationPeriod: reportingPeriod,
    unit: 'USD/day',
  };

  const leadToMqlPct =
    currentLeads !== null && currentLeads > 0 && currentMqls !== null
      ? Number(((currentMqls / currentLeads) * 100).toFixed(2))
      : null;
  const mqlToSqlPct =
    currentMqls !== null && currentMqls > 0 && currentSqls !== null
      ? Number(((currentSqls / currentMqls) * 100).toFixed(2))
      : null;
  const sqlToOpportunityPct =
    currentSqls !== null && currentSqls > 0 && qualifiedOpportunities !== null
      ? Number(((qualifiedOpportunities / currentSqls) * 100).toFixed(2))
      : null;

  // Bottleneck identification strictly from observed data
  let bottleneck: { stage: string; reason: string } | null = null;
  const growthStages = [trafficCard, leadCard, mqlCard, sqlCard].filter((c) => c.growthPct !== null);
  const negativeGrowth = growthStages.sort((a, b) => (a.growthPct! - b.growthPct!))[0];
  const convCandidates: Array<{ stage: string; pct: number }> = [];
  if (leadToMqlPct !== null) convCandidates.push({ stage: 'Lead → MQL Conversion', pct: leadToMqlPct });
  if (mqlToSqlPct !== null) convCandidates.push({ stage: 'MQL → SQL Conversion', pct: mqlToSqlPct });
  if (sqlToOpportunityPct !== null) convCandidates.push({ stage: 'SQL → Opportunity Conversion', pct: sqlToOpportunityPct });

  if (negativeGrowth && negativeGrowth.growthPct! < 0) {
    bottleneck = {
      stage: negativeGrowth.label,
      reason: `${negativeGrowth.label} contracted by ${negativeGrowth.formattedGrowth} in ${reportingPeriod}.`,
    };
  } else if (convCandidates.length > 0) {
    const lowest = convCandidates.sort((a, b) => a.pct - b.pct)[0];
    bottleneck = {
      stage: lowest.stage,
      reason: `Lowest observed funnel conversion stage is ${lowest.stage} at ${lowest.pct.toFixed(1)}%.`,
    };
  }

  const historicalRows = Array.isArray(raw.historicalSeries) ? raw.historicalSeries : [];
  const trendData = [
    ...historicalRows,
    {
      period: reportingPeriod,
      traffic: currentVisitors,
      leads: currentLeads,
      mqls: currentMqls,
      sqls: currentSqls,
      salesVelocityDaily: dailySalesVelocity,
    },
  ];

  const comparisonData = [
    ...(previousVisitors !== null || currentVisitors !== null
      ? [{ stage: 'Visitors', previous: previousVisitors, current: currentVisitors }]
      : []),
    ...(previousLeads !== null || currentLeads !== null
      ? [{ stage: 'Leads', previous: previousLeads, current: currentLeads }]
      : []),
    ...(previousMqls !== null || currentMqls !== null
      ? [{ stage: 'MQLs', previous: previousMqls, current: currentMqls }]
      : []),
    ...(previousSqls !== null || currentSqls !== null
      ? [{ stage: 'SQLs', previous: previousSqls, current: currentSqls }]
      : []),
  ];

  const charts: CalculationChartSeries[] = [
    {
      title: 'Historical Velocity Trends (Visitors, Leads, MQLs, SQLs)',
      subtitle: 'Observed volume across confirmed reporting periods (missing metrics omitted)',
      chartType: 'line',
      xKey: 'period',
      yKeys: [
        { key: 'traffic', label: 'Visitors', color: '#2563EB' },
        { key: 'leads', label: 'Leads', color: '#7C3AED' },
        { key: 'mqls', label: 'MQLs', color: '#059669' },
        { key: 'sqls', label: 'SQLs', color: '#0EA5E9' },
      ],
      data: trendData as Array<Record<string, string | number>>,
    },
    ...(comparisonData.length > 0
      ? [
          {
            title: 'Period Comparison (Previous vs Current Funnel Volumes)',
            subtitle: `Comparison for ${reportingPeriod}`,
            chartType: 'bar' as const,
            xKey: 'stage',
            yKeys: [
              { key: 'previous', label: 'Previous Period', color: '#94A3B8' },
              { key: 'current', label: 'Current Period', color: '#2563EB' },
            ],
            data: comparisonData as Array<Record<string, string | number>>,
          },
        ]
      : []),
  ];

  const cards = [trafficCard, leadCard, mqlCard, sqlCard, salesCard];

  return {
    issues,
    output: {
      reportingPeriod,
      normalizedInputs: {
        reportingPeriod,
        previousVisitors,
        currentVisitors,
        previousLeads,
        currentLeads,
        previousMqls,
        currentMqls,
        previousSqls,
        currentSqls,
        qualifiedOpportunities,
        winRatePct,
        avgDealValue,
        avgSalesCycleDays,
      },
      cards,
      conversions: {
        leadToMqlPct,
        mqlToSqlPct,
        sqlToOpportunityPct,
      },
      pipelinePerformance: {
        qualifiedOpportunities,
        winRatePct,
        avgDealValue,
        avgSalesCycleDays,
        dailySalesVelocity,
        monthlySalesVelocity30d,
      },
      bottleneck,
      supportingKpis: cards.map((c) => ({
        key: `${c.key}_velocity`,
        label: c.label,
        value: c.formattedCurrent,
        numericValue: c.currentValue ?? undefined,
        unit: c.unit,
      })),
      charts,
      methodology:
        'Traffic, Lead, MQL, and SQL percentages are Period-over-Period Growth Rates = ((Current - Previous) / Previous) × 100 (N/A when Previous = 0). Sales Velocity is measured in currency per day = (Qualified Opportunities × (Win Rate % / 100) × Average Deal Value) / Average Sales Cycle Length (Days). Funnel conversion percentages are period-based volume ratios and do not imply cohort conversion.',
      interpretation: bottleneck
        ? `Primary observed bottleneck in ${reportingPeriod}: ${bottleneck.stage} — ${bottleneck.reason}`
        : `Five Velocity Metrics evaluated for ${reportingPeriod}.`,
      assumptionsAndLimitations: [
        'Traffic, Lead, MQL, and SQL growth percentages are period-over-period growth rates; Sales Velocity is measured in USD/day.',
        'Funnel conversion percentages (Lead→MQL, MQL→SQL, SQL→Opportunity) are period-based ratios, not cohort-tracked conversions.',
        'Win rate is entered as a percentage (0–100) and divided by 100 inside the backend calculation engine.',
        'Previous-period values of 0 return N/A for growth percentage rather than dividing by zero; missing metrics are never fabricated.',
      ],
    },
  };
}
