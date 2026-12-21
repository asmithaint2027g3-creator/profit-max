import assert from 'node:assert/strict';
import { buildServerControlledKpis } from '../analytics/canonical-kpi-mapper.js';
import { analyzeMarginPerformance } from '../analytics/margin-performance-analysis.js';
import { analyzePipelinePerformance } from '../analytics/pipeline-performance-analysis.js';
import { analyzeRevenuePerformance } from '../analytics/revenue-performance-analysis.js';
import { analyzeRevenueTrend } from '../analytics/trend-analysis.js';

const mapped = buildServerControlledKpis({
  isDemoMode: false,
  analytics: {
    current: { totalRevenue: 100000, grossMargin: 60 },
    previous: { totalRevenue: 80000, grossMargin: 55 },
    snapshot: { pipelineValue: 400000, pipelineCoverage: 4 },
    cohort: { grossProfit: 60000, winRate: 25 },
    deltas: { totalRevenue: 25 },
    recordsEvaluatedCount: 2,
  },
});
assert.equal(mapped.dataClassification, 'VERIFIED_ACTUALS');

const rev = analyzeRevenuePerformance(mapped.kpis, 'Nov 2026', 'USD');
assert.equal(rev.available, true);
assert.ok(rev.summary.includes('USD 100,000'));

const pipe = analyzePipelinePerformance(mapped.kpis, 'USD');
assert.equal(pipe.coverageAvailable, true);
assert.equal(pipe.coverage, 4);

const margin = analyzeMarginPerformance(mapped.kpis, 'USD');
assert.equal(margin.available, true);
assert.equal(margin.grossProfit, 60000);

const trend = analyzeRevenueTrend([
  { period: 'Oct 2026', revenue: 80000 },
  { period: 'Nov 2026', revenue: 100000 },
]);
assert.equal(trend.available, true);
assert.equal(trend.netDelta, 20000);

// Mixed currency sets PARTIAL_DATA and clears currency-denominated KPIs
const mixed = buildServerControlledKpis({
  isDemoMode: false,
  analytics: {
    current: { totalRevenue: 100000, grossMargin: 60 },
    snapshot: { pipelineValue: 400000, pipelineCoverage: 4 },
    cohort: { grossProfit: 60000, winRate: 25 },
    mixedCurrenciesDetected: true,
    recordsEvaluatedCount: 2,
  },
});
assert.equal(mixed.dataClassification, 'PARTIAL_DATA');
assert.equal(mixed.kpis.find((k) => k.metricId === 'total_revenue').status, 'UNAVAILABLE');

console.log('PASS: analytics.test.js (mapper, revenue, pipeline, margin, trend & mixed currency)');
