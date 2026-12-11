import assert from 'node:assert/strict';
import { getProviderCredentialStatus, PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers.js';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine.js';
import { getMetricCalculationDetail, METRIC_DEFINITION_REGISTRY } from '../apps/customer/src/lib/metricRegistry.js';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod.js';

function run() {
  // 1. Provider catalog includes HubSpot honestly as awaiting credentials when env vars unset
  assert.ok(PROVIDER_CATALOG.hubspot);
  delete process.env.HUBSPOT_CLIENT_ID;
  const hubStatus = getProviderCredentialStatus('hubspot');
  assert.equal(hubStatus.credentialsConfigured, false);
  assert.ok(hubStatus.missingEnvVars.includes('HUBSPOT_CLIENT_ID'));

  // 2. Marketing CTR, CPC, CPL, ROAS + Profitability + Unified Funnel
  const now = new Date(2026, 11, 11);
  const win = resolveReportingWindow({ preset: 'last_7_days', customStart: '', customEnd: '' }, now);

  const entities = [
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 'w1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: { event_date: '2026-12-08', visitors: 4000, sessions: 5000, page_views: 12000, newLeads: 200 },
    },
    {
      entityType: 'marketing_campaigns',
      provider: 'google_sheets',
      providerRecordId: 'm1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: {
        event_date: '2026-12-08',
        campaign_name: 'Search Q4',
        marketingSpend: 10000,
        impressions: 100000,
        clicks: 2500,
        attributed_revenue: 45000,
      },
    },
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'r1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', totalRevenue: 200000, grossMargin: 70, salesSpend: 10000 },
    },
    {
      entityType: 'customers',
      provider: 'google_sheets',
      providerRecordId: 'c1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', newCustomers: 10, arpaMonthly: 2000, monthlyChurn: 2 },
    },
  ];

  const out = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: entities,
    resolvedWindow: win,
    currency: 'USD',
  });

  assert.equal(out.cohort.ctr, 2.5); // 2500 / 100000 * 100
  assert.equal(out.cohort.cpc, 4); // 10000 / 2500
  assert.equal(out.cohort.cpl, 50); // 10000 / 200
  assert.equal(out.cohort.roas, 4.5); // 45000 / 10000
  assert.equal(out.cohort.grossProfit, 140000); // 200000 * 70%
  assert.equal(out.marketingSeries.length, 1);
  assert.equal(out.profitabilitySeries.length, 1);
  assert.equal(out.unifiedFunnelRows.length, 5);
  assert.equal(out.unifiedFunnelRows[1].conversionPct, 5); // 200 / 4000 * 100

  // 3. ROAS must be null when attributed_revenue is missing (never substitute totalRevenue!)
  const noAttrEntities = entities.map((e) =>
    e.entityType === 'marketing_campaigns'
      ? { ...e, payload: { ...e.payload, attributed_revenue: undefined } }
      : e
  );
  const noAttrOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: noAttrEntities,
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(noAttrOut.cohort.roas, null);

  // 4. Metric Calculation Details Registry
  assert.ok(Object.keys(METRIC_DEFINITION_REGISTRY).length >= 15);
  const revDetail = getMetricCalculationDetail('total_revenue', out, win, 'USD', '2026-12-11T10:00:00Z');
  assert.equal(revDetail.calculationStatus, 'CALCULATED');
  assert.equal(revDetail.recordsUsed, 4);
  assert.ok(revDetail.numerator.includes('200,000'));

  const unavailDetail = getMetricCalculationDetail('roas', noAttrOut, win, 'USD', null);
  assert.equal(unavailDetail.calculationStatus, 'UNAVAILABLE');
  console.log('ALL EXECUTIVE REDESIGN, METRIC REGISTRY, MARKETING, PROFITABILITY & FUNNEL CHECKS PASSED.');
}

run();
