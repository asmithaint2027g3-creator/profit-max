import assert from 'node:assert/strict';
import { computeAaarrrAssessment } from '../apps/customer/src/lib/aaarrrFunnelEngine.js';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod.js';

function run() {
  const now = new Date(2026, 11, 11);
  const win = resolveReportingWindow({ preset: 'last_7_days', customStart: '', customEnd: '' }, now);

  // Dataset 1: Complete 6-stage realistic business dataset
  const entitiesFull = [
    {
      entityType: 'marketing_campaigns',
      provider: 'google_sheets',
      providerRecordId: 'm1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: {
        event_date: '2026-12-08',
        marketingSpend: 20000,
        impressions: 250000,
        reach: 120000,
        clicks: 5000,
        mqls: 60,
      },
    },
    {
      entityType: 'website_analytics',
      provider: 'google_sheets',
      providerRecordId: 'w1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: {
        event_date: '2026-12-09',
        visitors: 10000,
        sessions: 13000,
        engaged_visitors: 3200,
        newLeads: 300,
        organic_visitors: 6000,
      },
    },
    {
      entityType: 'activities',
      provider: 'google_sheets',
      providerRecordId: 'a1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', completed_demos: 45 },
    },
    {
      entityType: 'customers',
      provider: 'google_sheets',
      providerRecordId: 'c1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: {
        event_date: '2026-12-09',
        newCustomers: 10,
        active_customers: 200,
        repeat_customers: 140,
        referring_customers: 6,
        referred_customers: 4,
        arpaMonthly: 2000,
        monthlyChurn: 12, // Retention = 88% (<90% triggers bottleneck)
        expansion_revenue: 15000,
      },
    },
    {
      entityType: 'leads',
      provider: 'google_sheets',
      providerRecordId: 'l-ref-1',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: { event_date: '2026-12-09', referral_leads: 14 },
    },
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'r1',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: { event_date: '2026-12-10', totalRevenue: 250000, grossMargin: 75, salesSpend: 10000 },
    },
    // Previous 7 days revenue for growth comparison
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'r-prev',
      sourceTimestamp: '2026-12-01T00:00:00Z',
      payload: { event_date: '2026-12-01', totalRevenue: 200000 },
    },
  ];

  const out1 = computeAaarrrAssessment({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: entitiesFull,
    resolvedWindow: win,
    currency: 'USD',
    activationMilestone: 'qualified_leads',
  });

  assert.equal(out1.stages.length, 6);
  const [aw, ac, act, ret, ref, rev] = out1.stages;

  // Awareness: impressions 250,000; reach 120,000 (distinct)
  assert.equal(aw.mainNumericValue, 250000);
  assert.equal(aw.supportingKpis.find((k) => k.label === 'Reach')?.value, '120,000');

  // Acquisition: 300 leads / 10,000 visitors = 3%
  assert.equal(ac.mainNumericValue, 300);
  assert.equal(ac.conversionRatePct, 3);

  // Activation (qualified_leads): 60 / 300 = 20% (< 25% triggers weak-activation bottleneck)
  assert.equal(act.mainNumericValue, 60);
  assert.equal(act.conversionRatePct, 20);

  // Configurable milestone -> completed_demos: 45 / 300 = 15%
  const outDemos = computeAaarrrAssessment({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: entitiesFull,
    resolvedWindow: win,
    currency: 'USD',
    activationMilestone: 'completed_demos',
  });
  assert.equal(outDemos.stages[2].mainNumericValue, 45);
  assert.equal(outDemos.stages[2].conversionRatePct, 15);

  // Retention: 88% (lifecycle)
  assert.equal(ret.roleKind, 'LIFECYCLE');
  assert.equal(ret.mainNumericValue, 88);

  // Referral: 6 referring / 200 active = 3% (< 5% triggers low-referral bottleneck)
  assert.equal(ref.roleKind, 'LIFECYCLE');
  assert.equal(ref.conversionRatePct, 3);

  // Revenue: monetary outcome, 250,000 vs 200,000 = +25% growth, conversionRatePct = null
  assert.equal(rev.roleKind, 'MONETARY_OUTCOME');
  assert.equal(rev.mainNumericValue, 250000);
  assert.equal(rev.conversionRatePct, null);
  assert.equal(rev.deltaPct, 25);

  // Bottlenecks
  assert.ok(out1.bottlenecks.recommendations.some((r) => r.id === 'weak-activation'));
  assert.ok(out1.bottlenecks.recommendations.some((r) => r.id === 'retention-risk'));
  assert.ok(out1.bottlenecks.recommendations.some((r) => r.id === 'low-referral'));

  // Dataset 2: Empty / missing data -> never fabricates zeros
  const outEmpty = computeAaarrrAssessment({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [],
    resolvedWindow: win,
    currency: 'USD',
  });
  for (const st of outEmpty.stages) {
    assert.equal(st.availabilityStatus, 'UNAVAILABLE');
    assert.equal(st.mainMetricValue, 'Data not available');
    assert.equal(st.conversionRatePct, null);
  }

  console.log('ALL AAARRR GROWTH FUNNEL TOOL CHECKS PASSED.');
}

run();
