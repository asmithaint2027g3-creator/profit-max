import assert from 'node:assert/strict';
import { DemandDiscoveryAgent } from '../DemandDiscoveryAgent.js';

const agent = new DemandDiscoveryAgent();

const baseInput = {
  tenantId: 'tenant_dd_1',
  currency: 'USD',
  isDemoMode: false,
  inactivityThresholdDays: 90,
  referenceDateIso: '2026-12-21',
  reportingPeriod: {
    preset: 'last_month',
    label: 'November 2026',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    previousLabel: 'October 2026',
  },
  historicalOpportunities: [
    { accountName: 'A1', industry: 'SaaS', country: 'USA', deal_value: 50000, closed_status: 'won' },
    { accountName: 'A2', industry: 'SaaS', country: 'USA', deal_value: 60000, closed_status: 'won' },
    { accountName: 'A3', industry: 'SaaS', country: 'USA', deal_value: 40000, closed_status: 'won' },
    { accountName: 'A4', industry: 'SaaS', country: 'USA', deal_value: 45000, closed_status: 'won' },
    { accountName: 'A5', industry: 'FinTech', country: 'UK', deal_value: 30000, closed_status: 'lost', loss_reason: 'Budget Timing' },
    { accountName: 'A6', industry: 'SaaS', country: 'USA', deal_value: 55000, opportunity_stage: 'Discovery', updated_at: '2026-08-01T00:00:00Z' },
  ],
  accounts: [
    { accountName: 'Target 1', industry: 'SaaS', country: 'USA', deal_value: 55000 },
  ],
  technographicSignals: [
    { accountName: 'Target 1', tech_stack: ['Cloud-Native'] },
  ],
  painSignals: [
    { accountName: 'Target 1', pain_points: ['Budget Timing'] },
  ],
};

// 1. Repeatable deterministic output
const out1 = await agent.analyze(baseInput);
const out2 = await agent.analyze(baseInput);
assert.equal(out1.agentId, 'pm_demand_discovery_icp_analyst');
assert.equal(out1.tenantId, 'tenant_dd_1');
assert.equal(out1.dataClassification, 'VERIFIED_ACTUALS');
assert.deepEqual(out1.icpProfile, out2.icpProfile);
assert.deepEqual(out1.prioritizedAccounts, out2.prioritizedAccounts);
assert.deepEqual(out1.dormantAccounts, out2.dormantAccounts);
assert.deepEqual(out1.closedLostRevivalCandidates, out2.closedLostRevivalCandidates);

// 2. Empty dataset -> UNAVAILABLE
const emptyOut = await agent.analyze({
  ...baseInput,
  historicalOpportunities: [],
  accounts: [],
  technographicSignals: [],
  painSignals: [],
});
assert.equal(emptyOut.dataClassification, 'UNAVAILABLE');
assert.equal(emptyOut.prioritizedAccounts.length, 0);

// 3. Trusted demo mode
const demoOut = await agent.analyze({ ...baseInput, isDemoMode: true });
assert.equal(demoOut.dataClassification, 'DEMO_DATA');

console.log('PASS: demand-discovery/tests/agent.test.js');
