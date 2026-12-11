import assert from 'node:assert/strict';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine.js';
import {
  REPORTING_PERIOD_OPTIONS,
  resolveReportingWindow,
  validateCustomDateRange,
} from '../apps/customer/src/lib/reportingPeriod.js';

function run() {
  const fixedNow = new Date(2026, 11, 11); // Dec 11, 2026

  // 1. All 12 reporting period presets & partial-period parity
  assert.equal(REPORTING_PERIOD_OPTIONS.length, 12);
  const mtd = resolveReportingWindow({ preset: 'this_month', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(mtd.startDate, '2026-12-01');
  assert.equal(mtd.endDate, '2026-12-11');
  assert.equal(mtd.previousStartDate, '2026-11-01');
  assert.equal(mtd.previousEndDate, '2026-11-11');

  const qtd = resolveReportingWindow({ preset: 'this_quarter', customStart: '', customEnd: '' }, fixedNow);
  assert.equal(qtd.startDate, '2026-10-01');
  assert.equal(qtd.endDate, '2026-12-11');
  assert.equal(qtd.previousStartDate, '2026-07-01');

  const invalidCustom = validateCustomDateRange('2026-12-15', '2026-12-01');
  assert.equal(invalidCustom.valid, false);
  assert.ok(invalidCustom.error?.includes('cannot be after'));
  console.log('PASS 1: All 12 reporting period presets, partial-period parity, & custom range validation verified');

  // 2. Multi-source Google Sheets entities (Traffic, CRM, Marketing, Sales, Customer) + Previous Period comparison
  const entities = [
    // Current 7 days (Dec 5..11, 2026) Traffic
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 't1',
      sourceTimestamp: '2026-12-06T00:00:00Z',
      payload: {
        event_date: '2026-12-06',
        visitors: 1000,
        sessions: 1300,
        page_views: 3500,
        new_visitors: 700,
        returning_visitors: 300,
        organic_visitors: 500,
        direct_visitors: 250,
        paid_visitors: 250,
        landing_page: '/pricing',
        newLeads: 40,
        conversions: 15,
      },
    },
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 't2',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: {
        event_date: '2026-12-10',
        visitors: 1500,
        sessions: 1900,
        page_views: 4800,
        new_visitors: 1000,
        returning_visitors: 500,
        organic_visitors: 800,
        social_visitors: 300,
        paid_visitors: 400,
        landing_page: '/demo',
        newLeads: 60,
        conversions: 25,
      },
    },
    // Soft-deleted row must be excluded
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 't-del',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: { event_date: '2026-12-10', visitors: 99999, is_deleted: true },
    },
    // Previous 7 days (Nov 28..Dec 4, 2026) Traffic
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 't-prev',
      sourceTimestamp: '2026-12-01T00:00:00Z',
      payload: { event_date: '2026-12-01', visitors: 2000, sessions: 2500, page_views: 6000, newLeads: 80 },
    },
    // CRM, Marketing, Sales, Customer
    {
      entityType: 'leads',
      provider: 'google_sheets',
      providerRecordId: 'crm-1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: { event_date: '2026-12-08', lead_name: 'Acme', deal_value: 250000, opportunity_stage: 'Proposal' },
    },
    {
      entityType: 'marketing_campaigns',
      provider: 'google_sheets',
      providerRecordId: 'mkt-1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: { event_date: '2026-12-08', campaign_name: 'Search Q4', marketingSpend: 20000 },
    },
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'sal-1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', totalRevenue: 100000, grossMargin: 75, winRate: 30, salesSpend: 10000 },
    },
    {
      entityType: 'customers',
      provider: 'google_sheets',
      providerRecordId: 'cus-1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', newCustomers: 5, active_customers: 50, arpaMonthly: 2000, monthlyChurn: 2 },
    },
  ];

  const last7 = resolveReportingWindow({ preset: 'last_7_days', customStart: '', customEnd: '' }, fixedNow);
  const out = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: entities,
    resolvedWindow: last7,
    currency: 'USD',
  });

  assert.equal(out.granularity, 'daily');
  assert.equal(out.current.visitors, 2500);
  assert.equal(out.previous.visitors, 2000);
  assert.equal(out.deltas.visitors, 25); // +25%
  assert.equal(out.current.sessions, 3200);
  assert.equal(out.current.pageViews, 8300);
  assert.equal(out.current.websiteLeads, 100);
  assert.equal(out.cohort.visitorToLeadRate, 4); // 100 / 2500 * 100
  assert.equal(out.current.totalRevenue, 100000);
  assert.equal(out.current.marketingSpend, 20000);
  assert.equal(out.snapshot.pipelineValue, 250000);
  assert.equal(out.snapshot.pipelineCoverage, 2.5);
  assert.equal(out.cohort.cac, 6000); // (20000 + 10000) / 5
  assert.equal(out.cohort.retentionPct, 98); // 100 - 2
  assert.equal(out.trafficTrendsSeries.length, 2);
  assert.equal(out.landingPageRows.length, 2);
  assert.equal(out.trafficSourceDistribution.length, 4); // Organic, Direct, Social, Paid
  assert.equal(out.visitorAcquisitionSeries.length, 2); // New & Returning
  assert.equal(out.pipelineDistribution.length, 1);
  assert.ok(out.insights.some((i) => i.includes('2,500 visitors')));
  console.log('PASS 2: Period, Snapshot, Cohort, Traffic KPIs/Charts, & Insights verified');

  // 3. Monthly-only records never fabricated into daily granularity
  const monthlyOnly = computeExecutiveOverviewState({
    manualHistory: [
      { reportingPeriod: 'September 2026', metrics: { totalRevenue: 500000 } },
      { reportingPeriod: 'October 2026', metrics: { totalRevenue: 600000 } },
      { reportingPeriod: 'November 2026', metrics: { totalRevenue: 750000 } },
    ],
    velocityHistory: [],
    standardEntities: [],
    resolvedWindow: resolveReportingWindow({ preset: 'all_time', customStart: '', customEnd: '' }, fixedNow),
    currency: 'INR',
  });
  assert.equal(monthlyOnly.granularity, 'monthly');
  assert.equal(monthlyOnly.forecastAvailable, true);
  assert.equal(monthlyOnly.forecastSeries.length, 6); // 3 actual + 3 future forecast
  console.log('PASS 3: Monthly granularity & 3-period forecast anchoring verified');

  // 4. Empty date window returns unavailable / null (no fabricated numbers)
  const emptyWin = computeExecutiveOverviewState({
    manualHistory: [{ reportingPeriod: 'October 2026', metrics: { totalRevenue: 800000 } }],
    velocityHistory: [],
    standardEntities: entities,
    resolvedWindow: resolveReportingWindow({ preset: 'custom', customStart: '2025-01-01', customEnd: '2025-01-31' }, fixedNow),
    currency: 'USD',
  });
  assert.equal(emptyWin.hasAnyData, false);
  assert.equal(emptyWin.current.totalRevenue, null);
  assert.equal(emptyWin.current.visitors, null);
  assert.equal(emptyWin.forecastAvailable, false);
  console.log('PASS 4: Empty date window returns null/unavailable cleanly');
  console.log('ALL DYNAMIC EXECUTIVE OVERVIEW CHECKS PASSED.');
}

run();
