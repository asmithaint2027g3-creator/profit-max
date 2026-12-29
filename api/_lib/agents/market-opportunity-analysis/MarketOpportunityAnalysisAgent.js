import { loadMarketOpportunityPromptConfig } from './core/prompt-loader.js';
import { validateMarketOpportunityInput } from './validation/input-validator.js';
import { validateAndBuildOpportunityReport } from './validation/report-validator.js';

/**
 * Market Opportunity Analysis Agent (Agent 02)
 * Consumes validated CompanyProfile output from Agent 01 (and optional approved market_evidence),
 * executes LLM reasoning via the shared LLM Factory, and runs deterministic Node.js scoring & validation.
 */
export class MarketOpportunityAnalysisAgent {
  /**
   * @param {{
   *   aiClient?: { provider?: string, model?: string, generateStructuredJson?: Function } | null,
   *   promptConfigPath?: string
   * }} [options]
   */
  constructor(options = {}) {
    this.aiClient = options.aiClient || null;
    this.promptConfig = loadMarketOpportunityPromptConfig(options.promptConfigPath);
  }

  /**
   * @param {{ companyProfile: any, marketEvidence?: Array<{ page_url: string, excerpt: string }>, tenantId: string }} input
   */
  async run(input) {
    const startedAt = new Date().toISOString();
    const validatedInput = validateMarketOpportunityInput(input);
    if (!validatedInput.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: validatedInput.errorCode,
        errorMessage: validatedInput.errorMessage,
        report: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    if (!this.aiClient || typeof this.aiClient.generateStructuredJson !== 'function') {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: 'LLM_UNAVAILABLE',
        errorMessage: 'Vaaya LLM provider is not configured on the server.',
        report: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    const untrustedContextJson = JSON.stringify({
      company_profile: validatedInput.companyProfile,
      market_evidence: validatedInput.marketEvidence,
      has_external_market_evidence: validatedInput.hasExternalMarketEvidence,
    });

    const llmResult = await this.aiClient.generateStructuredJson({
      systemPrompt: this.promptConfig.system_prompt,
      untrustedContextJson,
    });

    if (!llmResult || !llmResult.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: llmResult?.errorCode || 'LLM_PROVIDER_ERROR',
        errorMessage: llmResult?.errorMessage || 'LLM inference failed.',
        report: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    const built = validateAndBuildOpportunityReport(llmResult.data, {
      companyProfile: validatedInput.companyProfile,
      marketEvidence: validatedInput.marketEvidence,
      hasExternalMarketEvidence: validatedInput.hasExternalMarketEvidence,
      scoringWeights: this.promptConfig.scoring_methodology?.weights,
    });

    if (!built.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: built.errorCode,
        errorMessage: built.errorMessage,
        report: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    return {
      ok: true,
      status: 'COMPLETED',
      errorCode: null,
      errorMessage: null,
      report: built.report,
      execution: {
        agentId: this.promptConfig.agent_id,
        version: this.promptConfig.version,
        provider: llmResult.provider || this.aiClient.provider || 'vaaya',
        model: llmResult.model || this.aiClient.model || 'vaaya/free',
        startedAt,
        completedAt: new Date().toISOString(),
        hasExternalMarketEvidence: validatedInput.hasExternalMarketEvidence,
        dataClassification: built.report.data_classification,
      },
    };
  }
}
