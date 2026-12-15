import assert from 'node:assert/strict';
import { buildCalendarHeatmapData } from '../apps/customer/src/lib/calendarHeatmapEngine';
import { DEFAULT_SHARED_DOMAIN_FILTERS, evaluateDomainIntelligence } from '../apps/customer/src/lib/domainFilterEngine';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod';
import { SUBMENU_DASHBOARDS } from '../apps/customer/src/lib/submenuDashboardConfig';
import {
  generateVihanaDemoDataset,
  isVihanaDemoUser,
  VIHANA_TENANT_ID,
} from '../apps/customer/src/lib/vihanaDemoGenerator';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

runTest('Vihana-only isolation blocks all other tenants and allows only Vihaana_V', () => {
  assert.equal(isVihanaDemoUser(VIHANA_TENANT_ID), true);
  assert.equal(isVihanaDemoUser('vihaana_v'), true);
  assert.equal(isVihanaDemoUser('Other_Customer'), false);
  assert.equal(isVihanaDemoUser(''), false);
  assert.equal(isVihanaDemoUser(null), false);

  assert.equal(generateVihanaDemoDataset('Other_Customer'), null);
  assert.equal(generateVihanaDemoDataset('admin'), null);
  assert.equal(generateVihanaDemoDataset(''), null);

  const ds = generateVihanaDemoDataset('Vihaana_V', 20261215);
  assert.ok(ds);
  assert.equal(ds.tenantId, 'Vihaana_V');
  assert.equal(ds.currency, 'INR');
});

runTest('Default today-anchored dataset overlaps Last 30 Days, Last 90 Days, YTD, and All Time', () => {
  const ds = generateVihanaDemoDataset('Vihaana_V', 20261215)!;
  for (const preset of ['last_30_days', 'last_90_days', 'ytd', 'all_time'] as const) {
    const res = evaluateDomainIntelligence({
      manualHistory: ds.manualHistory,
      velocityHistory: ds.velocityHistory,
      standardEntities: ds.standardEntities,
      domain: 'marketing',
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        currency: 'INR',
        dateFilter: { preset, customStart: '', customEnd: '' },
      },
    });
    assert.ok(res.matchingEntities.length > 0, `Expected matching entities for preset ${preset}`);
  }
});

runTest('Generator is deterministic and produces expected domain counts across 12 months', () => {
  const a = generateVihanaDemoDataset('Vihaana_V', 20261215)!;
  const b = generateVihanaDemoDataset('Vihaana_V', 20261215)!;
  assert.equal(a.standardEntities.length, b.standardEntities.length);
  assert.equal(a.manualHistory.length, 12);
  assert.equal(a.velocityHistory.length, 12);
  assert.deepEqual(a.counts, {
    leads: 150,
    contacts: 100,
    opportunities: 50,
    accounts: 30,
    dailyTraffic: 365,
    campaigns: 60,
    monthlyFinancials: 12,
  });
  assert.deepEqual(a.manualHistory, b.manualHistory);
  assert.deepEqual(a.standardEntities[0], b.standardEntities[0]);
  assert.ok(a.standardEntities.every((e) => e.payload?.data_classification === 'DEMO_DATA' && e.payload?.demo_tenant === 'Vihaana_V'));
});

runTest('Executive Overview, all 19 consolidated dashboards, and both Calendar Heatmaps are populated from Vihana demo data', () => {
  const ds = generateVihanaDemoDataset('Vihaana_V', 20261215, '2026-12-15')!;
  const allTimeWindow = resolveReportingWindow({ preset: 'all_time', customStart: '', customEnd: '' }, new Date('2026-12-15T00:00:00Z'));

  const exec = computeExecutiveOverviewState({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    resolvedWindow: allTimeWindow,
    currency: 'INR',
  });
  assert.equal(exec.hasAnyData, true);
  assert.ok(exec.current.totalRevenue && exec.current.totalRevenue > 0);
  assert.ok(exec.revenueTrendSeries.length === 12);

  const filters = {
    ...DEFAULT_SHARED_DOMAIN_FILTERS,
    currency: 'INR',
    dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
  };

  for (const spec of Object.values(SUBMENU_DASHBOARDS)) {
    const evaluation = evaluateDomainIntelligence({
      manualHistory: ds.manualHistory,
      velocityHistory: ds.velocityHistory,
      standardEntities: ds.standardEntities,
      filters,
      domain: spec.domain,
      now: new Date('2026-12-15T00:00:00Z'),
    });
    const ctx = { evaluation, currency: 'INR' };

    for (const chart of spec.charts) {
      const data = chart.getData(ctx);
      assert.ok(data.length > 0, `Expected populated chart ${spec.routeId}/${chart.id} in Vihana demo mode`);
    }
    assert.ok(spec.table.getRows(ctx).length > 0, `Expected populated table on ${spec.routeId}`);
  }

  // Verify both Calendar Heatmaps have daily timestamps and 0 skipped aggregates
  const trafficEval = evaluateDomainIntelligence({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    filters,
    domain: 'marketing',
    now: new Date('2026-12-15T00:00:00Z'),
  });
  const trafficCal = buildCalendarHeatmapData({
    mode: 'traffic',
    metricKey: 'visitors',
    entities: trafficEval.matchingEntities,
    resolvedWindow: allTimeWindow,
  });
  assert.equal(trafficCal.hasAnyDailyTimestamps, true);
  assert.equal(trafficCal.skippedAggregateRecords, 0);
  assert.ok(trafficCal.totalInWindow && trafficCal.totalInWindow > 0);

  const leadEval = evaluateDomainIntelligence({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    filters,
    domain: 'crm',
    now: new Date('2026-12-15T00:00:00Z'),
  });
  const leadCal = buildCalendarHeatmapData({
    mode: 'leads',
    metricKey: 'new_leads',
    entities: leadEval.matchingEntities,
    resolvedWindow: allTimeWindow,
  });
  assert.equal(leadCal.hasAnyDailyTimestamps, true);
  assert.equal(leadCal.skippedAggregateRecords, 0);
  assert.equal(leadCal.totalInWindow, 150);
});

console.log('\nAll Vihana Demo Environment tests passed.');
