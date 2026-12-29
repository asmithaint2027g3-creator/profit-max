import { DemandDiscoveryAgent } from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';

const agent = new DemandDiscoveryAgent(); // No aiClient -> deterministic LLM fallback

const fullSyntheticInput = {
  tenantId: 'synthetic_local_tenant',
  currency: 'USD',
  isDemoMode: true,
  inactivityThresholdDays: 90,
  referenceDateIso: '2026-12-22',
  reportingPeriod: {
    preset: 'last_90_days',
    label: 'Last 90 Days',
    startDate: '2026-09-23',
    endDate: '2026-12-22',
  },
  historicalOpportunities: [
    { accountName: 'CloudScale AI', industry: 'SaaS', country: 'USA', company_size: 220, deal_value: 60000, closed_status: 'won' },
    { accountName: 'DataPulse IO', industry: 'SaaS', country: 'USA', company_size: 180, deal_value: 55000, closed_status: 'won' },
    { accountName: 'RevStack HQ', industry: 'SaaS', country: 'USA', company_size: 310, deal_value: 70000, closed_status: 'won' },
    { accountName: 'MetricFlow', industry: 'SaaS', country: 'USA', company_size: 150, deal_value: 50000, closed_status: 'won' },
    { accountName: 'FinBridge UK', industry: 'FinTech', country: 'UK', company_size: 400, deal_value: 45000, closed_status: 'lost', loss_reason: 'Timing / Q1 budget freeze', closed_at: '2026-10-15' },
    { accountName: 'LegacyBank', industry: 'FinTech', country: 'UK', company_size: 500, deal_value: 40000, closed_status: 'lost', loss_reason: 'Selected incumbent competitor', closed_at: '2026-10-20' },
    { accountName: 'Northstar Open', industry: 'SaaS', country: 'USA', deal_value: 65000, opportunity_stage: 'Proposal', closed_status: 'open', updated_at: '2026-08-01T00:00:00Z' },
  ],
  accounts: [
    { accountName: 'Apex SaaS', industry: 'SaaS', country: 'USA', deal_value: 62000 },
    { accountName: 'Metro FinTech', industry: 'FinTech', country: 'UK', deal_value: 35000 },
    { accountName: 'Sparse Prospect' },
  ],
  technographicSignals: [
    { accountName: 'Apex SaaS', tech_stack: ['Snowflake', 'Salesforce'], cloud_maturity: 'Cloud-Native' },
    { accountName: 'Metro FinTech', tech_stack: ['HubSpot'] },
  ],
  painSignals: [
    { accountName: 'Apex SaaS', pain_points: ['Manual RevOps overhead'] },
  ],
};

const missingDataInput = {
  tenantId: 'synthetic_missing_tenant',
  currency: 'USD',
  isDemoMode: true,
  inactivityThresholdDays: 90,
  referenceDateIso: '2026-12-22',
  reportingPeriod: {
    preset: 'last_90_days',
    label: 'Last 90 Days',
    startDate: '2026-09-23',
    endDate: '2026-12-22',
  },
  historicalOpportunities: [],
  accounts: [{ accountName: 'Unverified Co' }],
};

const fullOutput = await agent.analyze(fullSyntheticInput);
const missingOutput = await agent.analyze(missingDataInput);

console.log('=== SCENARIO 1: FULL 4-LAYER ICP + SCORING + DORMANT + CLOSED-LOST + FALLBACK ===');
console.log(JSON.stringify(fullOutput, null, 2));
console.log('\n=== SCENARIO 2: MISSING DATA HANDLING ===');
console.log(JSON.stringify(missingOutput, null, 2));
