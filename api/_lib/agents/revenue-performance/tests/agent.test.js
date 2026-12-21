import assert from 'node:assert/strict';
import { AgentValidationError, RevenuePerformanceAgent } from '../RevenuePerformanceAgent.js';

const loggedErrors = [];
const agent = new RevenuePerformanceAgent({
  logger: {
    warn: (msg, meta) => loggedErrors.push({ msg, meta }),
  },
});

const out = await agent.analyze({
  tenantId: 'tenant_modular_1',
  currency: 'INR',
  isDemoMode: false,
  reportingPeriod: {
    preset: 'last_month',
    label: 'November 2026',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    previousLabel: 'October 2026',
  },
  analytics: {
    current: { totalRevenue: 900000, grossMargin: 56 },
    previous: { totalRevenue: 750000, grossMargin: 52 },
    snapshot: { pipelineValue: 4000000, pipelineCoverage: 4.44 },
    cohort: { grossProfit: 504000, winRate: 25 },
    deltas: { totalRevenue: 20 },
    recordsEvaluatedCount: 2,
  },
});

assert.equal(out.agentId, 'pm_revenue_performance_analyst');
assert.equal(out.tenantId, 'tenant_modular_1');
assert.equal(out.dataClassification, 'VERIFIED_ACTUALS');
assert.equal(out.kpis.length, 6);

await assert.rejects(
  () => agent.analyze({ tenantId: '', currency: 'INR', reportingPeriod: { label: 'X' }, analytics: {} }),
  (err) => err instanceof AgentValidationError && err.status === 401
);
assert.equal(loggedErrors.length, 1);
assert.equal(loggedErrors[0].meta.status, 401);

console.log('PASS: agent.test.js (modular executor, server fields & safe error logging)');
