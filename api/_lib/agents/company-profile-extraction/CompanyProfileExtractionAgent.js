import { loadCompanyProfilePromptConfig } from './core/prompt-loader.js';
import { extractWebsiteEvidence } from './extraction/website-extractor.js';
import { validateAndNormalizeCompanyProfile } from './validation/profile-validator.js';

/**
 * Company Profile Extraction Agent (Agent 01)
 * Orchestrates J1 prompt loading, SSRF-safe website extraction, J2 LLM Factory inference,
 * and strict schema + evidence validation.
 */
export class CompanyProfileExtractionAgent {
  /**
   * @param {{
   *   aiClient?: { provider?: string, model?: string, generateStructuredJson?: Function } | null,
   *   promptConfigPath?: string,
   *   fetchImpl?: typeof fetch,
   *   dnsLookup?: any,
   *   websiteTimeoutMs?: number
   * }} [options]
   */
  constructor(options = {}) {
    this.aiClient = options.aiClient || null;
    this.promptConfig = loadCompanyProfilePromptConfig(options.promptConfigPath);
    this.fetchImpl = options.fetchImpl;
    this.requestImpl = options.requestImpl;
    this.dnsLookup = options.dnsLookup;
    this.websiteTimeoutMs = options.websiteTimeoutMs;
  }

  /**
   * @param {{ websiteUrl: string, tenantId: string }} input
   */
  async run(input) {
    const startedAt = new Date().toISOString();
    if (!input?.tenantId || typeof input.tenantId !== 'string') {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: 'UNAUTHORIZED_TENANT',
        errorMessage: 'Authenticated tenant context is required.',
        profile: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    // 1. Validate URL & extract accessible website content safely
    const extracted = await extractWebsiteEvidence(input.websiteUrl, {
      fetchImpl: this.fetchImpl,
      requestImpl: this.requestImpl,
      dnsLookup: this.dnsLookup,
      timeoutMs: this.websiteTimeoutMs,
    });
    if (!extracted.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: extracted.errorCode,
        errorMessage: extracted.errorMessage,
        profile: null,
        execution: { agentId: this.promptConfig.agent_id, version: this.promptConfig.version, startedAt },
      };
    }

    // 2. Ensure configured LLM Factory client is available
    if (!this.aiClient || typeof this.aiClient.generateStructuredJson !== 'function') {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: 'LLM_UNAVAILABLE',
        errorMessage: 'Vaaya LLM provider is not configured on the server.',
        profile: null,
        execution: {
          agentId: this.promptConfig.agent_id,
          version: this.promptConfig.version,
          startedAt,
          pagesRetrieved: extracted.pages.length,
        },
      };
    }

    // 3. Call LLM Factory with J1 system prompt & untrusted website evidence
    const untrustedContextJson = JSON.stringify({
      website_url: extracted.canonicalUrl,
      untrusted_website_pages: extracted.pages,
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
        profile: null,
        execution: {
          agentId: this.promptConfig.agent_id,
          version: this.promptConfig.version,
          startedAt,
          pagesRetrieved: extracted.pages.length,
        },
      };
    }

    // 4. Validate output schema, evidence URLs & compute deterministic confidence
    const validated = validateAndNormalizeCompanyProfile(llmResult.data, {
      canonicalUrl: extracted.canonicalUrl,
      retrievedPages: extracted.pages,
    });

    if (!validated.ok) {
      return {
        ok: false,
        status: 'FAILED',
        errorCode: validated.errorCode,
        errorMessage: validated.errorMessage,
        profile: null,
        execution: {
          agentId: this.promptConfig.agent_id,
          version: this.promptConfig.version,
          startedAt,
          pagesRetrieved: extracted.pages.length,
        },
      };
    }

    return {
      ok: true,
      status: 'COMPLETED',
      errorCode: null,
      errorMessage: null,
      profile: validated.profile,
      execution: {
        agentId: this.promptConfig.agent_id,
        version: this.promptConfig.version,
        provider: llmResult.provider || this.aiClient.provider || 'vaaya',
        model: llmResult.model || this.aiClient.model || 'vaaya/free',
        startedAt,
        completedAt: new Date().toISOString(),
        pagesRetrieved: extracted.pages.length,
        sourceClassification: 'ACTUAL_EXTRACTION',
      },
    };
  }
}
