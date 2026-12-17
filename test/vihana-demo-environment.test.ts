import assert from 'node:assert/strict';
import { buildCalendarHeatmapData } from '../apps/customer/src/lib/calendarHeatmapEngine';
import { DEFAULT_SHARED_DOMAIN_FILTERS, evaluateDomainIntelligence } from '../apps/customer/src/lib/domainFilterEngine';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod';
import { SUBMENU_DASHBOARDS } from '../apps/customer/src/lib/submenuDashboardConfig';
import fs from 'node:fs';
import path from 'node:path';
import {
  generateVihanaDemoDataset,
  isVihanaDemoUser,
  resolveVihanaDemoActive,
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

runTest('Application-wide Areas A-J demo properties, targetRevenue, and 7 Executive charts data', () => {
  const ds = generateVihanaDemoDataset('Vihaana_V', 20261215, '2026-12-15');
  assert.ok(ds);

  // Area A-J enriched properties
  assert.equal(ds.dataQuality.completenessPct, 100);
  assert.ok(ds.recentExecutions.length >= 4);
  assert.ok(ds.demoSyncHistory.length >= 4);
  assert.ok(ds.documentExtractions.length >= 2);
  assert.ok(ds.reports.length >= 2);
  assert.ok(ds.reports.every((r) => String(r.title).includes('DEMO DATA')));
  assert.equal(ds.demoRevenueIntelligence.dataClassification, 'DEMO_DATA');

  // Every manualHistory record includes targetRevenue
  assert.equal(ds.manualHistory.length, 12);
  for (const row of ds.manualHistory) {
    assert.ok(Number(row.metrics?.targetRevenue) > 0, `Expected targetRevenue > 0 for ${row.reportingPeriod}`);
  }

  // Area F: Targets & Forecasting Revenue Target KPI evaluates from manualHistory
  const targetsCfg = SUBMENU_DASHBOARDS['revenue-profit/targets-forecasting'];
  assert.ok(targetsCfg, 'targets-forecasting config must exist');
  const allTimeWindow = resolveReportingWindow({ preset: 'all_time', customStart: '', customEnd: '' }, new Date('2026-12-15T00:00:00Z'));
  const filters = {
    ...DEFAULT_SHARED_DOMAIN_FILTERS,
    currency: 'INR',
    dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
  };
  const revProfitEval = evaluateDomainIntelligence({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    filters,
    domain: 'revenue-profit',
    now: new Date('2026-12-15T00:00:00Z'),
  });
  const revTargetKpi = targetsCfg.kpis.find((k) => k.id === 'tf_tgt');
  assert.ok(revTargetKpi, 'tf_tgt KPI must exist');
  const revTargetVal = revTargetKpi.getValue({
    evaluation: revProfitEval,
    currency: 'INR',
    manualHistory: ds.manualHistory,
  });
  assert.ok(
    revTargetVal && revTargetVal !== 'Data not available',
    `Revenue Target KPI should be populated, got: ${revTargetVal}`
  );

  // Area A: Executive Overview 7 advanced charts underlying data
  const execState = computeExecutiveOverviewState({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    resolvedWindow: allTimeWindow,
    currency: 'INR',
  });
  assert.ok((execState.current.totalRevenue ?? 0) > 0, 'Waterfall/Forecast/Bullet need revenue > 0');
  assert.ok((execState.cohort.cac ?? 0) > 0 && (execState.cohort.ltv ?? 0) > 0, 'CLV vs CAC Quadrant needs CAC & LTV');
  assert.ok((execState.current.monthlyChurn ?? 0) > 0, 'Cohort Retention Heatmap needs churn');
  assert.ok(execState.revenueByProductSeries.length > 0, 'Treemap/Sankey need revenueByProductSeries');
  assert.ok(execState.revenueByRegionSeries.length > 0, 'Treemap needs revenueByRegionSeries');
});

runTest('Automatic Vihana demo activation, logout, account switching, manual override, and ReportsView wiring', () => {
  // 1. Fresh login as Vihaana_V with no sessionStorage override -> automatically active
  assert.equal(resolveVihanaDemoActive(true, 'Vihaana_V', null), true);
  assert.equal(resolveVihanaDemoActive(true, 'vihaana_v', undefined), true);

  // 2. Non-Vihana account never gets Demo Mode even if sessionStorage had 'on'
  assert.equal(resolveVihanaDemoActive(true, 'Other_Customer', 'on'), false);
  assert.equal(resolveVihanaDemoActive(true, 'admin', null), false);

  // 3. Logout deactivates Demo Mode even for Vihaana_V
  assert.equal(resolveVihanaDemoActive(false, 'Vihaana_V', 'on'), false);
  assert.equal(resolveVihanaDemoActive(false, null, null), false);

  // 4. Manual Exit Demo Mode ('off') and re-enable ('on')
  assert.equal(resolveVihanaDemoActive(true, 'Vihaana_V', 'off'), false);
  assert.equal(resolveVihanaDemoActive(true, 'Vihaana_V', 'on'), true);

  // 5. Verify App.tsx wires ReportsView to effectiveWorkspace and uses resolveVihanaDemoActive
  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'apps/customer/src/App.tsx'),
    'utf8'
  );
  assert.match(appSource, /<ReportsView\s+workspace=\{effectiveWorkspace\}/);
  assert.match(appSource, /resolveVihanaDemoActive\(/);
  assert.doesNotMatch(appSource, /<ReportsView\s+workspace=\{workspace\}/);
  assert.match(appSource, /<AiIntelligencePanel/);

  // 6. Verify CalendarHeatmapSection remains strictly exclusive to Traffic & Acquisition and Lead Analytics
  const domainViewSource = fs.readFileSync(
    path.resolve(process.cwd(), 'apps/customer/src/views/DomainIntelligenceView.tsx'),
    'utf8'
  );
  assert.match(
    domainViewSource,
    /canonicalRoute === 'marketing\/traffic-acquisition' \|\| canonicalRoute === 'crm\/lead-analytics'/
  );
});

runTest('CRM Lead-to-Revenue Attribution, geo breakdown, industry filter, and GA4 key_events fallback', () => {
  const ds = generateVihanaDemoDataset('Vihaana_V', 20261215, '2026-12-15');
  assert.ok(ds);

  const lraCfg = SUBMENU_DASHBOARDS['crm/lead-to-revenue-attribution'];
  assert.ok(lraCfg, 'crm/lead-to-revenue-attribution must be registered');

  const allTimeWindow = resolveReportingWindow({ preset: 'all_time', customStart: '', customEnd: '' }, new Date('2026-12-15T00:00:00Z'));
  const filters = {
    ...DEFAULT_SHARED_DOMAIN_FILTERS,
    currency: 'INR',
    dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
  };

  const crmEval = evaluateDomainIntelligence({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    filters,
    domain: 'crm',
    now: new Date('2026-12-15T00:00:00Z'),
  });
  assert.ok((crmEval.crm.attributedWonRevenue ?? 0) > 0, 'attributedWonRevenue must be > 0');
  assert.ok((crmEval.crm.revenuePerLead ?? 0) > 0, 'revenuePerLead must be > 0');
  assert.ok(crmEval.crm.geoBreakdown.length > 0, 'geoBreakdown must be populated');

  // Industry filter narrows leads
  const saasEval = evaluateDomainIntelligence({
    manualHistory: ds.manualHistory,
    velocityHistory: ds.velocityHistory,
    standardEntities: ds.standardEntities,
    filters: { ...filters, industry: 'SaaS' },
    domain: 'crm',
    now: new Date('2026-12-15T00:00:00Z'),
  });
  assert.ok(saasEval.matchingEntities.length > 0 && saasEval.matchingEntities.length < crmEval.matchingEntities.length);

  // GA4 key_events -> conversions + activeUsers/bounceRate/avgEngagementTime
  const ga4Exec = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [
      {
        id: 'ga4-1',
        entityType: 'website_analytics',
        provider: 'google_analytics_4',
        providerRecordId: 'ga4:1:daily:2026-12-10',
        sourceTimestamp: '2026-12-10T00:00:00Z',
        payload: {
          event_date: '2026-12-10',
          visitors: 500,
          active_users: 420,
          sessions: 600,
          bounce_rate: 41.5,
          avg_engagement_time: 52.3,
          key_events: 18,
        },
      },
    ],
    resolvedWindow: allTimeWindow,
    currency: 'INR',
  });
  assert.equal(ga4Exec.current.conversions, 18);
  assert.equal(ga4Exec.current.activeUsers, 420);
  assert.equal(ga4Exec.current.bounceRate, 41.5);
  assert.equal(ga4Exec.current.avgEngagementTime, 52.3);
});

console.log('\nAll Vihana Demo Environment tests passed.');
