import 'dotenv/config';
import {
  DemandDiscoveryAgent,
  loadDemandDiscoveryConfig,
  validateSchemaNode,
} from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';
import { createAgentAiClient } from '../api/_lib/agents/llm-factory/LlmFactory.js';

const hasVaayaKey = Boolean(process.env.VAAYA_API_KEY && process.env.VAAYA_API_KEY.trim());
const configuredProvider = process.env.LLM_PROVIDER || '(unset, defaults to auto)';
const configuredModel = process.env.VAAYA_MODEL || 'vaaya/mid (default)';

console.log('=== VAAYA AI CONFIGURATION CHECK ===');
console.log('VAAYA_API_KEY configured:', hasVaayaKey);
console.log('LLM_PROVIDER:', configuredProvider);
console.log('VAAYA_MODEL:', configuredModel);

const syntheticInput = {
  tenantId: 'synthetic_vaaya_live_test',
  currency: 'USD',
  isDemoMode: false,
  inactivityThresholdDays: 90,
  referenceDateIso: '2026-12-22',
  reportingPeriod: {
    preset: 'last_90_days',
    label: 'Last 90 Days',
    startDate: '2026-09-23',
    endDate: '2026-12-22',
  },
  historicalOpportunities: [
    { accountName: 'SynCo A', industry: 'SaaS', country: 'USA', deal_value: 55000, closed_status: 'won' },
    { accountName: 'SynCo B', industry: 'SaaS', country: 'USA', deal_value: 62000, closed_status: 'won' },
    { accountName: 'SynCo C', industry: 'FinTech', country: 'UK', deal_value: 40000, closed_status: 'lost', loss_reason: 'Timing / budget freeze', closed_at: '2026-10-10' },
    { accountName: 'SynCo D', industry: 'SaaS', country: 'USA', deal_value: 50000, opportunity_stage: 'Proposal', closed_status: 'open', updated_at: '2026-08-01T00:00:00Z' },
  ],
  accounts: [
    { accountName: 'Synthetic Target One', industry: 'SaaS', country: 'USA', deal_value: 58000 },
  ],
  technographicSignals: [{ accountName: 'Synthetic Target One', tech_stack: ['Snowflake'] }],
  painSignals: [{ accountName: 'Synthetic Target One', pain_points: ['Manual RevOps overhead'] }],
};

const schemaConfig = loadDemandDiscoveryConfig();

if (!hasVaayaKey) {
  console.log('LIVE_VAAYA_STATUS: NOT_CONFIGURED (VAAYA_API_KEY missing; skipping live network call)');
  const fallbackAgent = new DemandDiscoveryAgent({ aiClient: null });
  const fallbackOut = await fallbackAgent.analyze(syntheticInput);
  validateSchemaNode(fallbackOut, schemaConfig.output_schema, '$');
  console.log('FALLBACK_WORKFLOW_STATUS: PASS (insights count =', fallbackOut.insights.length + ')');
  process.exit(0);
}

const aiClient = createAgentAiClient({ preferredProvider: 'vaaya' });
if (!aiClient) {
  console.log('LIVE_VAAYA_STATUS: DISABLED');
  process.exit(1);
}

// Probe raw Vaaya client first to verify whether a real HTTP 200 response was received
const probePrompt = `${schemaConfig.agent_identity.persona} Return ONLY valid JSON matching {"insights": [...]}.`;
const probeContext = JSON.stringify({
  reportingPeriod: 'Last 90 Days',
  dataClassification: 'VERIFIED_ACTUALS',
  icpProfileSummary: { topIndustry: 'SaaS', winRatePct: 66.7, closedSampleSize: 3 },
});

const rawAiResp = await aiClient.generateInsights({
  systemPrompt: probePrompt,
  untrustedContextJson: probeContext,
});

console.log('LIVE_VAAYA_RAW_CALL_SUCCEEDED:', Boolean(rawAiResp && Array.isArray(rawAiResp.insights) && rawAiResp.insights.length > 0));

const agent = new DemandDiscoveryAgent({ aiClient });
const output = await agent.analyze(syntheticInput);
validateSchemaNode(output, schemaConfig.output_schema, '$');

console.log('DEMAND_DISCOVERY_WORKFLOW_STATUS: PASS');
console.log('OUTPUT_INSIGHTS_COUNT:', output.insights.length);
console.log('OUTPUT_INSIGHTS_SAMPLE:', JSON.stringify(output.insights, null, 2));
