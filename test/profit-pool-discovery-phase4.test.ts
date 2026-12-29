import assert from 'node:assert/strict';
import {
  handleProfitPoolWorkflowList,
  handleProfitPoolWorkflowRun,
  handleProfitPoolWorkflowStatus,
} from '../api/_lib/customer-handlers/profitPoolWorkflowHandler.js';
import { profitPoolMonitorAdminHandler } from '../api/_lib/admin-handlers/profitPoolMonitor.js';
import { ProfitPoolWorkflowOrchestrator } from '../api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { EXECUTION_STATUS } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionStatus.js';

function createMockRes() {
  const out = { statusCode: 0, body: null as any };
  const res = {
    status(code: number) {
      out.statusCode = code;
      return this;
    },
    json(payload: any) {
      out.body = payload;
      return this;
    },
  };
  return { out, res };
}

async function testCustomerWorkflowStatusAndTenantIsolation() {
  const store = new Map<string, any[]>();
  const upsertEntities = async (tenantId: string, records: any[]) => {
    const existing = store.get(tenantId) || [];
    for (const r of records) {
      existing.push({
        id: `ent_${existing.length + 1}`,
        tenantId,
        providerRecordId: r.providerRecordId,
        updatedAt: r.sourceTimestamp,
        payload: r.payload,
      });
    }
    store.set(tenantId, existing);
    return { persistedToSupabase: false, storageMode: 'MEMORY_FALLBACK' };
  };
  const listEntities = async (tenantId: string) => store.get(tenantId) || [];

  const fakeAgents = {
    A1: { async execute() { return { agentId: 'A1', status: EXECUTION_STATUS.COMPLETED, activities: [], output: { company_name: 'Acme', website_url: 'https://acme.example' }, errors: [] }; } },
    A3: { async execute() { return { agentId: 'A3', status: EXECUTION_STATUS.UNAVAILABLE, activities: [], output: { status: 'UNAVAILABLE', validated_findings: [], data_gaps: [] }, errors: [] }; } },
    A5: { async execute() { return { agentId: 'A5', status: EXECUTION_STATUS.UNAVAILABLE, activities: [], output: { evidence_status: 'UNAVAILABLE', direct_competitors: [] }, errors: [] }; } },
    A6: { async execute() { return { agentId: 'A6', status: EXECUTION_STATUS.UNAVAILABLE, activities: [], output: { status: 'UNAVAILABLE', collected_signals: [] }, errors: [] }; } },
    A4: { async execute() { return { agentId: 'A4', status: EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS, activities: [], output: null, errors: [] }; } },
    A2: { async execute() { return { agentId: 'A2', status: EXECUTION_STATUS.COMPLETED, activities: [], output: { market_definition: {}, opportunities: [{ opportunity_name: 'Pool 1', weighted_score: 75 }], assumptions: [], evidence_status: 'PRELIMINARY' }, errors: [] }; } },
    A7: { async execute() { return { agentId: 'A7', status: EXECUTION_STATUS.COMPLETED, activities: [], output: { primary_segments: [], four_layer_icp: {}, icp_mode: 'PROVISIONAL' }, errors: [] }; } },
    A8: { async execute() { return { agentId: 'A8', status: EXECUTION_STATUS.COMPLETED, activities: [], output: { ranked_profit_pools: [{ rank: 1, opportunity_name: 'Pool 1', composite_score: 60 }] }, errors: [] }; } },
  };

  // 1. Start DAG workflow for tenant_alpha
  const runRes = createMockRes();
  await handleProfitPoolWorkflowRun(
    { body: { websiteUrl: 'https://acme.example', mode: 'dag' } } as any,
    runRes.res as any,
    'tenant_alpha',
    {
      rateLimiter: async () => ({ allowed: true, resetAfterSeconds: 60 }),
      aiClientFactory: () => null,
      orchestratorFactory: () => new ProfitPoolWorkflowOrchestrator({ agents: fakeAgents }),
      upsertEntities: upsertEntities as any,
    }
  );
  assert.equal(runRes.out.statusCode, 200);
  const execId = runRes.out.body.executionId;
  assert.ok(execId);

  // 2. Browser refresh recovery via status endpoint for tenant_alpha
  const statusOk = createMockRes();
  await handleProfitPoolWorkflowStatus(
    { query: { executionId: execId } } as any,
    statusOk.res as any,
    'tenant_alpha',
    { listEntities: listEntities as any }
  );
  assert.equal(statusOk.out.statusCode, 200);
  assert.equal(statusOk.out.body.workflow.executionId, execId);

  // 3. Cross-tenant isolation: tenant_beta cannot access tenant_alpha's executionId
  const statusCrossTenant = createMockRes();
  await handleProfitPoolWorkflowStatus(
    { query: { executionId: execId } } as any,
    statusCrossTenant.res as any,
    'tenant_beta',
    { listEntities: listEntities as any }
  );
  assert.equal(statusCrossTenant.out.statusCode, 404);

  // 4. List runs for tenant_alpha includes DAG run
  const listRes = createMockRes();
  await handleProfitPoolWorkflowList({} as any, listRes.res as any, 'tenant_alpha', { listEntities: listEntities as any });
  assert.equal(listRes.out.statusCode, 200);
  assert.equal(listRes.out.body.runs.length, 1);
  console.log('✓ Customer DAG start, browser refresh status recovery, and tenant isolation passed');
}

async function testAdminMonitorAndAuthorization() {
  // 1. Unauthorized admin blocked
  const unauthRes = createMockRes();
  await profitPoolMonitorAdminHandler(
    { method: 'GET' } as any,
    unauthRes.res as any,
    {
      requirePerm: async (_req, res) => {
        res.status(403).json({ error: 'Forbidden' });
        return null;
      },
    }
  );
  assert.equal(unauthRes.out.statusCode, 403);

  // 2. Authorized admin receives overview, 8 agents, 49 activities, and DAG definition
  const okRes = createMockRes();
  await profitPoolMonitorAdminHandler(
    { method: 'GET' } as any,
    okRes.res as any,
    {
      requirePerm: async () => ({ userId: 'admin_1', role: 'super_admin' } as any),
      listWorkflowRows: async () => [
        {
          id: 'row_1',
          tenant_id: 'tenant_alpha',
          provider_record_id: 'profit_pool_workflow_dag:acme.example',
          updated_at: '2026-12-29T10:00:00Z',
          payload: {
            mode: 'dag',
            executionId: 'ppd_exec_1',
            workflowStatus: 'COMPLETED',
            outputs: { companyProfile: { website_url: 'https://acme.example' } },
            steps: {
              A1: { status: 'COMPLETED', durationMs: 120, retryCount: 0, activities: [{ activityId: 'A1.1', status: 'COMPLETED' }] },
              A4: { status: 'SKIPPED_NO_VERIFIED_INPUTS', durationMs: 0, retryCount: 0, activities: [] },
            },
          },
        },
      ],
    }
  );

  assert.equal(okRes.out.statusCode, 200);
  assert.equal(okRes.out.body.ok, true);
  assert.equal(okRes.out.body.overview.totalExecutions, 1);
  assert.equal(okRes.out.body.overview.totalAgents, 8);
  assert.equal(okRes.out.body.overview.totalActivities, 49);
  assert.equal(okRes.out.body.dagDefinition.length, 8);
  assert.equal(okRes.out.body.executions[0].agents.length, 8);
  assert.equal(okRes.out.body.executions[0].activities.length, 49);
  console.log('✓ Admin monitor authorization, 8-agent/49-activity telemetry, and DAG data passed');
}

async function run() {
  await testCustomerWorkflowStatusAndTenantIsolation();
  await testAdminMonitorAndAuthorization();
  console.log('=== ALL PHASE 4 APPLICATION INTEGRATION TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
