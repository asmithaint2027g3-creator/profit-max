import assert from 'node:assert/strict';
import {
  analyzeIcpProfile,
  detectActiveDormantAccounts,
  evaluateClosedLostRevival,
  loadDemandDiscoveryConfig,
  scoreTargetAccounts,
} from '../DemandDiscoveryAgent.js';

const cfg = loadDemandDiscoveryConfig();

const input = {
  tenantId: 'tenant_1',
  currency: 'USD',
  historicalOpportunities: [
    { accountName: 'Won SaaS 1', industry: 'SaaS', country: 'USA', company_size: 120, deal_value: 50000, closed_status: 'won' },
    { accountName: 'Won SaaS 2', industry: 'SaaS', country: 'USA', company_size: 200, deal_value: 70000, closed_status: 'won' },
    { accountName: 'Lost Timing', industry: 'SaaS', country: 'USA', deal_value: 45000, closed_status: 'lost', closed_at: '2026-06-01', loss_reason: 'Budget Timing' },
    { accountName: 'Lost Comp', industry: 'Retail', country: 'UK', deal_value: 20000, closed_status: 'lost', closed_at: '2026-05-01', loss_reason: 'Competitor Lock-in' },
    { accountName: 'Active Stalled', industry: 'SaaS', country: 'USA', deal_value: 55000, opportunity_stage: 'Proposal', updated_at: '2026-08-01T00:00:00Z' },
  ],
  accounts: [
    { accountName: 'Target High', industry: 'SaaS', country: 'USA', deal_value: 60000 },
    { accountName: 'Target Missing', industry: null, country: null, deal_value: null },
  ],
};

// 1. 4-layer ICP with missing technographic -> dataGap, never fabricated
const { icpProfile, segmentWinRates, dataGaps } = analyzeIcpProfile(input);
assert.equal(icpProfile.firmographic.available, true);
assert.equal(icpProfile.technographic.available, false);
assert.equal(icpProfile.businessPain.available, true);
assert.equal(icpProfile.commercialEconomics.available, true);
assert.equal(icpProfile.scoringConfigStatus, 'PENDING_BUSINESS_APPROVAL');
assert.ok(dataGaps.some((g) => g.dimension === 'technographic'));

// 2. Missing evidence never treated as positive evidence
const scored = scoreTargetAccounts({ input, config: cfg, icpProfile, segmentWinRates });
assert.equal(scored[0].accountName, 'Target High');
assert.ok(scored[0].fitScore > 50);
assert.equal(scored[1].accountName, 'Target Missing');
assert.equal(scored[1].fitScore, null);
assert.equal(scored[1].priorityTier, 'UNSCORED');

// 3. Configurable dormant account threshold
const dormant60 = detectActiveDormantAccounts({
  opportunities: input.historicalOpportunities,
  inactivityThresholdDays: 60,
  referenceDateIso: '2026-12-21',
  mixedCurrency: false,
});
assert.equal(dormant60.length, 1);
assert.equal(dormant60[0].accountName, 'Active Stalled');

const dormant200 = detectActiveDormantAccounts({
  opportunities: input.historicalOpportunities,
  inactivityThresholdDays: 200,
  referenceDateIso: '2026-12-21',
  mixedCurrency: false,
});
assert.equal(dormant200.length, 0);

// 4. Separate closed-lost evaluation (disqualifying reason -> NOT_SUITABLE)
const revival = evaluateClosedLostRevival({ opportunities: input.historicalOpportunities, mixedCurrency: false });
assert.equal(revival.length, 2);
assert.equal(revival.find((c) => c.accountName === 'Lost Timing').revivalSuitability, 'HIGH');
assert.equal(revival.find((c) => c.accountName === 'Lost Comp').revivalSuitability, 'NOT_SUITABLE');

console.log('PASS: demand-discovery/tests/analytics.test.js');
