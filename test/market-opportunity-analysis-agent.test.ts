import assert from 'node:assert/strict';
import { MarketOpportunityAnalysisAgent } from '../api/_lib/agents/market-opportunity-analysis/MarketOpportunityAnalysisAgent.js';
import { loadMarketOpportunityPromptConfig } from '../api/_lib/agents/market-opportunity-analysis/core/prompt-loader.js';
import { scoreAndRankOpportunities } from '../api/_lib/agents/market-opportunity-analysis/scoring/opportunity-scorer.js';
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

async function runTests() {
  // Verify J1 prompt config
  const cfg = loadMarketOpportunityPromptConfig();
  assert.equal(cfg.agent_id, 'market_opportunity_analysis');
  assert.equal(cfg.version, '1.0.0');

  // 1 & 3. Valid Company Profile without external market evidence -> PRELIMINARY_HYPOTHESIS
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
                      unmet_need_or_gap: 'Disconnected CRM pipeline forecasting workflows.',
                      description: 'Expand adoption of Revenue Forecasting among mid-market SaaS RevOps teams.',
                      strategic_fit_rationale: 'Directly aligns with core Revenue Forecasting product.',
                      implementation_considerations: 'Requires CRM data readiness.',
                      is_preliminary: false, // Validator must override to true when external research is absent
                      criteria_ratings: {
                        market_relevance: 5,
                        customer_demand_evidence: 5, // Must be capped at 2 without external evidence
                        strategic_fit: 5,
                        potential_revenue_opportunity: 5, // Must be capped at 3 without external evidence
                        competitive_intensity_advantage: 4,
                        implementation_readiness: 4,
                      },
                      supporting_evidence: [
                        {
                          page_url: 'https://acme-rev.example.com/',
                          excerpt: 'Provides AI revenue forecasting and pipeline intelligence for B2B SaaS teams.',
                        },
                        {
                          page_url: 'https://invented-external-research.com/report',
                          excerpt: 'Invented URL should be stripped.',
                        },
                      ],
                    },
                    {
                      opportunity_id: 'opp_pipeline',
                      title: 'Enterprise Pipeline Intelligence Standardization',
                      target_segment: 'Enterprise revenue teams',
                      unmet_need_or_gap: 'Lack of cross-team pipeline visibility.',
                      description: 'Position Pipeline Intelligence for multi-team enterprise RevOps.',
                      strategic_fit_rationale: 'Uses existing Pipeline Intelligence module.',
                      implementation_considerations: 'Longer enterprise security review.',
                      is_preliminary: true,
                      criteria_ratings: {
                        market_relevance: 3,
                        customer_demand_evidence: 2,
                        strategic_fit: 4,
                        potential_revenue_opportunity: 3,
                        implementation_readiness: 2,
                      },
                      supporting_evidence: [],
                    },
                  ],
                  relevant_customer_segments: ['Mid-market B2B SaaS teams', 'Enterprise revenue teams'],
                  market_needs_and_gaps: ['Disconnected CRM forecasting', 'Pipeline visibility gaps'],
                  assumptions: ['Assumes mid-market SaaS teams have CRM data hygiene to adopt forecasting.'],
                  missing_information: ['external_competitor_benchmarks'],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      ),
  });

  const agent = new MarketOpportunityAnalysisAgent({ aiClient: mockVaayaOk });
  const resOk = await agent.run({ companyProfile: sampleCompanyProfile, tenantId: 'tenant_1' });
  assert.equal(resOk.ok, true);
  assert.equal(resOk.status, 'COMPLETED');
  assert.equal(resOk.report?.data_classification, 'PRELIMINARY_HYPOTHESIS');
  assert.equal(resOk.report?.confidence, 'low');
  assert.equal(resOk.report?.identified_opportunities.length, 2);
  assert.equal(resOk.report?.identified_opportunities[0].rank, 1);
  assert.equal(resOk.report?.identified_opportunities[0].opportunity_id, 'opp_forecasting');
  assert.equal(resOk.report?.identified_opportunities[0].is_preliminary, true);
  // Demand capped at 2 and revenue capped at 3 when external research is unavailable
  assert.equal(resOk.report?.identified_opportunities[0].criteria_scores.customer_demand_evidence, 2);
  assert.equal(resOk.report?.identified_opportunities[0].criteria_scores.potential_revenue_opportunity, 3);
  assert.equal(resOk.report?.identified_opportunities[0].criteria_scores.competitive_intensity_advantage, null);
  // Fabricated supporting_evidence URL must be stripped
  assert.equal(resOk.report?.supporting_evidence.length, 1);
  assert.ok(resOk.report?.assumptions.length >= 1);
  assert.ok(resOk.report?.missing_information.includes('external_market_size_and_growth_data'));

  // 2. Missing company information -> INVALID_INPUT
  const resSparse = await agent.run({
    companyProfile: { agent_id: 'company_profile_extraction', company_name: null, industry: null, products_and_services: [] },
    tenantId: 'tenant_1',
  });
  assert.equal(resSparse.ok, false);
  assert.equal(resSparse.errorCode, 'INVALID_INPUT');

  // Tenant isolation check
  const resNoTenant = await agent.run({ companyProfile: sampleCompanyProfile, tenantId: '' });
  assert.equal(resNoTenant.ok, false);
  assert.equal(resNoTenant.errorCode, 'UNAUTHORIZED_TENANT');

  // 4. LLM failure (unavailable & timeout)
  const agentUnavailable = new MarketOpportunityAnalysisAgent({ aiClient: null });
  const resUnavail = await agentUnavailable.run({ companyProfile: sampleCompanyProfile, tenantId: 'tenant_1' });
  assert.equal(resUnavail.ok, false);
  assert.equal(resUnavail.errorCode, 'LLM_UNAVAILABLE');

  const timeoutClient = createAgentAiClient({
    preferredProvider: 'vaaya',
    env: { LLM_PROVIDER: 'vaaya', VAAYA_API_KEY: 'test-key' },
    fetchImpl: async () => {
      const e = new Error('Aborted');
      e.name = 'AbortError';
      throw e;
    },
  });
  const agentTimeout = new MarketOpportunityAnalysisAgent({ aiClient: timeoutClient });
  const resTimeout = await agentTimeout.run({ companyProfile: sampleCompanyProfile, tenantId: 'tenant_1' });
  assert.equal(resTimeout.ok, false);
  assert.equal(resTimeout.errorCode, 'LLM_TIMEOUT');

  // 5. Invalid opportunity report
  const agentBadReport = new MarketOpportunityAnalysisAgent({
    aiClient: {
      async generateStructuredJson() {
        return { ok: true, data: { agent_id: 'market_opportunity_analysis', identified_opportunities: [] } };
      },
    },
  });
  const resBadReport = await agentBadReport.run({ companyProfile: sampleCompanyProfile, tenantId: 'tenant_1' });
  assert.equal(resBadReport.ok, false);
  assert.equal(resBadReport.errorCode, 'OUTPUT_VALIDATION_FAILED');

  // 6. Unsupported market claims (fabricated TAM / CAGR without external research) -> UNSUPPORTED_MARKET_CLAIM
  const agentFakeTam = new MarketOpportunityAnalysisAgent({
    aiClient: {
      async generateStructuredJson() {
        return {
          ok: true,
          data: {
            agent_id: 'market_opportunity_analysis',
            identified_opportunities: [
              {
                opportunity_id: 'opp_fake',
                title: 'Global RevOps Expansion',
                target_segment: 'Enterprise',
                description: 'Captures a $45B TAM growing at 28.5% CAGR.',
                criteria_ratings: { market_relevance: 5 },
              },
            ],
          },
        };
      },
    },
  });
  const resFakeTam = await agentFakeTam.run({ companyProfile: sampleCompanyProfile, tenantId: 'tenant_1' });
  assert.equal(resFakeTam.ok, false);
  assert.equal(resFakeTam.errorCode, 'UNSUPPORTED_MARKET_CLAIM');

  // 7 & 8. Deterministic scoring & external evidence mode separation
  const ranked = scoreAndRankOpportunities(
    [
      { opportunity_id: 'low', criteria_ratings: { market_relevance: 2, strategic_fit: 2 } },
      { opportunity_id: 'high', criteria_ratings: { market_relevance: 5, strategic_fit: 5, customer_demand_evidence: 4 } },
    ],
    { hasExternalMarketEvidence: true }
  );
  assert.equal(ranked[0].opportunity_id, 'high');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[0].criteria_scores.customer_demand_evidence, 4);

  console.log('=== ALL MARKET OPPORTUNITY ANALYSIS AGENT (AGENT 02) TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
