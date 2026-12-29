import assert from 'node:assert/strict';
import { ProfitPoolWorkflowOrchestrator } from '../api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { createAgentRegistry } from '../api/_lib/agents/profit-pool-discovery/shared/AgentRegistry.js';
import { EXECUTION_STATUS } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionStatus.js';
import {
  handleProfitPoolWorkflowRun,
  handleProfitPoolWorkflowStatus,
} from '../api/_lib/customer-handlers/profitPoolWorkflowHandler.js';
import { profitPoolMonitorAdminHandler } from '../api/_lib/admin-handlers/profitPoolMonitor.js';
import { createA1CompanyProfileAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A1CompanyProfileAdapter.js';
import { createA2MarketOpportunityAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A2MarketOpportunityAdapter.js';
import { createA3MarketResearchAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A3MarketResearchAgent.js';
import { createA4MarketSizingAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A4MarketSizingAgent.js';
import { createA5CompetitiveIntelligenceAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A5CompetitiveIntelligenceAgent.js';
import { createA6DemandSignalAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A6DemandSignalAgent.js';
import { createA7IcpDefinitionAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A7IcpAdapter.js';
import { createA8ProfitPoolPrioritisationAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A8ProfitPoolPrioritisationAgent.js';

function createRealWiredOrchestrator({ companyPagesText, crmRecords = [], failRateLimit = false } = {}) {
  const aiClient = {
    provider: 'mock-vaaya',
    model: 'vaaya/free',
    async generateStructuredJson({ systemPrompt }) {
      if (failRateLimit) {
        return { ok: false, errorCode: 'LLM_RATE_LIMITED', errorMessage: 'Rate limited' };
      }
      const lowerPrompt = String(systemPrompt || '').toLowerCase();
      if (lowerPrompt.includes('four_layer_icp') || lowerPrompt.includes('icp definition')) {
        return {
          ok: true,
          data: {
            icp_name: 'Mid-Market B2B RevOps Teams',
            recommended_target_customer_definition: 'North American B2B SaaS companies with 100-1000 employees using HubSpot or Salesforce.',
            primary_target_segments: [{ segment_name: 'Mid-Market B2B SaaS', rationale: 'High ACV fit' }],
            secondary_target_segments: [],
            four_layer_icp: {
              firmographic: { industry: ['B2B SaaS'], employee_range: '100-1000' },
              technographic: { crm: ['HubSpot', 'Salesforce'] },
              pain_and_need: { primary_pain: 'Pipeline leakage' },
              economics: { target_acv: '$30k-$80k' },
            },
            positive_fit_indicators: ['Dedicated RevOps lead'],
            negative_fit_indicators: ['No CRM'],
            exclusion_criteria: ['B2C micro-businesses'],
            verified_facts: ['Offers Pipeline Analytics'],
            assumptions: ['CRM adoption correlates with ACV'],
            missing_information: ['churn_rate'],
            confidence: 0.8,
          },
        };
      }
      if (lowerPrompt.includes('market opportunity') || lowerPrompt.includes('identified_opportunities')) {
        return {
          ok: true,
          data: {
            relevant_customer_segments: ['Mid-Market B2B SaaS'],
            market_needs_and_gaps: ['Pipeline leakage and manual forecasting'],
            identified_opportunities: [
              {
                title: 'Mid-Market RevOps Automation',
                category: 'core_expansion',
                target_segment: 'Mid-Market B2B SaaS',
                description: 'Automate pipeline forecasting and ICP scoring for mid-market SaaS.',
                problem_statement: 'Manual pipeline reviews',
                why_now: 'AI-assisted forecasting adoption',
                supporting_evidence: [{ page_url: 'https://research.example/1', excerpt: 'RevOps market grew 22%' }],
                scores: {
                  market_relevance: 4,
                  demand_evidence: 4,
                  strategic_fit: 5,
                  revenue_opportunity: 4,
                  competitive_advantage: 4,
                  implementation_readiness: 4,
                },
              },
            ],
            assumptions: ['Assumed 12-month enterprise sales cycle'],
          },
        };
      }
      if (lowerPrompt.includes('search queries')) {
        return { ok: true, data: { research_questions: ['Q1'], search_queries: ['revops growth'] } };
      }
      if (lowerPrompt.includes('preliminary_findings')) {
        return {
          ok: true,
          data: {
            preliminary_findings: [{ claim: 'RevOps market grew 22%', source_url: 'https://research.example/1', confidence: 0.85 }],
            research_insights: ['Mid-market adoption accelerating.'],
          },
        };
      }
      if (lowerPrompt.includes('company profile') || lowerPrompt.includes('website')) {
        return {
          ok: true,
          data: {
            company_name: 'Acme RevOps',
            industry: 'B2B Revenue Intelligence',
            business_description: 'B2B revenue intelligence and pipeline analytics platform.',
            business_model: 'B2B SaaS Subscription',
            revenue_streams: ['Annual SaaS Subscriptions'],
            products_services: ['Pipeline Analytics', 'ICP Scoring'],
            value_propositions: ['Faster pipeline velocity'],
            target_customers: ['Mid-Market B2B SaaS'],
            location: 'United States',
            evidence: [{ page_url: 'https://acme-revops.example', excerpt: companyPagesText.slice(0, 80) }],
            missing_information: ['founded_year'],
            confidence: 0.85,
          },
        };
      }
      return { ok: true, data: {} };
    },
  };

  const agents = {
    A1: createA1CompanyProfileAgent({
      companyAgent: {
        async run({ websiteUrl, tenantId }) {
          if (websiteUrl.includes('127.0.0.1')) {
            return { ok: false, errorCode: 'SSRF_BLOCKED', errorMessage: 'Private IP blocked' };
          }
          const aiRes = await aiClient.generateStructuredJson({ systemPrompt: 'Company Profile' });
          return {
            ok: true,
            profile: {
              agent_id: 'company_profile_extraction',
              ...aiRes.data,
              website_url: websiteUrl,
              tenant_id: tenantId,
            },
          };
        },
      },
    }),
    A2: createA2MarketOpportunityAgent(),
    A3: createA3MarketResearchAgent(),
    A4: createA4MarketSizingAgent(),
    A5: createA5CompetitiveIntelligenceAgent(),
    A6: createA6DemandSignalAgent(),
    A7: createA7IcpDefinitionAgent(),
    A8: createA8ProfitPoolPrioritisationAgent(),
  };

  return {
    aiClient,
    orchestrator: new ProfitPoolWorkflowOrchestrator({ aiClient, agents, maxConcurrency: 3, maxRetries: 1 }),
    toolConfig: {
      providerName: 'google_cse',
      searchFn: async () => [
        { title: 'RevOps Benchmark', url: 'https://research.example/1', snippet: 'RevOps market grew 22% YoY. Pricing $299/mo.' },
      ],
      extractPageFn: async (url: string) => ({
        ok: true,
        pages: [{ url, text: 'RevOps market grew 22% YoY. Pricing $299/mo.' }],
      }),
      listEntities: async (_tid: string, entityType: string) => {
        return crmRecords.filter((r) => r.entityType === entityType);
      },
    },
  };
}

async function testFull49ActivityRealDagEndToEnd() {
  const registry = createAgentRegistry();
  assert.equal(registry.listAgents().length, 8);
  assert.equal(registry.listActivities().length, 49);

  const { orchestrator, aiClient, toolConfig } = createRealWiredOrchestrator({
    companyPagesText: 'Acme RevOps provides B2B Pipeline Analytics and ICP Scoring.',
    crmRecords: [
      { entityType: 'leads', provider: 'hubspot', sourceTimestamp: new Date().toISOString(), payload: { name: 'Lead 1' } },
      { entityType: 'opportunities', provider: 'hubspot', sourceTimestamp: new Date().toISOString(), payload: { stage: 'closed_won', amount: 45000, industry: 'B2B SaaS' } },
    ],
  });

  const t0 = Date.now();
  const dagRes = await orchestrator.runDag(
    {
      websiteUrl: 'https://acme-revops.example',
      tenantId: 'tenant_e2e_1',
      geography: 'North America',
      objectives: 'Expand mid-market SaaS profit pools',
      sizingInputs: { targetPopulation: 5000, annualArpu: 24000, serviceableShare: 0.2, captureRate: 0.05 },
    },
    { tenantId: 'tenant_e2e_1', aiClient, toolConfig }
  );
  const elapsedMs = Date.now() - t0;

  assert.equal(dagRes.ok, true, `DAG failed at ${dagRes.failedStage}: ${dagRes.errorCode} - ${dagRes.errorMessage}`);
  assert.equal(dagRes.status, EXECUTION_STATUS.COMPLETED);

  // Verify every single one of the 49 activities executed & recorded
  const recordedActivityIds = new Set<string>();
  for (const agentId of ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8']) {
    const step = dagRes.steps[agentId];
    assert.equal(step.status, EXECUTION_STATUS.COMPLETED, `${agentId} expected COMPLETED, got ${step.status}`);
    for (const act of step.activities) {
      recordedActivityIds.add(act.activityId);
      assert.ok(act.startedAt && act.completedAt);
    }
  }
  assert.equal(recordedActivityIds.size, 49, `Expected all 49 activities recorded, got ${recordedActivityIds.size}`);
  assert.equal(dagRes.outputs.marketSizingReport.tam.value, 120000000);
  assert.equal(dagRes.outputs.idealCustomerProfile.icp_mode, 'CUSTOMER_DATA_VALIDATED');
  assert.equal(dagRes.outputs.finalProfitPoolReport.ranked_profit_pools[0].rank, 1);

  // Verify no secret leakage
  const serialized = JSON.stringify(dagRes);
  assert.equal(serialized.includes('vaaya_sk_'), false);
  console.log(`✓ Full 8-agent, 49-activity real DAG E2E passed in ${elapsedMs}ms`);
}

async function testCustomerHandlerPersistenceAndAdminMonitorFlow() {
  const { orchestrator, aiClient, toolConfig } = createRealWiredOrchestrator({
    companyPagesText: 'Acme RevOps provides B2B Pipeline Analytics.',
    crmRecords: [],
  });

  const dbRows: any[] = [];
  const makeRes = () => {
    const out = { statusCode: 0, body: null as any };
    return {
      out,
      res: {
        status(c: number) { out.statusCode = c; return this; },
        json(p: any) { out.body = p; return this; },
      },
    };
  };

  // Customer starts DAG without sizingInputs -> A4 skipped, A7 PROVISIONAL
  const cRun = makeRes();
  await handleProfitPoolWorkflowRun(
    { body: { websiteUrl: 'https://acme-revops.example', mode: 'dag', geography: 'US' } } as any,
    cRun.res as any,
    'tenant_cust_e2e',
    {
      rateLimiter: async () => ({ allowed: true, resetAfterSeconds: 60 }),
      aiClientFactory: () => aiClient as any,
      orchestratorFactory: () => orchestrator,
      upsertEntities: async (tenantId, records) => {
        for (const r of records) {
          dbRows.push({
            id: `ent_${dbRows.length + 1}`,
            tenant_id: tenantId,
            provider_record_id: r.providerRecordId,
            updated_at: r.sourceTimestamp,
            payload: r.payload,
          });
        }
        return { persistedToSupabase: false, storageMode: 'MEMORY_FALLBACK' };
      },
    }
  );
  assert.equal(cRun.out.statusCode, 200);
  assert.equal(cRun.out.body.steps.A4.status, EXECUTION_STATUS.SKIPPED_NO_VERIFIED_INPUTS);
  assert.equal(cRun.out.body.outputs.idealCustomerProfile.icp_mode, 'PROVISIONAL');

  // Customer status recovery
  const cStatus = makeRes();
  await handleProfitPoolWorkflowStatus(
    { query: { executionId: cRun.out.body.executionId } } as any,
    cStatus.res as any,
    'tenant_cust_e2e',
    {
      listEntities: async (tid) =>
        dbRows
          .filter((r) => r.tenant_id === tid)
          .map((r) => ({ id: r.id, providerRecordId: r.provider_record_id, updatedAt: r.updated_at, payload: r.payload })),
    }
  );
  assert.equal(cStatus.out.statusCode, 200);

  // Admin monitor reads persisted execution
  const aMon = makeRes();
  await profitPoolMonitorAdminHandler({ method: 'GET' } as any, aMon.res as any, {
    requirePerm: async () => ({ userId: 'admin_1', role: 'super_admin' } as any),
    listWorkflowRows: async () => dbRows,
  });
  assert.equal(aMon.out.statusCode, 200);
  assert.equal(aMon.out.body.overview.totalExecutions, 1);
  assert.equal(aMon.out.body.executions[0].activities.length, 49);

  // SSRF check via A1
  const ssrfRes = await orchestrator.runDag(
    { websiteUrl: 'http://127.0.0.1', tenantId: 'tenant_cust_e2e' },
    { tenantId: 'tenant_cust_e2e', aiClient, toolConfig }
  );
  assert.equal(ssrfRes.ok, false);
  assert.equal(ssrfRes.errorCode, 'SSRF_BLOCKED');

  // Retry exhaustion check
  const rlSetup = createRealWiredOrchestrator({ companyPagesText: 'Acme', failRateLimit: true });
  const rlRes = await rlSetup.orchestrator.runDag(
    { websiteUrl: 'https://acme-revops.example', tenantId: 'tenant_cust_e2e' },
    { tenantId: 'tenant_cust_e2e', aiClient: rlSetup.aiClient, toolConfig }
  );
  assert.equal(rlRes.ok, false);
  assert.equal(rlRes.status, EXECUTION_STATUS.FAILED);
  console.log('✓ Customer -> Persistence -> Admin Monitor, SSRF block, and Retry exhaustion passed');
}

async function run() {
  await testFull49ActivityRealDagEndToEnd();
  await testCustomerHandlerPersistenceAndAdminMonitorFlow();
  console.log('=== ALL PHASE 5 PROFIT POOL DISCOVERY E2E TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
