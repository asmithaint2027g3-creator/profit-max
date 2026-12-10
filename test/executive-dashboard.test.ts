import assert from 'node:assert/strict';
import {
  APEX_DEMO_RECORDS,
  isVihanaDemoAccount,
  parseReportingPeriodSortKey,
  sortManualHistoryChronologically,
  VIHANA_DEMO_TENANT_ID,
} from '../api/_lib/customer-handlers/demoDataset.js';
import { computeKpiLibrary } from '../api/_lib/customer-handlers/kpiIntelligenceLibrary.js';
import { buildRoleDashboardPayload } from '../api/_lib/customer-handlers/roleDashboards.js';

async function run() {
  console.log('=== EXECUTIVE DASHBOARD DATA & MULTI-PERIOD TEST SUITE ===');

  // 1. Verify Apex Growth Solutions demo dataset values & INR currency
  assert.equal(APEX_DEMO_RECORDS.length, 2);
  assert.equal(APEX_DEMO_RECORDS[0].reportingPeriod, 'October 2026');
  assert.equal(APEX_DEMO_RECORDS[0].currency, 'INR');
  assert.equal(APEX_DEMO_RECORDS[0].metrics.totalRevenue, 800000);
  assert.equal(APEX_DEMO_RECORDS[1].reportingPeriod, 'November 2026');
  assert.equal(APEX_DEMO_RECORDS[1].currency, 'INR');
  assert.equal(APEX_DEMO_RECORDS[1].metrics.totalRevenue, 1000000);
  console.log('PASS: Apex Growth Solutions Oct & Nov 2026 INR dataset verified');

  // 2. Chronological sorting across 3 periods without overwriting earlier records
  const unsorted = [
    { reportingPeriod: 'December 2026', currency: 'INR', metrics: { totalRevenue: 1200000 }, status: 'CONFIRMED', updatedAt: '2026-12-05T00:00:00Z' },
    { reportingPeriod: 'October 2026', currency: 'INR', metrics: { totalRevenue: 800000 }, status: 'CONFIRMED', updatedAt: '2026-10-31T00:00:00Z' },
    { reportingPeriod: 'November 2026', currency: 'INR', metrics: { totalRevenue: 1000000 }, status: 'CONFIRMED', updatedAt: '2026-11-30T00:00:00Z' },
  ];
  const sorted = sortManualHistoryChronologically(unsorted);
  assert.deepEqual(
    sorted.map((r) => r.reportingPeriod),
    ['October 2026', 'November 2026', 'December 2026']
  );
  assert.ok(parseReportingPeriodSortKey('October 2026') < parseReportingPeriodSortKey('November 2026'));
  console.log('PASS: Chronological sorting preserves Oct/Nov/Dec 2026 order');

  // 3. INR currency formatting & KPI calculation accuracy (no USD fallback)
  const kpiRes = computeKpiLibrary({
    metrics: APEX_DEMO_RECORDS[1].metrics,
    reportingPeriod: 'November 2026',
    currency: 'INR',
    dataSource: 'Demonstration Dataset',
  });
  const arrKpi = kpiRes.kpis.find((k) => k.id === 'kpi-arr');
  assert.equal(arrKpi?.status, 'CALCULATED');
  assert.equal(arrKpi?.value, 1000000);
  assert.ok(arrKpi?.formattedValue.startsWith('₹'), `Expected ₹ prefix, got ${arrKpi?.formattedValue}`);
  assert.equal(arrKpi?.formattedValue.includes('$'), false);

  const ltvKpi = kpiRes.kpis.find((k) => k.id === 'kpi-ltv');
  assert.equal(ltvKpi?.status, 'CALCULATED');
  // LTV = (10000 * 0.60) / 0.02 = 300000
  assert.equal(ltvKpi?.value, 300000);
  assert.ok(ltvKpi?.formattedValue.startsWith('₹'));
  console.log('PASS: INR (₹) currency formatting and KPI calculations verified');

  // 4. Role-based executive dashboards (CEO, CFO, CRO, CMO, RevOps) use same canonical metrics
  for (const role of ['ceo', 'cfo', 'cro', 'cmo', 'revops'] as const) {
    const payload = await buildRoleDashboardPayload({
      tenantId: 'demo-apex-tenant',
      platformRole: 'ADMIN',
      requestedRole: role,
      manualMetrics: APEX_DEMO_RECORDS[1].metrics,
      reportingPeriod: 'November 2026',
      currency: 'INR',
      connectedSources: ['Demonstration Dataset'],
    });
    assert.equal(payload.authorized, true);
    if (payload.authorized) {
      assert.equal(payload.currency, 'INR');
      assert.equal(payload.reportingPeriod, 'November 2026');
      assert.ok(payload.kpis.some((k) => k.status === 'CALCULATED'));
      assert.ok(payload.kpis.every((k) => !k.formattedValue.includes('$')));
    }
  }
  console.log('PASS: CEO/CFO/CRO/CMO/RevOps role dashboards consistent in INR');

  // 5. Missing metrics stay MISSING_INPUTS and never coerce to 0
  const missingRes = computeKpiLibrary({
    metrics: { totalRevenue: 800000 },
    reportingPeriod: 'October 2026',
    currency: 'INR',
    dataSource: 'Manual',
  });
  const missingLtv = missingRes.kpis.find((k) => k.id === 'kpi-ltv');
  assert.equal(missingLtv?.status, 'MISSING_INPUTS');
  assert.equal(missingLtv?.value, null);
  assert.ok(missingLtv?.missingInputs.includes('arpaMonthly'));
  console.log('PASS: Missing metrics preserved as null / MISSING_INPUTS');

  // 6. Vihana-only demo restriction & cross-tenant isolation
  assert.equal(VIHANA_DEMO_TENANT_ID, 'Vihaana_V');
  assert.equal(isVihanaDemoAccount('Vihaana_V'), true);
  assert.equal(isVihanaDemoAccount('other_customer_01'), false);
  assert.equal(isVihanaDemoAccount(''), false);

  const otherTenantDash = await buildRoleDashboardPayload({
    tenantId: 'other_customer_01',
    platformRole: 'USER',
    requestedRole: 'ceo',
    manualMetrics: {},
    reportingPeriod: 'Current Period',
    currency: 'USD',
  });
  assert.equal(otherTenantDash.authorized, true);
  if (otherTenantDash.authorized) {
    assert.ok(otherTenantDash.kpis.every((k) => k.status === 'MISSING_INPUTS'));
  }
  console.log('PASS: Vihana-only demo restriction & cross-tenant isolation verified');

  console.log('ALL EXECUTIVE DASHBOARD CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
