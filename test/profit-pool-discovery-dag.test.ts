import assert from 'node:assert/strict';
import {
  DEFAULT_DAG_DEFINITION,
  ProfitPoolWorkflowOrchestrator,
  validateDagGraph,
} from '../api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { EXECUTION_STATUS } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionStatus.js';
import { handleProfitPoolWorkflowRun } from '../api/_lib/customer-handlers/profitPoolWorkflowHandler.js';

function testDagValidationAndCycleDetection() {
  const valid = validateDagGraph(DEFAULT_DAG_DEFINITION);
  assert.equal(valid.ok, true);
  assert.equal(valid.order[0], 'A1');
  assert.equal(valid.order[valid.order.length - 1], 'A8');

  const missingDep = validateDagGraph([{ id: 'A1', deps: ['A99'] }]);
  assert.equal(missingDep.ok, false);
  assert.equal(missingDep.errorCode, 'INVALID_DAG_DEPENDENCY');

  const cycle = validateDagGraph([
    { id: 'A1', deps: ['A2'] },
    { id: 'A2', deps: ['A1'] },
  ]);
  assert.equal(cycle.ok, false);
  assert.equal(cycle.errorCode, 'CIRCULAR_DEPENDENCY');
  console.log('✓ DAG validation, ordering, and circular dependency rejection passed');
}

function createFakeAgents(overrides = {}) {
  const events = [];
  const makeAgent = (id, fn) => ({
    async execute(input, context) {
      events.push(`${id}:start`);
      const res = await fn(input, context);
      events.push(`${id}:end`);
      return res;
    },
  });

  const baseAgents = {
    A1: makeAgent('A1', async () => ({
      agentId: 'A1',
      status: EXECUTION_STATUS.COMPLETED,
      activities: [{ activityId: 'A1.1', activityName: 'Company Data Collection', status: EXECUTION_STATUS.COMPLETED }],
      output: { company_name: 'Acme', website_url: 'https://acme.example', industry: 'B2B SaaS' },
      errors: [],
    })),
    A3: makeAgent('A3', async () => {
      await new Promise((r) => setTimeout(r, 20));
      return {
        agentId: 'A3',
        status: EXECUTION_STATUS.COMPLETED,
        activities: [{ activityId: 'A3.5', activityName: 'Evidence Validation', status: EXECUTION_STATUS.COMPLETED }],
        output: {
          status: 'COMPLETED',
          validated_findings: [{ claim: 'Market grew 20%', source_url: 'https://src.example/1', confidence: 0.85 }],
        },
        errors: [],
      };
    }),
    A5: makeAgent('A5', async () => {
      await new Promise((r) => setTimeout(r, 20));
      return {
        agentId: 'A5',
        status: EXECUTION_STATUS.UNAVAILABLE,
        activities: [{ activityId: 'A5.1', activityName: 'Competitor Identification', status: EXECUTION_STATUS.UNAVAILABLE }],
        output: { evidence_status: 'UNAVAILABLE', direct_competitors: [], indirect_competitors: [], competitive_gaps: [] },
        errors: [],
      };
    }),
    A6: makeAgent('A6', async () => {
      await new Promise((r) => setTimeout(r, 20));
      return {
        agentId: 'A6',
        status: EXECUTION_STATUS.UNAVAILABLE,
        activities: [{ activityId: 'A6.2', activityName: 'Signal Collection', status: EXECUTION_STATUS.UNAVAILABLE }],
        output: { status: 'UNAVAILABLE', collected_signals: [], limitations: ['No CRM'] },
        errors: [],
      };
    }),
    A4: makeAgent('A4', async () => ({
      agentId: 'A4',
      status: EXECUTION_STATUS.COMPLETED,
      activities: [{ activityId: 'A4.2', activityName: 'TAM Estimation', status: EXECUTION_STATUS.COMPLETED }],
      output: { tam: { value: 1000000 }, sam: { value: 250000 }, som: { value: 25000 } },
      errors: [],
    })),
    A2: makeAgent('A2', async (input) => {
      assert.ok(Array.isArray(input.marketEvidence));
      assert.ok(input.marketEvidence.some((e) => e.page_url === 'https://src.example/1'));
      return {
        agentId: 'A2',
        status: EXECUTION_STATUS.COMPLETED,
        activities: [{ activityId: 'A2.5', activityName: 'Opportunity Evaluation', status: EXECUTION_STATUS.COMPLETED }],
        output: {
          market_definition: { primary_market: 'B2B SaaS' },
          opportunities: [{ opportunity_name: 'Mid-Market Expansion', weighted_score: 80 }],
          assumptions: [],
          evidence_status: 'EVIDENCE_BACKED',
        },
        errors: [],
      };
    }),
    A7: makeAgent('A7', async (input) => {
      assert.ok(input.companyProfile);
      assert.ok(input.marketOpportunityReport);
      return {
        agentId: 'A7',
        status: EXECUTION_STATUS.COMPLETED,
        activities: [{ activityId: 'A7.7', activityName: 'ICP Profile Generation', status: EXECUTION_STATUS.COMPLETED }],
        output: {
          primary_segments: [{ segment_name: 'Mid-Market' }],
          four_layer_icp: { firmographic: {}, technographic: {}, pain_and_need: {}, economics: {} },
          icp_mode: 'PROVISIONAL',
        },
        errors: [],
      };
    }),
    A8: makeAgent('A8', async (input) => {
      assert.ok(input.marketOpportunityReport);
      assert.ok(input.idealCustomerProfile);
      return {
        agentId: 'A8',
        status: EXECUTION_STATUS.COMPLETED,
        activities: [{ activityId: 'A8.7', activityName: 'Final Profit Pool Report', status: EXECUTION_STATUS.COMPLETED }],
        output: {
          consolidated_opportunities: [{ opportunity_name: 'Mid-Market Expansion' }],
          ranked_profit_pools: [{ rank: 1, opportunity_name: 'Mid-Market Expansion', composite_score: 72 }],
          recommendations: [{ rank: 1, action: 'Target Mid-Market' }],
        },
        errors: [],
      };
    }),
    ...overrides,
  };

  return { agents: baseAgents, events };
}

async function testDagParallelConditionalAndEvidencePropagation() {
  const { agents, events } = createFakeAgents();
  const orch = new ProfitPoolWorkflowOrchestrator({ agents, maxConcurrency: 3 });

  // Without sizingInputs -> A4 skipped
  const resNoSizing = await orch.runDag({ websiteUrl: 'https://acme.example', tenantId: 't_dag_1' }, { tenantId: 't_dag_1' });
  assert.equal(resNoSizing.ok, true);
  assert.equal(resNoSizing.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(resNoSizing.steps.A4.status, EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS);
  assert.equal(resNoSizing.steps.A5.status, EXECUTION_STATUS.UNAVAILABLE);
  assert.equal(resNoSizing.steps.A8.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(resNoSizing.outputs.finalProfitPoolReport.ranked_profit_pools[0].rank, 1);

  // Verify A3, A5, A6 started before any of them ended (parallel execution)
  const a3Start = events.indexOf('A3:start');
  const a5Start = events.indexOf('A5:start');
  const a6Start = events.indexOf('A6:start');
  const firstWave2End = Math.min(events.indexOf('A3:end'), events.indexOf('A5:end'), events.indexOf('A6:end'));
  assert.ok(a3Start < firstWave2End && a5Start < firstWave2End && a6Start < firstWave2End, 'Wave 2 agents must run in parallel');

  // With sizingInputs -> A4 executes
  const resWithSizing = await orch.runDag(
    {
      websiteUrl: 'https://acme.example',
      tenantId: 't_dag_1',
      sizingInputs: { targetPopulation: 1000, annualArpu: 1000 },
    },
    { tenantId: 't_dag_1' }
  );
  assert.equal(resWithSizing.steps.A4.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(resWithSizing.outputs.marketSizingReport.tam.value, 1000000);
  console.log('✓ Parallel Wave 2, conditional A4, evidence propagation, and A8 consolidation passed');
}

async function testFailurePropagationRetriesAndTenantIsolation() {
  // 1. Tenant spoofing rejected
  const { agents } = createFakeAgents();
  const orch = new ProfitPoolWorkflowOrchestrator({ agents });
  const spoof = await orch.runDag({ websiteUrl: 'https://acme.example', tenantId: 'evil' }, { tenantId: 'real_tenant' });
  assert.equal(spoof.ok, false);
  assert.equal(spoof.errorCode, 'TENANT_ISOLATION_VIOLATION');

  // 2. A1 failure skips all downstream
  const { agents: failA1Agents } = createFakeAgents({
    A1: {
      async execute() {
        return {
          agentId: 'A1',
          status: EXECUTION_STATUS.FAILED,
          activities: [{ activityId: 'A1.1', activityName: 'Company Data Collection', status: EXECUTION_STATUS.FAILED, errorCode: 'SSRF_BLOCKED' }],
          output: null,
          errors: [{ errorCode: 'SSRF_BLOCKED', errorMessage: 'Blocked' }],
        };
      },
    },
  });
  const failOrch = new ProfitPoolWorkflowOrchestrator({ agents: failA1Agents });
  const failRes = await failOrch.runDag({ websiteUrl: 'http://127.0.0.1', tenantId: 't1' }, { tenantId: 't1' });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.status, EXECUTION_STATUS.FAILED);
  assert.equal(failRes.failedStage, 'A1');
  assert.equal(failRes.steps.A2.status, EXECUTION_STATUS.SKIPPED);
  assert.equal(failRes.steps.A8.status, EXECUTION_STATUS.SKIPPED);

  // 3. Bounded retry on LLM_TIMEOUT
  let a3Attempts = 0;
  const { agents: retryAgents } = createFakeAgents({
    A3: {
      async execute() {
        a3Attempts++;
        if (a3Attempts === 1) {
          return {
            agentId: 'A3',
            status: EXECUTION_STATUS.FAILED,
            activities: [],
            output: null,
            errors: [{ errorCode: 'LLM_TIMEOUT', errorMessage: 'Timed out' }],
          };
        }
        return {
          agentId: 'A3',
          status: EXECUTION_STATUS.COMPLETED,
          activities: [],
          output: { validated_findings: [{ claim: 'Market grew 20%', source_url: 'https://src.example/1', confidence: 0.85 }] },
          errors: [],
        };
      },
    },
  });
  const retryOrch = new ProfitPoolWorkflowOrchestrator({ agents: retryAgents, maxRetries: 1 });
  const retryRes = await retryOrch.runDag({ websiteUrl: 'https://acme.example', tenantId: 't1' }, { tenantId: 't1' });
  assert.equal(retryRes.ok, true);
  assert.equal(retryRes.steps.A3.retryCount, 1);
  console.log('✓ Failure propagation, bounded retries, and tenant isolation passed');
}

async function testHandlerIntegrationAndPersistence() {
  const { agents } = createFakeAgents();
  const persisted = [];
  let statusSent = 0;
  let bodySent = null;
  const res = {
    status(code) {
      statusSent = code;
      return this;
    },
    json(payload) {
      bodySent = payload;
      return this;
    },
  };

  await handleProfitPoolWorkflowRun(
    { body: { websiteUrl: 'https://acme.example', mode: 'dag' } } as any,
    res as any,
    'tenant_handler_1',
    {
      rateLimiter: async () => ({ allowed: true, resetAfterSeconds: 60 }),
      aiClientFactory: () => null,
      orchestratorFactory: () => new ProfitPoolWorkflowOrchestrator({ agents }),
      upsertEntities: async (tenantId, records) => {
        persisted.push({ tenantId, records });
        return { persistedToSupabase: false, storageMode: 'MEMORY_FALLBACK' };
      },
    }
  );

  assert.equal(statusSent, 200);
  assert.equal(bodySent.ok, true);
  assert.ok(bodySent.executionId);
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].tenantId, 'tenant_handler_1');
  assert.equal(persisted[0].records[0].providerRecordId, 'profit_pool_workflow_dag:acme.example');
  console.log('✓ Handler DAG integration and tenant-scoped persistence passed');
}

async function run() {
  testDagValidationAndCycleDetection();
  await testDagParallelConditionalAndEvidencePropagation();
  await testFailurePropagationRetriesAndTenantIsolation();
  await testHandlerIntegrationAndPersistence();
  console.log('=== ALL PHASE 3 PROFIT POOL DISCOVERY DAG TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
