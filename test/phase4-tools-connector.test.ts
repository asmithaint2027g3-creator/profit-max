import assert from 'node:assert/strict';
import { executeCalculation } from '../api/_lib/calculation-engine/index.js';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import {
  buildToolPrefillContext,
  clearToolHistoryMemoryForTest,
  generateToolRecommendations,
  listToolExecutionHistory,
  saveToolExecutionHistory,
  TOOL_METADATA_SPECS,
} from '../api/_lib/customer-handlers/toolDataConnector.js';

async function run() {
  console.log('=== PHASE 4 NINE BUSINESS TOOLS & CONNECTOR TEST SUITE ===');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  clearStandardModelMemoryForTest();
  clearToolHistoryMemoryForTest();

  // 1. All 9 tool metadata specs exist
  assert.equal(Object.keys(TOOL_METADATA_SPECS).length, 9);

  // 2. Connected-data prefill from Standardised Business Entities + Confirmed Workspace
  await upsertStandardEntities('tenant-alpha', [
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'deal-1',
      currency: 'EUR',
      reportingPeriod: 'Q4 2026',
      payload: { deal_value: 40000, closed_status: 'won' },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'deal-2',
      currency: 'EUR',
      reportingPeriod: 'Q4 2026',
      payload: { deal_value: 60000, closed_status: 'lost' },
    },
  ]);

  const prefillT01 = await buildToolPrefillContext({
    tenantId: 'tenant-alpha',
    toolId: 'tool-01',
    manualRecord: { reportingPeriod: 'Q4 2026', currency: 'EUR', metrics: {} },
  });
  assert.equal(prefillT01.availableCount, 3);
  assert.equal(prefillT01.completenessPct, 100);
  assert.equal(prefillT01.reliabilityStatus, 'HIGH_RELIABILITY');
  assert.equal(prefillT01.reportingPeriod, 'Q4 2026');
  assert.equal(prefillT01.currency, 'EUR');
  assert.equal(prefillT01.inputs.find((i) => i.key === 'opportunities')?.value, 2);
  assert.equal(prefillT01.inputs.find((i) => i.key === 'winRate')?.value, 50);
  assert.equal(prefillT01.inputs.find((i) => i.key === 'acv')?.value, 50000);
  assert.equal(prefillT01.inputs.find((i) => i.key === 'acv')?.source, 'CONNECTED_ENTITIES');
  console.log('PASS: Connected-data prefill, source attribution & currency/period propagation');

  // 3. Missing data stays UNAVAILABLE (never coerced to 0)
  const prefillT02 = await buildToolPrefillContext({
    tenantId: 'tenant-alpha',
    toolId: 'tool-02',
    manualRecord: { reportingPeriod: 'Q4 2026', currency: 'EUR', metrics: {} },
  });
  assert.equal(prefillT02.availableCount, 3);
  assert.equal(prefillT02.completenessPct, 75);
  assert.equal(prefillT02.reliabilityStatus, 'PARTIAL_CONNECTED');
  assert.deepEqual(prefillT02.missingInputs, ['cycleDays']);
  assert.equal(prefillT02.inputs.find((i) => i.key === 'cycleDays')?.value, null);
  assert.equal(prefillT02.inputs.find((i) => i.key === 'cycleDays')?.source, 'UNAVAILABLE');
  console.log('PASS: Missing values preserved as null/UNAVAILABLE');

  // 4. Execute all 9 tools + grounded recommendations + history + duplicate-retry protection
  const toolInputs: Record<string, Record<string, number>> = {
    'tool-01': { opportunities: 2, winRate: 50, acv: 50000 },
    'tool-02': { opportunities: 2, winRate: 50, acv: 50000, cycleDays: 45 },
    'tool-03': { salesMarketingSpend: 90000, newCustomers: 10, arpaMonthly: 1500, grossMargin: 80, monthlyChurn: 2 },
    'tool-04': { investment: 50000, annualGain: 150000 },
    'tool-05': { dataHygiene: 4, workflowDocs: 5, telemetry: 7, governance: 8, enablement: 7, execSponsorship: 8 },
    'tool-06': { leadCapture: 5, routing: 6, enrichment: 7, handoff: 4, crmSync: 7, alerts: 6, reporting: 8 },
    'tool-07': { reps: 10, adminHoursPerWeek: 10, hourlyLoadedCost: 80 },
    'tool-08': { prospecting: 6, qualification: 7, discovery: 5, proposals: 6, approvals: 4, forecasting: 7, onboarding: 6, renewals: 5 },
    'tool-09': { icp: 8, positioning: 7, demandGen: 6, pipelineMgmt: 5, salesPlaybooks: 6, pricing: 7, revops: 6, enablement: 7, retention: 8, leadership: 8 },
  };

  for (const [toolId, inputData] of Object.entries(toolInputs)) {
    const exec = executeCalculation({
      tenantId: 'tenant-alpha',
      engineKind: 'tool',
      toolOrModelId: toolId,
      inputData,
      inputSource: 'manual',
    });
    assert.equal(exec.executionStatus, 'COMPLETED', `${toolId} failed execution`);
    const recs = generateToolRecommendations(exec, prefillT01);
    assert.ok(recs.length >= 1, `${toolId} should produce grounded recommendations`);
    const saved = await saveToolExecutionHistory(exec, recs);
    assert.equal(saved.persistenceStatus, 'EPHEMERAL_MEMORY_PENDING_MIGRATION');
  }

  // Duplicate retry within 5s should return same executionId
  const execDup = executeCalculation({
    tenantId: 'tenant-alpha',
    engineKind: 'tool',
    toolOrModelId: 'tool-01',
    inputData: toolInputs['tool-01'],
    inputSource: 'manual',
  });
  const savedDup = await saveToolExecutionHistory(execDup, []);
  const t01Hist = await listToolExecutionHistory('tenant-alpha', 'tool-01');
  assert.equal(t01Hist.length, 1);
  assert.equal(savedDup.executionId, t01Hist[0].executionId);
  console.log('PASS: All 9 tools executed, recommendations generated & duplicate-retry guarded');

  // 5. Division-by-zero & invalid input validation
  const badT02 = executeCalculation({
    tenantId: 'tenant-alpha',
    engineKind: 'tool',
    toolOrModelId: 'tool-02',
    inputData: { opportunities: 10, winRate: 25, acv: 10000, cycleDays: 0 },
  });
  assert.equal(badT02.executionStatus, 'VALIDATION_ERROR');

  const badT04 = executeCalculation({
    tenantId: 'tenant-alpha',
    engineKind: 'tool',
    toolOrModelId: 'tool-04',
    inputData: { investment: 0, annualGain: 10000 },
  });
  assert.equal(badT04.executionStatus, 'VALIDATION_ERROR');
  console.log('PASS: Division-by-zero & invalid inputs rejected');

  // 6. Tenant isolation on history & prefill
  const betaHist = await listToolExecutionHistory('tenant-beta');
  assert.equal(betaHist.length, 0);
  const betaPrefill = await buildToolPrefillContext({ tenantId: 'tenant-beta', toolId: 'tool-01' });
  assert.equal(betaPrefill.availableCount, 0);
  assert.equal(betaPrefill.reliabilityStatus, 'INCOMPLETE');
  console.log('PASS: Tenant isolation enforced');

  console.log('ALL 6 PHASE 4 TOOLS & CONNECTOR CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
