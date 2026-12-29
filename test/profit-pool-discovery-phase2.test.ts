import assert from 'node:assert/strict';
import { createExecutionContext } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionContext.js';
import { EXECUTION_STATUS } from '../api/_lib/agents/profit-pool-discovery/shared/ExecutionStatus.js';
import { createA3MarketResearchAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A3MarketResearchAgent.js';
import { createA4MarketSizingAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A4MarketSizingAgent.js';
import { createA5CompetitiveIntelligenceAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A5CompetitiveIntelligenceAgent.js';
import { createA6DemandSignalAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A6DemandSignalAgent.js';
import { createA7IcpDefinitionAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A7IcpAdapter.js';
import { createA8ProfitPoolPrioritisationAgent } from '../api/_lib/agents/profit-pool-discovery/agents/A8ProfitPoolPrioritisationAgent.js';

const SAMPLE_COMPANY_PROFILE = {
  company_name: 'Acme RevOps',
  website_url: 'https://acme-revops.example',
  industry: 'B2B Revenue Intelligence SaaS',
  location: 'North America',
  products_services: ['Pipeline Analytics', 'ICP Scoring'],
  target_customers: ['Mid-Market B2B SaaS'],
};

const SAMPLE_OPPORTUNITY_REPORT = {
  market_definition: { primary_market: 'B2B Revenue Intelligence' },
  opportunities: [
    { opportunity_name: 'Mid-Market RevOps Automation', weighted_score: 82, target_segment: 'Mid-Market SaaS' },
    { opportunity_name: 'Mid-Market RevOps Automation', weighted_score: 82, target_segment: 'Mid-Market SaaS' }, // duplicate
    { opportunity_name: 'Enterprise Revenue Governance', weighted_score: 68, target_segment: 'Enterprise' },
  ],
  assumptions: [],
  evidence_status: 'PRELIMINARY',
};

function createMockAiClient(handler) {
  return {
    provider: 'mock-vaaya',
    model: 'vaaya/free',
    async generateStructuredJson(params) {
      return handler(params);
    },
  };
}

async function testA3MarketResearch() {
  const a3 = createA3MarketResearchAgent();

  // 1. Unconfigured search returns UNAVAILABLE without fabrication
  const ctxUnconf = createExecutionContext({
    tenantId: 't_a3',
    aiClient: null,
    toolConfig: {},
  });
  const unconfRes = await a3.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxUnconf);
  assert.equal(unconfRes.status, EXECUTION_STATUS.UNAVAILABLE);
  assert.equal(unconfRes.activities.length, 6);
  assert.equal(unconfRes.output.status, 'UNAVAILABLE');
  assert.equal(unconfRes.output.validated_findings.length, 0);

  // 2. Configured search + evidence validation (rejects ungrounded URL)
  const ctxConf = createExecutionContext({
    tenantId: 't_a3',
    aiClient: createMockAiClient(async ({ systemPrompt }) => {
      if (systemPrompt.includes('search queries')) {
        return { ok: true, data: { research_questions: ['Q1'], search_queries: ['revops market trends'] } };
      }
      return {
        ok: true,
        data: {
          preliminary_findings: [
            { claim: 'RevOps adoption grew 28%', source_url: 'https://research.example/revops', confidence: 0.85 },
            { claim: 'Fake claim', source_url: 'https://fabricated.example/none', confidence: 0.9 },
          ],
          research_insights: ['Strong mid-market adoption.'],
        },
      };
    }),
    toolConfig: {
      providerName: 'google_cse',
      searchFn: async () => [
        { title: 'RevOps Report', url: 'https://research.example/revops', snippet: 'RevOps adoption grew 28% YoY.' },
      ],
      extractPageFn: async (url) => ({ ok: true, pages: [{ url, text: 'RevOps adoption grew 28% YoY in B2B.' }] }),
    },
  });
  const confRes = await a3.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxConf);
  assert.equal(confRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(confRes.output.validated_findings.length, 1);
  assert.equal(confRes.output.validated_findings[0].reliability_tier, 'HIGH');
  assert.ok(confRes.output.data_gaps.some((g) => g.includes('rejected')));
  console.log('✓ A3 Market Research (6 activities + evidence validation + unavailable handling) passed');
}

async function testA4MarketSizing() {
  const a4 = createA4MarketSizingAgent();

  // 1. Missing inputs -> null TAM/SAM/SOM & UNAVAILABLE
  const ctx = createExecutionContext({ tenantId: 't_a4', aiClient: null });
  const missingRes = await a4.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctx);
  assert.equal(missingRes.status, EXECUTION_STATUS.UNAVAILABLE);
  assert.equal(missingRes.activities.length, 6);
  assert.equal(missingRes.output.tam, null);
  assert.equal(missingRes.output.sam, null);
  assert.equal(missingRes.output.som, null);

  // 2. Deterministic bottom-up math
  const okRes = await a4.execute(
    {
      companyProfile: SAMPLE_COMPANY_PROFILE,
      sizingInputs: {
        currency: 'USD',
        targetPopulation: 10000,
        annualArpu: 12000,
        serviceableShare: 0.25,
        captureRate: 0.05,
        horizonYears: 3,
      },
    },
    ctx
  );
  assert.equal(okRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(okRes.output.tam.value, 120000000);
  assert.equal(okRes.output.sam.value, 30000000);
  assert.equal(okRes.output.som.value, 1500000);
  assert.equal(okRes.output.validation_errors.length, 0);
  console.log('✓ A4 Market Sizing (6 activities + deterministic math + null handling) passed');
}

async function testA5CompetitiveIntelligence() {
  const a5 = createA5CompetitiveIntelligenceAgent();

  // 1. No search & no knownCompetitors -> UNAVAILABLE
  const ctxUnconf = createExecutionContext({ tenantId: 't_a5', aiClient: null, toolConfig: {} });
  const unconfRes = await a5.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxUnconf);
  assert.equal(unconfRes.status, EXECUTION_STATUS.UNAVAILABLE);
  assert.equal(unconfRes.activities.length, 6);
  assert.equal(unconfRes.output.direct_competitors.length, 0);

  // 2. Verified competitor extraction with pricing extraction
  const ctxConf = createExecutionContext({
    tenantId: 't_a5',
    aiClient: null,
    toolConfig: {
      providerName: 'brave',
      searchFn: async () => [
        { title: 'RivalAI', url: 'https://rival.example', snippet: 'Enterprise RevOps platform starting at $499/mo.' },
      ],
      extractPageFn: async (url) => ({
        ok: true,
        pages: [{ url, text: 'RivalAI offers pipeline forecasting starting at $499/mo.' }],
      }),
    },
  });
  const okRes = await a5.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxConf);
  assert.equal(okRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(okRes.output.direct_competitors.length, 1);
  assert.equal(okRes.output.direct_competitors[0].verified_pricing, '$499/mo');
  console.log('✓ A5 Competitive Intelligence (6 activities + verified pricing + unavailable handling) passed');
}

async function testA6DemandSignalAnalysis() {
  const a6 = createA6DemandSignalAgent();

  // 1. Disconnected tenant sources & unconfigured search
  const ctxEmpty = createExecutionContext({
    tenantId: 't_a6_empty',
    aiClient: null,
    toolConfig: { listEntities: async () => [] },
  });
  const emptyRes = await a6.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxEmpty);
  assert.equal(emptyRes.status, EXECUTION_STATUS.UNAVAILABLE);
  assert.equal(emptyRes.activities.length, 6);
  assert.ok(emptyRes.output.limitations.length >= 4);

  // 2. Tenant-isolated connected CRM/campaign signals
  const ctxConnected = createExecutionContext({
    tenantId: 't_a6_real',
    aiClient: null,
    toolConfig: {
      listEntities: async (tid, entityType) => {
        assert.equal(tid, 't_a6_real');
        if (entityType === 'leads') {
          return [{ provider: 'hubspot', sourceTimestamp: new Date().toISOString(), payload: { name: 'Inbound Lead 1' } }];
        }
        return [];
      },
    },
  });
  const connRes = await a6.execute({ companyProfile: SAMPLE_COMPANY_PROFILE }, ctxConnected);
  assert.equal(connRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(connRes.output.classified_signals[0].signal_category, 'pipeline_demand');
  assert.equal(connRes.output.classified_signals[0].recency_bucket, 'RECENT_30D');
  console.log('✓ A6 Demand Signal Analysis (6 activities + tenant isolation + limitation reporting) passed');
}

async function testA7IcpCompletion() {
  const mockIcpAgent = {
    async run() {
      return {
        ok: true,
        icp: {
          icp_name: 'Mid-Market SaaS',
          primary_target_segments: [{ segment_name: 'Mid-Market SaaS', rationale: 'Strong fit' }],
          secondary_target_segments: [],
          four_layer_icp: { firmographic: {}, technographic: {}, pain_and_need: {}, economics: {} },
          positive_fit_indicators: ['Uses CRM'],
          negative_fit_indicators: [],
          exclusion_criteria: ['B2C micro-shops'],
          confidence: 0.7,
        },
      };
    },
  };
  const a7 = createA7IcpDefinitionAgent({ icpAgent: mockIcpAgent });

  // 1. Provisional when CRM is empty
  const ctxEmpty = createExecutionContext({
    tenantId: 't_a7',
    aiClient: null,
    toolConfig: { listEntities: async () => [] },
  });
  const provRes = await a7.execute(
    { companyProfile: SAMPLE_COMPANY_PROFILE, marketOpportunityReport: SAMPLE_OPPORTUNITY_REPORT },
    ctxEmpty
  );
  assert.equal(provRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(provRes.activities.length, 7);
  assert.equal(provRes.output.icp_mode, 'PROVISIONAL');
  assert.equal(provRes.output.high_value_characteristics, null);

  // 2. Customer-data-validated when CRM records exist
  const ctxCrm = createExecutionContext({
    tenantId: 't_a7',
    aiClient: null,
    toolConfig: {
      listEntities: async (_tid, entityType) => {
        if (entityType === 'opportunities') {
          return [
            { payload: { stage: 'closed_won', amount: 50000, industry: 'SaaS' } },
            { payload: { stage: 'closed_lost', amount: 25000, industry: 'FinTech' } },
          ];
        }
        return [];
      },
    },
  });
  const valRes = await a7.execute(
    { companyProfile: SAMPLE_COMPANY_PROFILE, marketOpportunityReport: SAMPLE_OPPORTUNITY_REPORT },
    ctxCrm
  );
  assert.equal(valRes.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(valRes.output.icp_mode, 'CUSTOMER_DATA_VALIDATED');
  assert.equal(valRes.output.high_value_characteristics.win_rate, 0.5);
  assert.equal(valRes.output.high_value_characteristics.average_won_deal_value, 50000);
  console.log('✓ A7 ICP Definition (A7.1/A7.3 + PROVISIONAL vs CUSTOMER_DATA_VALIDATED) passed');
}

async function testA8ProfitPoolPrioritisation() {
  const a8 = createA8ProfitPoolPrioritisationAgent();
  const ctx = createExecutionContext({ tenantId: 't_a8', aiClient: null });

  // Tenant spoofing rejected
  const spoof = await a8.execute(
    {
      tenantId: 'other_tenant',
      companyProfile: SAMPLE_COMPANY_PROFILE,
      marketOpportunityReport: SAMPLE_OPPORTUNITY_REPORT,
      idealCustomerProfile: { four_layer_icp: {}, icp_mode: 'PROVISIONAL' },
    },
    ctx
  );
  assert.equal(spoof.status, EXECUTION_STATUS.FAILED);

  // Unbacked pools capped <= 65; deduplicated 3 -> 2
  const res = await a8.execute(
    {
      companyProfile: SAMPLE_COMPANY_PROFILE,
      marketOpportunityReport: SAMPLE_OPPORTUNITY_REPORT,
      idealCustomerProfile: { four_layer_icp: {}, icp_mode: 'PROVISIONAL' },
    },
    ctx
  );
  assert.equal(res.status, EXECUTION_STATUS.COMPLETED);
  assert.equal(res.activities.length, 7);
  assert.equal(res.output.consolidated_opportunities.length, 2);
  assert.ok(res.output.ranked_profit_pools[0].composite_score <= 65);
  assert.equal(res.output.ranked_profit_pools[0].rank, 1);
  console.log('✓ A8 Profit Pool Prioritisation (7 activities + deduplication + evidence cap + ranking) passed');
}

async function run() {
  await testA3MarketResearch();
  await testA4MarketSizing();
  await testA5CompetitiveIntelligence();
  await testA6DemandSignalAnalysis();
  await testA7IcpCompletion();
  await testA8ProfitPoolPrioritisation();
  console.log('=== ALL PHASE 2 PROFIT POOL DISCOVERY AGENT & ACTIVITY TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
