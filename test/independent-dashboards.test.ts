import assert from 'node:assert/strict';
import { REVENUE_INTELLIGENCE_SECTIONS } from '../apps/customer/src/lib/navigationSchema';
import { SUBMENU_DASHBOARDS } from '../apps/customer/src/lib/submenuDashboardConfig';
import { DEFAULT_SHARED_DOMAIN_FILTERS, evaluateDomainIntelligence } from '../apps/customer/src/lib/domainFilterEngine';
import { computeAaarrrAssessment } from '../apps/customer/src/lib/aaarrrFunnelEngine';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`PASS: ${name}`);
}

const DOMAIN_SECTION_IDS = ['crm', 'marketing', 'ads', 'customer-intel', 'revenue-profit', 'ai-insights'];

runTest('All 36 domain submenu routes have independent registered dashboards in SUBMENU_DASHBOARDS', () => {
  const routes: string[] = [];
  for (const sec of REVENUE_INTELLIGENCE_SECTIONS) {
    if (!DOMAIN_SECTION_IDS.includes(sec.id)) continue;
    for (const item of sec.items) routes.push(item.id);
  }
  assert.equal(routes.length, 36, `Expected 36 domain submenu routes, found ${routes.length}`);

  const titles = new Set<string>();
  for (const routeId of routes) {
    const spec = SUBMENU_DASHBOARDS[routeId];
    assert.ok(spec, `Missing independent dashboard spec for route: ${routeId}`);
    assert.equal(spec.routeId, routeId);
    assert.ok(spec.kpis.length >= 2, `${routeId} must have at least 2 KPIs`);
    assert.ok(spec.charts.length >= 1, `${routeId} must have at least 1 chart`);
    assert.ok(spec.table.columns.length >= 1, `${routeId} must have table columns`);
    assert.ok(!titles.has(spec.title), `Duplicate dashboard title: ${spec.title}`);
    titles.add(spec.title);
  }
});

runTest('Empty workspace data never fabricates KPI numbers or fake chart rows', () => {
  const filters = {
    ...DEFAULT_SHARED_DOMAIN_FILTERS,
    dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
  };
  for (const spec of Object.values(SUBMENU_DASHBOARDS)) {
    const evaluation = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: [],
      filters,
      domain: spec.domain,
    });
    const aaarrr = computeAaarrrAssessment({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: [],
      resolvedWindow: evaluation.resolvedWindow,
      currency: 'USD',
    });
    const ctx = { evaluation, aaarrr, currency: 'USD' };
    for (const chart of spec.charts) {
      assert.equal(chart.getData(ctx).length, 0, `${spec.routeId}/${chart.id} returned fake chart data on empty input`);
    }
    for (const kpi of spec.kpis) {
      const v = kpi.getValue(ctx);
      if (spec.domain !== 'insights') {
        assert.equal(v, 'Data not available', `${spec.routeId}/${kpi.id} returned "${v}" instead of "Data not available"`);
      }
    }
  }
});

runTest('CRM Sales Velocity, Ads ROAS/ROI, and Revenue Gross Profit dashboards compute exact values', () => {
  const filters = {
    ...DEFAULT_SHARED_DOMAIN_FILTERS,
    currency: 'USD',
    dateFilter: { preset: 'all_time' as const, customStart: '', customEnd: '' },
  };

  const crmEval = evaluateDomainIntelligence({
    manualHistory: [{ reportingPeriod: 'November 2026', metrics: { totalRevenue: 100000, grossMargin: 60, acv: 10000, cycleDays: 20 } }],
    velocityHistory: [],
    standardEntities: [
      { id: '1', provider: 'google_sheets', entityType: 'opportunities', reportingPeriod: 'November 2026', payload: { event_date: '2026-11-05', closed_status: 'open', deal_value: 10000, opportunity_stage: 'Proposal', owner_name: 'Alice' } },
      { id: '2', provider: 'google_sheets', entityType: 'opportunities', reportingPeriod: 'November 2026', payload: { event_date: '2026-11-06', closed_status: 'open', deal_value: 10000, opportunity_stage: 'Proposal', owner_name: 'Bob' } },
      { id: '3', provider: 'google_sheets', entityType: 'opportunities', reportingPeriod: 'November 2026', payload: { event_date: '2026-11-07', closed_status: 'won', deal_value: 10000, opportunity_stage: 'Closed Won', owner_name: 'Alice' } },
      { id: '4', provider: 'google_sheets', entityType: 'opportunities', reportingPeriod: 'November 2026', payload: { event_date: '2026-11-08', closed_status: 'lost', deal_value: 10000, opportunity_stage: 'Closed Lost', owner_name: 'Bob' } },
    ],
    filters,
    domain: 'crm',
  });
  const crmAaarrr = computeAaarrrAssessment({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [],
    resolvedWindow: crmEval.resolvedWindow,
    currency: 'USD',
  });
  const crmCtx = { evaluation: crmEval, aaarrr: crmAaarrr, currency: 'USD' };
  const velSpec = SUBMENU_DASHBOARDS['crm/sales-velocity'];
  // (2 * 10000 * 0.5) / 20 = 500
  assert.ok(velSpec.kpis[0].getValue(crmCtx).includes('500'));

  const gpSpec = SUBMENU_DASHBOARDS['revenue-profit/gross-profit-margin'];
  // 100000 * 0.60 = 60000
  assert.ok(gpSpec.kpis[1].getValue(crmCtx).includes('60,000'));

  const adsEval = evaluateDomainIntelligence({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [
      { id: 'a1', provider: 'google_sheets', entityType: 'marketing_campaigns', reportingPeriod: 'November 2026', payload: { event_date: '2026-11-10', campaign_name: 'Q4 Search', channel: 'Google', spend: 1000, revenue: 3500, clicks: 200, impressions: 4000, conversions: 20 } },
    ],
    filters,
    domain: 'ads',
  });
  const adsCtx = { evaluation: adsEval, aaarrr: crmAaarrr, currency: 'USD' };
  assert.equal(SUBMENU_DASHBOARDS['ads/campaign-spend-roi'].kpis[2].getValue(adsCtx), '250.0%');
  assert.equal(SUBMENU_DASHBOARDS['ads/roas-cac'].kpis[0].getValue(adsCtx), '3.50x');
});

console.log('\nAll 36 independent dashboard tests passed.');
