import { loadIcpDefinitionPromptConfig } from './core/prompt-loader.js';
import { validateIcpDefinitionInput } from './validation/input-validator.js';
import { validateAndBuildIcp } from './validation/icp-validator.js';

/**
 * ICP Definition Agent (Agent 03)
 * Synthesizes CompanyProfile (Agent 01) and MarketOpportunityReport (Agent 02)
 * into a four-layer IdealCustomerProfile via the shared LLM Factory.
 */
export class IcpDefinitionAgent {
  /**
   * @param {{
   *   aiClient?: { provider?: string, model?: string, generateStructuredJson?: Function } | null,
   *   promptConfigPath?: string
   * }} [options]
   */
  constructor(options = {}) {
    this.aiClient = options.aiClient || null;
    this.promptConfig = loadIcpDefinitionPromptConfig(options.promptConfigPath);
  }

  /**
   * @param {{ companyProfile: any, marketOpportunityReport: any, tenantId: string }} input
   */
  async run(input) {
    const startedAt = new Date().toISOString();
    const validatedInput = validateIcpDefinitionInput(input);
    if (!validatedInput.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: validatedInput.errorCode,
        errorMessage: validatedInput.errorMessage,
        icp: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    if (!this.aiClient || typeof this.aiClient.generateStructuredJson !== 'function') {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: 'LLM_UNAVAILABLE',
        errorMessage: 'Vaaya LLM provider is not configured on the server.',
        icp: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    const untrustedContextJson = JSON.stringify({
      company_profile: validatedInput.companyProfile,
      market_opportunity_report: validatedInput.marketOpportunityReport,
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
        icp: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    const built = validateAndBuildIcp(llmResult.data, {
      companyProfile: validatedInput.companyProfile,
      marketOpportunityReport: validatedInput.marketOpportunityReport,
    });

    if (!built.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: built.errorCode,
        errorMessage: built.errorMessage,
        icp: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    return {
      ok: true,
      status: 'COMPLETED',
      errorCode: null,
      errorMessage: null,
      icp: built.icp,
      execution: {
        agentId: this.promptConfig.agent_id,
        version: this.promptConfig.version,
        provider: llmResult.provider || this.aiClient.provider || 'vaaya',
        model: llmResult.model || this.aiClient.model || 'vaaya/free',
        startedAt,
        completedAt: new Date().toISOString(),
        dataClassification: built.icp.data_classification,
      },
    };
  }
}
