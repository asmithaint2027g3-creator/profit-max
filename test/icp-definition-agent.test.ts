import assert from 'node:assert/strict';
import { IcpDefinitionAgent } from '../api/_lib/agents/icp-definition/IcpDefinitionAgent.js';
import { loadIcpDefinitionPromptConfig } from '../api/_lib/agents/icp-definition/core/prompt-loader.js';
import { createAgentAiClient } from '../api/_lib/agents/llm-factory/LlmFactory.js';

const sampleCompanyProfile = {
  agent_id: 'company_profile_extraction',
  company_name: 'Acme Revenue Systems',
  website_url: 'https://acme-rev.example.com/',
  industry: 'B2B SaaS / Revenue Operations',
  business_description: 'Provides AI revenue forecasting and pipeline intelligence for B2B SaaS teams.',
  products_and_services: ['Revenue Forecasting', 'Pipeline Intelligence'],
  business_model: 'B2B SaaS Subscription',
  target_customers: ['Mid-market B2B SaaS teams', 'Enterprise revenue teams'],
  company_location: 'Austin, Texas',
  evidence: [
    {
      page_url: 'https://acme-rev.example.com/',
      excerpt: 'Provides AI revenue forecasting and pipeline intelligence for B2B SaaS teams.',
    },
  ],
  missing_information: [],
  confidence: 'high',
};

const sampleMarketReport = {
  agent_id: 'market_opportunity_analysis',
  company_context: {
    company_name: 'Acme Revenue Systems',
    website_url: 'https://acme-rev.example.com/',
    industry: 'B2B SaaS / Revenue Operations',
    business_model: 'B2B SaaS Subscription',
  },
  identified_opportunities: [
    {
      opportunity_id: 'opp_forecasting',
      title: 'Mid-market B2B SaaS Revenue Forecasting Expansion',
      target_segment: 'Mid-market B2B SaaS revenue teams',
      composite_score: 80.5,
      rank: 1,
      is_preliminary: true,
    },
  ],
  supporting_evidence: [
    {
      page_url: 'https://acme-rev.example.com/',
      excerpt: 'Provides AI revenue forecasting and pipeline intelligence for B2B SaaS teams.',
    },
  ],
  assumptions: ['Preliminary hypothesis derived from website evidence.'],
  missing_information: ['external_market_size_and_growth_data'],
  confidence: 'low',
  data_classification: 'PRELIMINARY_HYPOTHESIS',
};

async function runTests() {
  const cfg = loadIcpDefinitionPromptConfig();
  assert.equal(cfg.agent_id, 'icp_definition');
  assert.equal(cfg.version, '1.0.0');

  // 1. Valid CompanyProfile + MarketOpportunityReport (mocked Vaaya)
  const mockVaayaOk = createAgentAiClient({
    preferredProvider: 'vaaya',
    env: { LLM_PROVIDER: 'vaaya', VAAYA_API_KEY: 'test-key', VAAYA_MODEL: 'vaaya/free' },
    fetchImpl: async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  agent_id: 'icp_definition',
                  icp_name: 'Mid-Market B2B SaaS RevOps Teams',
                  recommended_target_customer_definition:
                    'B2B SaaS organizations with dedicated revenue operations teams seeking unified forecasting and pipeline intelligence.',
                  primary_target_segments: [
                    {
                      segment_name: 'Mid-market B2B SaaS revenue teams',
                      rationale: 'Directly aligned with opp_forecasting and core subscription offerings.',
                      aligned_opportunity_id: 'opp_forecasting',
                    },
                  ],
                  secondary_target_segments: [
                    {
                      segment_name: 'Enterprise revenue teams',
                      rationale: 'Secondary expansion segment requiring multi-team pipeline visibility.',
                      aligned_opportunity_id: null,
                    },
                  ],
                  four_layer_icp: {
                    firmographic: {
                      target_industries: ['B2B SaaS'],
                      company_size: 'Mid-market',
                      employee_range: null,
                      revenue_range: null,
                      geography: [],
                      business_types: ['B2B Subscription Software'],
                    },
                    technographic: {
                      relevant_technologies: ['CRM'],
                      technology_environment: 'Cloud CRM-centric revenue stack',
                      technology_maturity: 'Growing RevOps automation',
                    },
                    pain_and_need: {
                      business_challenges: ['Inconsistent revenue forecasting'],
                      operational_problems: ['Fragmented pipeline visibility'],
                      customer_needs: ['Accurate forecast intelligence'],
                      solvable_problems: ['Pipeline forecasting automation'],
                    },
                    economics: {
                      potential_customer_value: 'Higher forecast accuracy and pipeline conversion visibility',
                      commercial_suitability: 'Recurring subscription fit',
                      potential_buying_capacity: null,
                      revenue_potential: null,
                    },
                  },
                  positive_fit_indicators: ['Active B2B SaaS sales pipeline', 'Dedicated RevOps or sales leadership'],
                  negative_fit_indicators: ['No structured CRM usage', 'One-off transactional sales only'],
                  exclusion_criteria: ['Purely consumer retail businesses without B2B pipeline'],
                  supporting_evidence: [
                    {
                      page_url: 'https://acme-rev.example.com/',
                      excerpt: 'Provides AI revenue forecasting and pipeline intelligence for B2B SaaS teams.',
                    },
                    {
                      page_url: 'https://invented-url.example.org/fake',
                      excerpt: 'Should be filtered out.',
                    },
                  ],
                  assumptions: ['Assumes mid-market SaaS teams prioritize CRM forecasting accuracy.'],
                  missing_information: [],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      ),
  });

  const agent = new IcpDefinitionAgent({ aiClient: mockVaayaOk });
  const resOk = await agent.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: sampleMarketReport,
    tenantId: 'tenant_1',
  });
  assert.equal(resOk.ok, true);
  assert.equal(resOk.status, 'COMPLETED');
  assert.equal(resOk.icp?.agent_id, 'icp_definition');
  assert.equal(resOk.icp?.data_classification, 'PRELIMINARY_HYPOTHESIS');
  assert.equal(resOk.icp?.confidence, 'low');
  assert.equal(resOk.icp?.four_layer_icp.firmographic.employee_range, null);
  assert.equal(resOk.icp?.four_layer_icp.economics.potential_buying_capacity, null);
  assert.ok(resOk.icp?.missing_information.includes('firmographic.employee_range'));
  assert.ok(resOk.icp?.missing_information.includes('economics.potential_buying_capacity'));
  assert.equal(resOk.icp?.supporting_evidence.length, 1);
  assert.equal(resOk.icp?.exclusion_criteria.length, 1);

  // 2. Missing market opportunities -> INVALID_INPUT
  const resNoOpps = await agent.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: { agent_id: 'market_opportunity_analysis', identified_opportunities: [] },
    tenantId: 'tenant_1',
  });
  assert.equal(resNoOpps.ok, false);
  assert.equal(resNoOpps.errorCode, 'INVALID_INPUT');

  // Tenant isolation check
  const resNoTenant = await agent.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: sampleMarketReport,
    tenantId: '',
  });
  assert.equal(resNoTenant.ok, false);
  assert.equal(resNoTenant.errorCode, 'UNAUTHORIZED_TENANT');

  // 3. Invalid ICP output (missing required fields) -> OUTPUT_VALIDATION_FAILED
  const agentBad = new IcpDefinitionAgent({
    aiClient: {
      async generateStructuredJson() {
        return { ok: true, data: { agent_id: 'icp_definition', icp_name: 'Incomplete' } };
      },
    },
  });
  const resBad = await agentBad.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: sampleMarketReport,
    tenantId: 'tenant_1',
  });
  assert.equal(resBad.ok, false);
  assert.equal(resBad.errorCode, 'OUTPUT_VALIDATION_FAILED');

  // 4. Unsupported customer criteria (invented numeric employee/revenue range) -> UNSUPPORTED_CUSTOMER_CRITERIA
  const agentInvented = new IcpDefinitionAgent({
    aiClient: {
      async generateStructuredJson() {
        return {
          ok: true,
          data: {
            agent_id: 'icp_definition',
            icp_name: 'Invented Criteria ICP',
            recommended_target_customer_definition: 'Test',
            primary_target_segments: [{ segment_name: 'SaaS', rationale: 'Fit', aligned_opportunity_id: 'opp_forecasting' }],
            secondary_target_segments: [],
            four_layer_icp: {
              firmographic: {
                target_industries: ['SaaS'],
                employee_range: '500-2000 employees',
                revenue_range: '$50M-$200M',
              },
            },
            positive_fit_indicators: ['Uses CRM'],
            negative_fit_indicators: ['No CRM'],
            exclusion_criteria: [],
          },
        };
      },
    },
  });
  const resInvented = await agentInvented.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: sampleMarketReport,
    tenantId: 'tenant_1',
  });
  assert.equal(resInvented.ok, false);
  assert.equal(resInvented.errorCode, 'UNSUPPORTED_CUSTOMER_CRITERIA');

  // 5. LLM unavailable & timeout
  const agentNull = new IcpDefinitionAgent({ aiClient: null });
  const resNull = await agentNull.run({
    companyProfile: sampleCompanyProfile,
    marketOpportunityReport: sampleMarketReport,
    tenantId: 'tenant_1',
  });
  assert.equal(resNull.ok, false);
  assert.equal(resNull.errorCode, 'LLM_UNAVAILABLE');

  console.log('=== ALL ICP DEFINITION AGENT (AGENT 03) TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
