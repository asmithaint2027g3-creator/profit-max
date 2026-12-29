import { createGeminiAiClient } from './adapters/GeminiAiClient.js';
import { createVaayaAiClient } from './adapters/VaayaAiClient.js';

const DEFAULT_TIMEOUT_MS = 8000;

/**
 * Shared LLM Factory for ProfitMachines AI Agents.
 * Returns an adapter implementing `{ generateInsights({ systemPrompt, untrustedContextJson }) }`
 * or `null` when no provider is configured/enabled (preserving deterministic fallback).
 *
 * @param {{
 *   preferredProvider?: 'auto' | 'vaaya' | 'gemini' | 'none',
 *   timeoutMs?: number,
 *   env?: Record<string, string | undefined>,
 *   fetchImpl?: typeof fetch,
 *   allowGeminiFallback?: boolean
 * }} [options]
 */
export function createAgentAiClient(options = {}) {
  const env = options.env || process.env;
  const rawPreferred = options.preferredProvider || env.LLM_PROVIDER || 'auto';
  const preferredProvider = String(rawPreferred).trim().toLowerCase();
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS;

  if (preferredProvider === 'none' || preferredProvider === 'disabled') {
    return null;
  }

  if (preferredProvider === 'vaaya') {
    return createVaayaAiClient({ env, timeoutMs, fetchImpl: options.fetchImpl });
  }

  if (preferredProvider === 'gemini') {
    return createGeminiAiClient({ env, timeoutMs, fetchImpl: options.fetchImpl });
  }

  // Auto mode: prefer Vaaya AI when configured; optionally fall back to Gemini if permitted
  const vaayaClient = createVaayaAiClient({ env, timeoutMs, fetchImpl: options.fetchImpl });
  const allowGemini =
    options.allowGeminiFallback !== undefined
      ? Boolean(options.allowGeminiFallback)
      : env.LLM_ALLOW_GEMINI_FALLBACK === 'true';

  const geminiClient = allowGemini
    ? createGeminiAiClient({ env, timeoutMs, fetchImpl: options.fetchImpl })
    : null;

  if (vaayaClient && geminiClient) {
    return {
      provider: 'vaaya+gemini-fallback',
      model: vaayaClient.model,
      async generateInsights(params) {
        const primary = await vaayaClient.generateInsights(params);
        if (primary) return primary;
        return geminiClient.generateInsights(params);
      },
      async generateStructuredJson(params) {
        return vaayaClient.generateStructuredJson(params);
      },
    };
  }

  if (vaayaClient) return vaayaClient;
  if (geminiClient) return geminiClient;
  return null;
}
