import assert from 'node:assert/strict';
import { AgentValidationError, loadDemandDiscoveryConfig, validateDemandDiscoveryInput } from '../DemandDiscoveryAgent.js';

const cfg = loadDemandDiscoveryConfig();
assert.equal(cfg.agent_identity.agent_id, 'pm_demand_discovery_icp_analyst');

// Valid all_time input
validateDemandDiscoveryInput({
  tenantId: 'tenant_1',
  currency: 'USD',
  reportingPeriod: { preset: 'all_time', label: 'All Time', startDate: null, endDate: null, previousLabel: null },
  historicalOpportunities: [],
  accounts: [],
});

// Missing tenantId -> 401
assert.throws(
  () =>
    validateDemandDiscoveryInput({
      tenantId: '',
      currency: 'USD',
      reportingPeriod: { preset: 'all_time', label: 'All Time', startDate: null, endDate: null, previousLabel: null },
      historicalOpportunities: [],
      accounts: [],
    }),
  (e) => e instanceof AgentValidationError && e.status === 401
);

// Impossible calendar date -> 400
assert.throws(
  () =>
    validateDemandDiscoveryInput({
      tenantId: 'tenant_1',
      currency: 'USD',
      reportingPeriod: { preset: 'custom', label: 'Bad', startDate: '2026-02-30', endDate: '2026-03-01', previousLabel: null },
      historicalOpportunities: [],
      accounts: [],
    }),
  (e) => e instanceof AgentValidationError && e.status === 400
);

// Invalid inactivityThresholdDays -> 400
assert.throws(
  () =>
    validateDemandDiscoveryInput({
      tenantId: 'tenant_1',
      currency: 'USD',
      inactivityThresholdDays: 0,
      reportingPeriod: { preset: 'all_time', label: 'All Time', startDate: null, endDate: null, previousLabel: null },
      historicalOpportunities: [],
      accounts: [],
    }),
  (e) => e instanceof AgentValidationError && e.status === 400
);

console.log('PASS: demand-discovery/tests/validation.test.js');
