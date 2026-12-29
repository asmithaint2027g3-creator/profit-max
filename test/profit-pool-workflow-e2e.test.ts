import assert from 'node:assert/strict';
import { ProfitPoolWorkflowOrchestrator } from '../api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';
import { CompanyProfileExtractionAgent } from '../api/_lib/agents/company-profile-extraction/CompanyProfileExtractionAgent.js';
import { MarketOpportunityAnalysisAgent } from '../api/_lib/agents/market-opportunity-analysis/MarketOpportunityAnalysisAgent.js';
import { IcpDefinitionAgent } from '../api/_lib/agents/icp-definition/IcpDefinitionAgent.js';
import {
  handleProfitPoolWorkflowList,
  handleProfitPoolWorkflowRun,
} from '../api/_lib/customer-handlers/profitPoolWorkflowHandler.js';
import { clearStandardModelMemoryForTest } from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { ProfitPoolWorkflowPanel } from '../apps/customer/src/components/ProfitPoolWorkflowPanel.js';

function createMockRes() {
  let statusCode = 200;
  let body: any = null;
  const res: any = {
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(obj: any) {
      body = obj;
      return res;
    },
    _get() {
      return { statusCode, body };
    },
  };
  return res;
}

const sampleHtml = `<!doctype html>
<html>
  <head><title>Acme Revenue Systems</title></head>
  <body>
    <p>Headquartered in Austin, Texas. Acme Revenue Systems provides AI revenue forecasting and pipeline intelligence for B2B SaaS revenue teams.</p>
  </body>
</html>`;

const publicDns = async () => [{ address: '93.184.216.34' }];

function createSequentialMockAiClient({ failAgent = '' } = {}) {
  let callIndex = 0;
  return {
    provider: 'vaaya',
    model: 'vaaya/free',
    async generateStructuredJson() {
      callIndex++;
      if (callIndex === 1) {
        if (failAgent === 'agent01') return { ok: false, errorCode: 'LLM_TIMEOUT', errorMessage: 'Agent 01 timed out' };
        return {
          ok: true,
          provider: 'vaaya',
          model: 'vaaya/free',
          data: {
            agent_id: 'company_profile_extraction',
            company_name: 'Acme Revenue Systems',
            website_url: 'https://acme-rev.example.com/',
            industry: 'B2B SaaS',
            business_description: 'AI revenue forecasting and pipeline intelligence for B2B SaaS revenue teams.',
            products_and_services: ['Revenue Forecasting', 'Pipeline Intelligence'],
            business_model: 'B2B SaaS Subscription',
            target_customers: ['B2B SaaS revenue teams'],
            company_location: 'Austin, Texas',
            evidence: [
              {
                page_url: 'https://acme-rev.example.com/',
                excerpt: 'Acme Revenue Systems provides AI revenue forecasting and pipeline intelligence for B2B SaaS revenue teams.',
              },
            ],
            missing_information: [],
            confidence: 'high',
          },
        };
      }
      if (callIndex === 2) {
        if (failAgent === 'agent02') return { ok: false, errorCode: 'LLM_PROVIDER_ERROR', errorMessage: 'Agent 02 failed' };
        return {
          ok: true,
          provider: 'vaaya',
          model: 'vaaya/free',
          data: {
            agent_id: 'market_opportunity_analysis',
            identified_opportunities: [
              {
                opportunity_id: 'opp_1',
                title: 'B2B SaaS Forecasting Expansion',
                target_segment: 'B2B SaaS revenue teams',
                unmet_need_or_gap: 'Disconnected CRM forecasting.',
                description: 'Expand AI revenue forecasting adoption.',
                criteria_ratings: { market_relevance: 5, strategic_fit: 5, customer_demand_evidence: 3 },
                supporting_evidence: [
                  {
                    page_url: 'https://acme-rev.example.com/',
                    excerpt: 'Acme Revenue Systems provides AI revenue forecasting and pipeline intelligence for B2B SaaS revenue teams.',
                  },
                ],
              },
            ],
            assumptions: ['Preliminary hypothesis from website evidence.'],
            missing_information: [],
          },
        };
      }
      if (failAgent === 'agent03') return { ok: false, errorCode: 'LLM_INVALID_JSON', errorMessage: 'Agent 03 invalid JSON' };
      return {
        ok: true,
        provider: 'vaaya',
        model: 'vaaya/free',
        data: {
          agent_id: 'icp_definition',
          icp_name: 'B2B SaaS RevOps Teams',
          recommended_target_customer_definition: 'B2B SaaS companies with active CRM pipelines.',
          primary_target_segments: [
            { segment_name: 'B2B SaaS revenue teams', rationale: 'Core fit with opp_1', aligned_opportunity_id: 'opp_1' },
          ],
          secondary_target_segments: [],
          four_layer_icp: {
            firmographic: { target_industries: ['B2B SaaS'], business_types: ['SaaS'] },
            technographic: { relevant_technologies: ['CRM'] },
            pain_and_need: { business_challenges: ['Forecast inaccuracy'] },
            economics: { commercial_suitability: 'Subscription fit' },
          },
          positive_fit_indicators: ['Active B2B sales pipeline'],
          negative_fit_indicators: ['No CRM'],
          exclusion_criteria: ['Pure B2C retail'],
          supporting_evidence: [
            {
              page_url: 'https://acme-rev.example.com/',
              excerpt: 'Acme Revenue Systems provides AI revenue forecasting and pipeline intelligence for B2B SaaS revenue teams.',
            },
          ],
        },
      };
    },
  };
}

async function runTests() {
  // 1. Full mocked E2E workflow: URL -> Agent 01 -> Agent 02 -> Agent 03
  const okClient = createSequentialMockAiClient();
  const orchestratorOk = new ProfitPoolWorkflowOrchestrator({
    agent01: new CompanyProfileExtractionAgent({
      aiClient: okClient,
      dnsLookup: publicDns,
      fetchImpl: async () => new Response(sampleHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    agent02: new MarketOpportunityAnalysisAgent({ aiClient: okClient }),
    agent03: new IcpDefinitionAgent({ aiClient: okClient }),
  });

  const resOk = await orchestratorOk.run({ websiteUrl: 'https://acme-rev.example.com', tenantId: 'tenant_1' });
  assert.equal(resOk.ok, true);
  assert.equal(resOk.status, 'COMPLETED');
  assert.equal(resOk.steps.company_profile_extraction.status, 'COMPLETED');
  assert.equal(resOk.steps.market_opportunity_analysis.status, 'COMPLETED');
  assert.equal(resOk.steps.icp_definition.status, 'COMPLETED');
  assert.equal(resOk.outputs.companyProfile?.company_name, 'Acme Revenue Systems');
  assert.equal(resOk.outputs.marketOpportunityReport?.identified_opportunities.length, 1);
  assert.equal(resOk.outputs.idealCustomerProfile?.icp_name, 'B2B SaaS RevOps Teams');

  // 2. Agent 01 failure halts Agent 02 & Agent 03
  const fail1Client = createSequentialMockAiClient({ failAgent: 'agent01' });
  const orchFail1 = new ProfitPoolWorkflowOrchestrator({
    agent01: new CompanyProfileExtractionAgent({
      aiClient: fail1Client,
      dnsLookup: publicDns,
      fetchImpl: async () => new Response(sampleHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    agent02: new MarketOpportunityAnalysisAgent({ aiClient: fail1Client }),
    agent03: new IcpDefinitionAgent({ aiClient: fail1Client }),
  });
  const resFail1 = await orchFail1.run({ websiteUrl: 'https://acme-rev.example.com', tenantId: 'tenant_1' });
  assert.equal(resFail1.ok, false);
  assert.equal(resFail1.failedStage, 'company_profile_extraction');
  assert.equal(resFail1.steps.market_opportunity_analysis.status, 'SKIPPED');
  assert.equal(resFail1.steps.icp_definition.status, 'SKIPPED');
  assert.equal(resFail1.outputs.companyProfile, null);

  // 3. Agent 02 failure preserves Agent 01 output & skips Agent 03
  const fail2Client = createSequentialMockAiClient({ failAgent: 'agent02' });
  const orchFail2 = new ProfitPoolWorkflowOrchestrator({
    agent01: new CompanyProfileExtractionAgent({
      aiClient: fail2Client,
      dnsLookup: publicDns,
      fetchImpl: async () => new Response(sampleHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    agent02: new MarketOpportunityAnalysisAgent({ aiClient: fail2Client }),
    agent03: new IcpDefinitionAgent({ aiClient: fail2Client }),
  });
  const resFail2 = await orchFail2.run({ websiteUrl: 'https://acme-rev.example.com', tenantId: 'tenant_1' });
  assert.equal(resFail2.ok, false);
  assert.equal(resFail2.status, 'PARTIAL_FAILURE');
  assert.equal(resFail2.failedStage, 'market_opportunity_analysis');
  assert.equal(resFail2.steps.icp_definition.status, 'SKIPPED');
  assert.equal(resFail2.outputs.companyProfile?.company_name, 'Acme Revenue Systems');
  assert.equal(resFail2.outputs.marketOpportunityReport, null);

  // 4. Agent 03 failure preserves Agent 01 & Agent 02 outputs
  const fail3Client = createSequentialMockAiClient({ failAgent: 'agent03' });
  const orchFail3 = new ProfitPoolWorkflowOrchestrator({
    agent01: new CompanyProfileExtractionAgent({
      aiClient: fail3Client,
      dnsLookup: publicDns,
      fetchImpl: async () => new Response(sampleHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    agent02: new MarketOpportunityAnalysisAgent({ aiClient: fail3Client }),
    agent03: new IcpDefinitionAgent({ aiClient: fail3Client }),
  });
  const resFail3 = await orchFail3.run({ websiteUrl: 'https://acme-rev.example.com', tenantId: 'tenant_1' });
  assert.equal(resFail3.ok, false);
  assert.equal(resFail3.status, 'PARTIAL_FAILURE');
  assert.equal(resFail3.failedStage, 'icp_definition');
  assert.equal(resFail3.outputs.companyProfile?.company_name, 'Acme Revenue Systems');
  assert.equal(resFail3.outputs.marketOpportunityReport?.identified_opportunities.length, 1);
  assert.equal(resFail3.outputs.idealCustomerProfile, null);

  // 5. Customer API handler: tenant isolation, honest persistence status, and rate-limit
  clearStandardModelMemoryForTest();
  const apiMockClient = createSequentialMockAiClient();
  const orchestratorForApi = new ProfitPoolWorkflowOrchestrator({
    agent01: new CompanyProfileExtractionAgent({
      aiClient: apiMockClient,
      dnsLookup: publicDns,
      fetchImpl: async () => new Response(sampleHtml, { status: 200, headers: { 'content-type': 'text/html' } }),
    }),
    agent02: new MarketOpportunityAnalysisAgent({ aiClient: apiMockClient }),
    agent03: new IcpDefinitionAgent({ aiClient: apiMockClient }),
  });
  const resApi = createMockRes();
  await handleProfitPoolWorkflowRun(
    { method: 'POST', body: { websiteUrl: 'https://acme-rev.example.com', tenantId: 'spoofed_tenant' } } as any,
    resApi,
    'tenant_alpha',
    {
      rateLimiter: async () => ({ allowed: true, remaining: 14, resetAfterSeconds: 60 }),
      aiClientFactory: () => apiMockClient as any,
      orchestratorFactory: () => orchestratorForApi,
    }
  );
  assert.equal(resApi._get().statusCode, 200);
  assert.equal(resApi._get().body.status, 'COMPLETED');
  assert.equal(resApi._get().body.persistence.attempted, true);

  const resListBeta = createMockRes();
  await handleProfitPoolWorkflowList({ method: 'GET' } as any, resListBeta, 'tenant_beta');
  assert.equal(resListBeta._get().statusCode, 200);
  assert.equal(resListBeta._get().body.runs.length, 0, 'Tenant B must not see Tenant A workflow runs');

  // 6. Frontend component export check
  assert.equal(typeof ProfitPoolWorkflowPanel, 'function');

  console.log('=== ALL 3-AGENT PROFIT POOL WORKFLOW E2E TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
