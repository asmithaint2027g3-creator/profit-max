import dotenv from 'dotenv';
import { createAgentAiClient } from '../api/_lib/agents/llm-factory/LlmFactory.js';
import { ProfitPoolWorkflowOrchestrator } from '../api/_lib/agents/profit-pool-workflow/ProfitPoolWorkflowOrchestrator.js';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local', override: true });

async function main() {
  const websiteUrl = (process.argv[2] || '').trim();
  if (!websiteUrl) {
    console.error('Usage: npx tsx test/run-profit-pool-manual.ts <company-website-url>');
    process.exit(1);
  }

  const hasVaayaKey = Boolean((process.env.VAAYA_API_KEY || '').trim());
  const configuredProvider = process.env.LLM_PROVIDER || 'auto';
  const configuredModel = process.env.VAAYA_MODEL || 'vaaya/free';

  console.log('=== PROFIT POOL DISCOVERY — MANUAL TERMINAL RUN ===');
  console.log(`Target URL: ${websiteUrl}`);
  console.log(`Local Test Tenant: local_manual_terminal_test`);
  console.log(`VAAYA_API_KEY configured: ${hasVaayaKey}`);
  console.log(`LLM_PROVIDER=${configuredProvider} | VAAYA_MODEL=${configuredModel}`);

  if (!hasVaayaKey) {
    console.error('ERROR: VAAYA_API_KEY is not configured in .env or .env.local. Refusing to mock.');
    process.exit(1);
  }

  const aiClient = createAgentAiClient({ preferredProvider: 'vaaya', timeoutMs: 30000 });
  if (!aiClient) {
    console.error('ERROR: createAgentAiClient({ preferredProvider: "vaaya" }) returned null.');
    process.exit(1);
  }

  const orchestrator = new ProfitPoolWorkflowOrchestrator({ aiClient });
  const result = await orchestrator.run({
    websiteUrl,
    tenantId: 'local_manual_terminal_test',
  });

  console.log('\n=== EXECUTION STEPS ===');
  console.log(JSON.stringify(result.steps, null, 2));

  console.log('\n=== AGENT 01 — COMPANY PROFILE ===');
  console.log(JSON.stringify(result.outputs.companyProfile, null, 2));

  console.log('\n=== AGENT 02 — MARKET OPPORTUNITY REPORT ===');
  console.log(JSON.stringify(result.outputs.marketOpportunityReport, null, 2));

  console.log('\n=== AGENT 03 — IDEAL CUSTOMER PROFILE (ICP) ===');
  console.log(JSON.stringify(result.outputs.idealCustomerProfile, null, 2));

  const allCompleted =
    result.ok &&
    result.status === 'COMPLETED' &&
    result.steps.company_profile_extraction.status === 'COMPLETED' &&
    result.steps.market_opportunity_analysis.status === 'COMPLETED' &&
    result.steps.icp_definition.status === 'COMPLETED';

  if (!allCompleted) {
    console.error(`\nWORKFLOW FAILED at stage=${result.failedStage}: [${result.errorCode}] ${result.errorMessage}`);
    process.exit(1);
  }

  console.log('\n=== MANUAL 3-AGENT WORKFLOW COMPLETED SUCCESSFULLY ===');
}

main().catch((err) => {
  console.error('UNHANDLED_ERROR:', err instanceof Error ? err.message : err);
  process.exit(1);
});
