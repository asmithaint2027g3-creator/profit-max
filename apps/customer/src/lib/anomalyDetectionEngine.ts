export interface StatisticalAnomaly {
  metricId: string;
  metricName: string;
  observedValue: number;
  expectedBaseline: number;
  absoluteDiff: number;
  percentageDiff: number;
  comparisonPeriod: string;
  detectionMethod: string;
  zScore: number;
  severity: 'high' | 'medium';
  confidence: 'HIGH' | 'MEDIUM';
  dataSource: string;
  businessImpact: string;
  suggestedInvestigation: string;
}

function numOrNull(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function detectStatisticalAnomalies(params: {
  manualHistory: any[];
  trafficTrendSeries?: Array<{ bucket: string; visitors: number }>;
}): StatisticalAnomaly[] {
  const history = Array.isArray(params.manualHistory) ? params.manualHistory : [];
  const anomalies: StatisticalAnomaly[] = [];

  if (history.length >= 3) {
    const latest = history[history.length - 1];
    const baselineRows = history.slice(0, -1);
    const latestPeriod = String(latest?.reportingPeriod || 'Latest Period');
    const sourceLabel = String(latest?.source || 'Workspace Financial History');

    const checks: Array<{
      key: string;
      name: string;
      impactUp: string;
      impactDown: string;
      investigate: string;
    }> = [
      {
        key: 'totalRevenue',
        name: 'Total Revenue',
        impactUp: 'Recognized revenue significantly exceeded historical baseline.',
        impactDown: 'Recognized revenue dropped below historical baseline.',
        investigate: 'Inspect deal closures, discounting, and segment contribution in Revenue Performance.',
      },
      {
        key: 'grossMargin',
        name: 'Gross Margin (%)',
        impactUp: 'Unit margin improved above historical baseline.',
        impactDown: 'Gross margin compressed below historical baseline.',
        investigate: 'Review direct costs (COGS) and product mix in Profitability & Expenses.',
      },
      {
        key: 'marketingSpend',
        name: 'Marketing Spend',
        impactUp: 'Marketing expenditure spiked above historical baseline.',
        impactDown: 'Marketing expenditure contracted below baseline.',
        investigate: 'Verify campaign pacing and CPL efficiency in Ads & Social Intelligence.',
      },
      {
        key: 'monthlyChurn',
        name: 'Monthly Churn (%)',
        impactUp: 'Customer churn rose above historical baseline.',
        impactDown: 'Customer churn improved below baseline.',
        investigate: 'Review at-risk accounts and cohort retention in Customer Intelligence.',
      },
      {
        key: 'winRate',
        name: 'Sales Win Rate (%)',
        impactUp: 'Win rate improved above historical baseline.',
        impactDown: 'Win rate declined below historical baseline.',
        investigate: 'Inspect lost deal reasons and stage bottlenecks in Forecast & Win/Loss.',
      },
    ];

    for (const chk of checks) {
      const observed = numOrNull(latest?.metrics?.[chk.key]);
      if (observed === null) continue;
      const baseVals = baselineRows
        .map((r) => numOrNull(r?.metrics?.[chk.key]))
        .filter((v): v is number => v !== null);
      if (baseVals.length < 2) continue;

      const mean = baseVals.reduce((a, b) => a + b, 0) / baseVals.length;
      const variance = baseVals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / baseVals.length;
      const stdDev = Math.sqrt(variance);
      const absDiff = Number((observed - mean).toFixed(2));
      const pctDiff = mean !== 0 ? Number((((observed - mean) / Math.abs(mean)) * 100).toFixed(1)) : 0;
      const zScore = stdDev > 0 ? Number(((observed - mean) / stdDev).toFixed(2)) : 0;

      if (Math.abs(zScore) >= 1.5 || Math.abs(pctDiff) >= 20) {
        anomalies.push({
          metricId: chk.key,
          metricName: chk.name,
          observedValue: observed,
          expectedBaseline: Number(mean.toFixed(2)),
          absoluteDiff: absDiff,
          percentageDiff: pctDiff,
          comparisonPeriod: `${latestPeriod} vs prior ${baseVals.length}-period mean`,
          detectionMethod: stdDev > 0 ? 'Historical Baseline ± StdDev (Z-Score)' : 'Historical Baseline % Deviation',
          zScore,
          severity: Math.abs(zScore) >= 2.2 || Math.abs(pctDiff) >= 35 ? 'high' : 'medium',
          confidence: baseVals.length >= 6 ? 'HIGH' : 'MEDIUM',
          dataSource: sourceLabel,
          businessImpact: absDiff >= 0 ? chk.impactUp : chk.impactDown,
          suggestedInvestigation: chk.investigate,
        });
      }
    }
  }

  // Website traffic series anomaly detection (requires >= 4 buckets)
  const trafficSeries = Array.isArray(params.trafficTrendSeries) ? params.trafficTrendSeries : [];
  if (trafficSeries.length >= 4) {
    const latestBucket = trafficSeries[trafficSeries.length - 1];
    const baseBuckets = trafficSeries.slice(0, -1).map((b) => Number(b.visitors || 0));
    const mean = baseBuckets.reduce((a, b) => a + b, 0) / baseBuckets.length;
    const variance = baseBuckets.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / baseBuckets.length;
    const stdDev = Math.sqrt(variance);
    const observed = Number(latestBucket.visitors || 0);
    const pctDiff = mean !== 0 ? Number((((observed - mean) / Math.abs(mean)) * 100).toFixed(1)) : 0;
    const zScore = stdDev > 0 ? Number(((observed - mean) / stdDev).toFixed(2)) : 0;
    if (mean > 0 && (Math.abs(zScore) >= 1.8 || Math.abs(pctDiff) >= 30)) {
      anomalies.push({
        metricId: 'visitors',
        metricName: 'Website Visitors',
        observedValue: observed,
        expectedBaseline: Math.round(mean),
        absoluteDiff: Math.round(observed - mean),
        percentageDiff: pctDiff,
        comparisonPeriod: `${latestBucket.bucket} vs prior ${baseBuckets.length}-bucket mean`,
        detectionMethod: 'Historical Baseline ± StdDev (Z-Score)',
        zScore,
        severity: Math.abs(zScore) >= 2.5 ? 'high' : 'medium',
        confidence: baseBuckets.length >= 6 ? 'HIGH' : 'MEDIUM',
        dataSource: 'Website Analytics Series',
        businessImpact: observed >= mean ? 'Website visitor volume surged above baseline.' : 'Website visitor volume dropped below baseline.',
        suggestedInvestigation: 'Inspect Traffic & Acquisition channels and landing pages.',
      });
    }
  }

  return anomalies;
}
