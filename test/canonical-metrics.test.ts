import assert from 'node:assert/strict';
import {
  buildDataQualitySummary,
  mergeCanonicalMetrics,
  normalizeMetricRecord,
  resolveCanonicalMetricKey,
} from '../api/_lib/customer-handlers/canonicalMetrics.js';

function run() {
  console.log('=== PHASE 1 CANONICAL METRICS ENGINE TEST SUITE ===');

  // 1. Snake_case <-> camelCase alias resolution
  assert.equal(resolveCanonicalMetricKey('total_revenue'), 'totalRevenue');
  assert.equal(resolveCanonicalMetricKey('Revenue'), 'totalRevenue');
  assert.equal(resolveCanonicalMetricKey('marketing_spend'), 'marketingSpend');
  assert.equal(resolveCanonicalMetricKey('qualified_opportunities'), 'opportunities');
  assert.equal(resolveCanonicalMetricKey('win_rate_pct'), 'winRate');
  assert.equal(resolveCanonicalMetricKey('average_deal_value'), 'acv');
  assert.equal(resolveCanonicalMetricKey('sales_cycle_days'), 'cycleDays');
  console.log('PASS: Snake_case and camelCase alias resolution');

  // 2. Null, undefined, and empty strings are never coerced to 0
  const normNulls = normalizeMetricRecord({
    total_revenue: '$250,000',
    win_rate_pct: null,
    marketing_spend: '',
    qualified_opportunities: undefined,
  });
  assert.equal(normNulls.metrics.totalRevenue, 250000);
  assert.equal(normNulls.metrics.winRate, undefined);
  assert.equal(normNulls.metrics.marketingSpend, undefined);
  assert.equal(normNulls.metrics.opportunities, undefined);
  assert.ok(normNulls.missingCoreMetrics.includes('winRate'));
  console.log('PASS: Missing values preserved as undefined (never coerced to 0)');

  // 3. Validation bounds reject invalid numbers & out-of-range percentages
  const normInvalid = normalizeMetricRecord({
    win_rate_pct: 140,
    total_revenue: -500,
    marketing_spend: 'not-a-number',
  });
  assert.equal(normInvalid.invalidFields.length, 3);
  assert.equal(Object.keys(normInvalid.metrics).length, 0);
  console.log('PASS: Validation bounds and finite number checks');

  // 4. Merging manual + Google Sheets + Zoho CRM deduplicates into canonical keys and derives S&M spend
  const merged = mergeCanonicalMetrics(
    { marketingSpend: 20000, salesSpend: 30000 },
    { total_revenue: 180000, qualified_opportunities: 15, win_rate_pct: 33.3, average_deal_value: 25000 }
  );
  assert.equal(merged.metrics.totalRevenue, 180000);
  assert.equal(merged.metrics.opportunities, 15);
  assert.equal(merged.metrics.winRate, 33.3);
  assert.equal(merged.metrics.acv, 25000);
  assert.equal(merged.metrics.salesMarketingSpend, 50000);
  assert.equal((merged.metrics as any).total_revenue, undefined);
  console.log('PASS: Cross-source merge into single canonical keyspace');

  // 5. Data quality & freshness evaluation
  const freshSummary = buildDataQualitySummary({
    metrics: merged.metrics,
    updatedAt: new Date().toISOString(),
    connectedSources: ['Google Sheets', 'Zoho CRM'],
  });
  assert.equal(freshSummary.freshnessStatus, 'FRESH');
  assert.ok(freshSummary.completenessPct > 0);
  assert.deepEqual(freshSummary.connectedSources, ['Google Sheets', 'Zoho CRM']);

  const staleSummary = buildDataQualitySummary({
    metrics: merged.metrics,
    updatedAt: new Date(Date.now() - 10 * 24 * 3600_000).toISOString(),
    connectedSources: ['Manual / Confirmed Inputs'],
  });
  assert.equal(staleSummary.freshnessStatus, 'STALE');

  const emptySummary = buildDataQualitySummary({
    metrics: {},
    updatedAt: null,
  });
  assert.equal(emptySummary.freshnessStatus, 'NO_DATA');
  assert.equal(emptySummary.completenessPct, 0);
  console.log('PASS: Data quality & freshness status evaluation');

  console.log('ALL 5 PHASE 1 CANONICAL METRICS CHECKS PASSED.');
}

run();
