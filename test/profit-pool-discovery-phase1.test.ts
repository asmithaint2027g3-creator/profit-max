import assert from 'node:assert/strict';
import {
  loadAgentConfig,
  loadAllAgentConfigs,
  validateAgentConfig,
  MANDATORY_TEMPLATE_FIELDS,
} from '../api/_lib/agents/profit-pool-discovery/shared/AgentConfigLoader.js';
import {
  createAgentRegistry,
  resolveCanonicalAgentId,
} from '../api/_lib/agents/profit-pool-discovery/shared/AgentRegistry.js';
import {
  validateTenantContext,
  validateAgainstSchema,
} from '../api/_lib/agents/profit-pool-discovery/shared/AgentValidator.js';
import { createExecutionContext } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionContext.js';
import {
  createEvidenceManager,
  FACT_TYPES,
} from '../api/_lib/agents/profit-pool-discovery/shared/EvidenceManager.js';
import {
  normalizeAgentError,
  executeWithRetry,
} from '../api/_lib/agents/profit-pool-discovery/shared/AgentErrorHandler.js';
import { executeActivity } from '../api/_lib/agents/profit-pool-discovery/shared/ActivityExecutor.js';
import { createStandardAgent } from '../api/_lib/agents/profit-pool-discovery/shared/AgentExecutor.js';
import { EXECUTION_STATUS } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionStatus.js';
import { createAgentAiClient } from '../api/_lib/agents/llm-factory/LlmFactory.js';

function testConfigLoadingAndValidation() {
  const all = loadAllAgentConfigs();
  assert.equal(Object.keys(all).length, 8, 'Expected 8 agent configs (A1..A8)');

  for (const [id, cfg] of Object.entries(all)) {
    assert.equal(cfg.agent_id, id);
    for (const field of MANDATORY_TEMPLATE_FIELDS) {
      assert.ok(cfg[field] !== undefined && cfg[field] !== null, `${id} missing ${field}`);
    }
    const validation = validateAgentConfig(cfg);
    assert.equal(validation.ok, true, `${id} validation failed: ${validation.errors.join(', ')}`);
  }

  const invalid = validateAgentConfig({ agent_id: 'A99' });
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.length > 0);
  assert.throws(() => loadAgentConfig('A99'), /Unknown Profit Pool agent ID/);
  console.log('✓ Config loading and validation passed (8/8 configs)');
}

function testAgentAndActivityRegistry() {
  const registry = createAgentRegistry();
  assert.equal(registry.listAgents().length, 8);

  const activities = registry.listActivities();
  assert.equal(activities.length, 49, `Expected 49 activities, got ${activities.length}`);

  const expectedCounts = { A1: 5, A2: 6, A3: 6, A4: 6, A5: 6, A6: 6, A7: 7, A8: 7 };
  for (const [agentId, count] of Object.entries(expectedCounts)) {
    assert.equal(registry.listActivities(agentId).length, count, `${agentId} activity count mismatch`);
  }

  assert.equal(resolveCanonicalAgentId('company_profile_extraction'), 'A1');
  assert.equal(resolveCanonicalAgentId('agent_01'), 'A1');
  assert.equal(resolveCanonicalAgentId('market_opportunity_analysis'), 'A2');
  assert.equal(resolveCanonicalAgentId('agent_02'), 'A2');
  assert.equal(resolveCanonicalAgentId('icp_definition'), 'A7');
  assert.equal(resolveCanonicalAgentId('agent_03'), 'A7');
  assert.equal(registry.getAgent('agent_03')?.agent_id, 'A7');
  assert.equal(registry.getActivity('A4.2')?.classification, 'Deterministic + Reasoning');
  assert.equal(registry.getActivity('A8.5')?.classification, 'Optimization + Goal-Oriented');
  console.log('✓ Agent registry (8 agents) and Activity registry (49 activities) passed');
}

function testTenantIsolationAndContext() {
  const missing = validateTenantContext({}, {});
  assert.equal(missing.ok, false);
  assert.equal(missing.errorCode, 'UNAUTHORIZED_TENANT');

  const spoofed = validateTenantContext({ tenantId: 'tenant_a' }, { tenantId: 'tenant_b' });
  assert.equal(spoofed.ok, false);
  assert.equal(spoofed.errorCode, 'TENANT_ISOLATION_VIOLATION');

  const valid = validateTenantContext({ tenantId: 'tenant_a' }, { tenantId: 'tenant_a' });
  assert.equal(valid.ok, true);
  assert.equal(valid.tenantId, 'tenant_a');

  const ctx = createExecutionContext({ tenantId: 'tenant_a', aiClient: null });
  assert.equal(ctx.tenantId, 'tenant_a');
  assert.ok(ctx.workflowId.startsWith('ppd_wf_'));
  assert.ok(ctx.executionId.startsWith('ppd_exec_'));
  assert.throws(() => createExecutionContext({}), /Authenticated server-side tenantId is required/);
  console.log('✓ Tenant isolation and ExecutionContext passed');
}

function testEvidenceAndInputOutputValidation() {
  const em = createEvidenceManager();
  em.addEvidence({
    source: 'website',
    sourceUrl: 'https://example.com',
    excerpt: 'Enterprise B2B SaaS platform.',
    factType: FACT_TYPES.VERIFIED_FACT,
    confidence: 0.9,
    activityId: 'A1.2',
  });
  em.addAssumption({ statement: 'Assumed 12-month contract cycle.', activityId: 'A4.4' });
  em.addMissingData({ field: 'pricing', reason: 'Not published on website', activityId: 'A5.2' });

  const summary = em.getSummary();
  assert.equal(summary.evidence.length, 1);
  assert.equal(summary.assumptions.length, 1);
  assert.equal(summary.missingData.length, 1);

  const schemaCheck = validateAgainstSchema(
    { websiteUrl: 'https://example.com', tenantId: 't1' },
    { required: ['websiteUrl', 'tenantId'], properties: { websiteUrl: { type: 'string' } } }
  );
  assert.equal(schemaCheck.ok, true);

  const badSchema = validateAgainstSchema(
    { websiteUrl: 123 },
    { required: ['websiteUrl', 'tenantId'], properties: { websiteUrl: { type: 'string' } } }
  );
  assert.equal(badSchema.ok, false);
  assert.equal(badSchema.errors.length, 2);
  console.log('✓ Evidence tracking and input/output schema validation passed');
}

async function testErrorHandlingRetriesAndStandardAgent() {
  const nonRetryable = normalizeAgentError({ errorCode: 'SSRF_BLOCKED', errorMessage: 'Blocked IP' });
  assert.equal(nonRetryable.retryable, false);

  let attempts = 0;
  const retried = await executeWithRetry(
    async () => {
      attempts++;
      if (attempts === 1) throw new Error('Transient');
      return 'ok';
    },
    { maxRetries: 1, baseDelayMs: 1 }
  );
  assert.equal(retried.result, 'ok');
  assert.equal(retried.attempts, 2);

  const ctx = createExecutionContext({ tenantId: 'tenant_1', aiClient: null });
  const actRes = await executeActivity(
    {
      activityId: 'A3.1',
      activityName: 'Test Activity',
      classification: 'Planning',
      run: async () => ({ output: { ok: true } }),
    },
    ctx
  );
  assert.equal(actRes.status, EXECUTION_STATUS.COMPLETED);

  const testAgent = createStandardAgent({
    agentId: 'A3',
    runActivities: async () => ({
      activities: [actRes],
      output: {
        status: 'UNAVAILABLE',
        research_plan: {},
        source_register: [],
        validated_findings: [],
        data_gaps: ['SEARCH_UNCONFIGURED'],
      },
    }),
  });

  const spoofRes = await testAgent.execute({ companyProfile: {}, tenantId: 'evil_tenant' }, ctx);
  assert.equal(spoofRes.status, EXECUTION_STATUS.FAILED);
  assert.equal(spoofRes.errors[0].errorCode, 'TENANT_ISOLATION_VIOLATION');

  const okRes = await testAgent.execute({ companyProfile: {} }, ctx);
  assert.equal(okRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(okRes.agentId, 'A3');
  assert.equal(okRes.metadata.tenantId, 'tenant_1');

  const disabledClient = createAgentAiClient({ preferredProvider: 'none' });
  assert.equal(disabledClient, null);
  console.log('✓ Error handling, retries, standard agent envelope, and LlmFactory passed');
}

async function run() {
  testConfigLoadingAndValidation();
  testAgentAndActivityRegistry();
  testTenantIsolationAndContext();
  testEvidenceAndInputOutputValidation();
  await testErrorHandlingRetriesAndStandardAgent();
  console.log('=== ALL PHASE 1 PROFIT POOL DISCOVERY TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
