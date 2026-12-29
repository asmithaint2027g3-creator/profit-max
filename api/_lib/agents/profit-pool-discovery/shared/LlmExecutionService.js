import { executeWithRetry } from './AgentErrorHandler.js';

/**
 * Shared LLM execution service that routes AI calls exclusively through LlmFactory clients.
 */
export function createLlmExecutionService(aiClient) {
  return {
    isAvailable() {
      return Boolean(aiClient && typeof aiClient.generateStructuredJson === 'function');
    },

    /**
     * @param {{ systemPrompt: string, untrustedContextJson: string, temperature?: number, maxRetries?: number }} params
     */
    async runStructuredJson({ systemPrompt, untrustedContextJson, temperature = 0.2, maxRetries = 1 }) {
      if (!this.isAvailable()) {
        return {
          ok: false,
          provider: null,
          model: null,
          data: null,
          errorCode: 'LLM_UNAVAILABLE',
          errorMessage: 'Shared LLM Factory provider is not configured.',
        };
      }

      const { result } = await executeWithRetry(
        () => aiClient.generateStructuredJson({ systemPrompt, untrustedContextJson, temperature }),
        {
          maxRetries,
          shouldRetry: (res) => Boolean(res && !res.ok && (res.errorCode === 'LLM_TIMEOUT' || res.errorCode === 'LLM_RATE_LIMITED')),
        }
      );
      return result;
    },
  };
}
