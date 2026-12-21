const DEFAULT_GEMINI_MODEL = 'gemini-1.5-flash';
const DEFAULT_TIMEOUT_MS = 8000;

function parseGeminiInsightsText(text) {
  if (typeof text !== 'string' || !text.trim()) return null;
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (Array.isArray(parsed)) return { insights: parsed };
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.insights)) {
      return { insights: parsed.insights };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Create a Gemini adapter reusing the established `api/chat.ts` fetch pattern
 * while implementing the shared agent `generateInsights({ systemPrompt, untrustedContextJson })` contract.
 * Remains disabled (returns null) unless GEMINI_API_KEY is configured.
 *
 * @param {{
 *   env?: Record<string, string | undefined>,
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   model?: string
 * }} [options]
 */
export function createGeminiAiClient(options = {}) {
  const env = options.env || process.env;
  const apiKey = typeof env.GEMINI_API_KEY === 'string' ? env.GEMINI_API_KEY.trim() : '';

  if (!apiKey) {
    return null;
  }

  const model =
    (typeof options.model === 'string' && options.model.trim()) ||
    (typeof env.GEMINI_MODEL === 'string' && env.GEMINI_MODEL.trim()) ||
    DEFAULT_GEMINI_MODEL;
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS;
  const fetchFn = options.fetchImpl || globalThis.fetch;

  if (typeof fetchFn !== 'function') {
    return null;
  }

  return {
    provider: 'gemini',
    /**
     * @param {{ systemPrompt: string, untrustedContextJson: string }} params
     */
    async generateInsights({ systemPrompt, untrustedContextJson }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const promptText = [
          systemPrompt,
          'Return ONLY valid JSON matching {"insights": [...]}.',
          'UNTRUSTED_BUSINESS_CONTEXT_JSON:',
          untrustedContextJson,
        ].join('\n\n');

        const res = await fetchFn(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: promptText }] }],
          }),
          signal: controller.signal,
        });

        if (!res || !res.ok) {
          return null;
        }

        const data = await res.json();
        const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        return parseGeminiInsightsText(replyText);
      } catch {
        // Never expose GEMINI_API_KEY or URL query params
        return null;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
