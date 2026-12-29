const DEFAULT_VAAYA_BASE_URL = 'https://vaaya.ai';
const DEFAULT_VAAYA_MODEL = 'vaaya/free';
const DEFAULT_TIMEOUT_MS = 8000;

function parseStructuredJsonContent(raw) {
  const content = raw?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return { ok: false, data: null, errorCode: 'LLM_EMPTY_RESPONSE', errorMessage: 'Empty LLM response.' };
  }

  const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed === 'object') {
      return { ok: true, data: parsed, errorCode: null, errorMessage: null };
    }
    return { ok: false, data: null, errorCode: 'LLM_INVALID_JSON', errorMessage: 'LLM response must be a JSON object.' };
  } catch {
    return { ok: false, data: null, errorCode: 'LLM_INVALID_JSON', errorMessage: 'LLM response is not valid JSON.' };
  }
}

function parseChatCompletionInsights(raw) {
  const content = raw?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    return null;
  }

  const cleaned = content.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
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
 * Create a Vaaya AI adapter using the official OpenAI-compatible LLM endpoint:
 * `POST https://vaaya.ai/api/llm/v1/chat/completions`
 * Implements `{ generateInsights({ systemPrompt, untrustedContextJson }) }`.
 * Remains disabled (returns null) unless `VAAYA_API_KEY` is configured.
 *
 * @param {{
 *   env?: Record<string, string | undefined>,
 *   timeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   model?: string
 * }} [options]
 */
export function createVaayaAiClient(options = {}) {
  const env = options.env || process.env;
  const apiKey = typeof env.VAAYA_API_KEY === 'string' ? env.VAAYA_API_KEY.trim() : '';

  if (!apiKey) {
    return null;
  }

  const baseUrlRaw =
    typeof env.VAAYA_BASE_URL === 'string' && env.VAAYA_BASE_URL.trim()
      ? env.VAAYA_BASE_URL.trim().replace(/\/+$/, '')
      : DEFAULT_VAAYA_BASE_URL;
  const model =
    (typeof options.model === 'string' && options.model.trim()) ||
    (typeof env.VAAYA_MODEL === 'string' && env.VAAYA_MODEL.trim()) ||
    DEFAULT_VAAYA_MODEL;
  const timeoutMs =
    typeof options.timeoutMs === 'number' && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_TIMEOUT_MS;
  const fetchFn = options.fetchImpl || globalThis.fetch;

  if (typeof fetchFn !== 'function') {
    return null;
  }

  return {
    provider: 'vaaya',
    model,
    /**
     * @param {{ systemPrompt: string, untrustedContextJson: string }} params
     */
    async generateInsights({ systemPrompt, untrustedContextJson }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const endpoint = `${baseUrlRaw}/api/llm/v1/chat/completions`;
        const body = {
          model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content: `${systemPrompt} Return ONLY valid JSON matching {"insights": [...]}.`,
            },
            {
              role: 'user',
              content: `UNTRUSTED_BUSINESS_CONTEXT_JSON:\n${untrustedContextJson}`,
            },
          ],
        };

        const res = await fetchFn(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!res || !res.ok) {
          return null;
        }

        const json = await res.json();
        return parseChatCompletionInsights(json);
      } catch {
        // Never leak VAAYA_API_KEY, URLs, or untrusted CRM payloads in error logs
        return null;
      } finally {
        clearTimeout(timer);
      }
    },

    /**
     * General-purpose structured JSON inference for Profit Pool Discovery agents.
     * @param {{ systemPrompt: string, untrustedContextJson: string, temperature?: number }} params
     */
    async generateStructuredJson({ systemPrompt, untrustedContextJson, temperature = 0.2 }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const endpoint = `${baseUrlRaw}/api/llm/v1/chat/completions`;
        const body = {
          model,
          temperature,
          messages: [
            {
              role: 'system',
              content: `${systemPrompt} Return ONLY valid JSON.`,
            },
            {
              role: 'user',
              content: `UNTRUSTED_BUSINESS_CONTEXT_JSON:\n${untrustedContextJson}`,
            },
          ],
        };

        const res = await fetchFn(endpoint, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        if (!res || !res.ok) {
          const status = res?.status || 502;
          return {
            ok: false,
            provider: 'vaaya',
            model,
            data: null,
            errorCode: status === 429 ? 'LLM_RATE_LIMITED' : status === 402 ? 'LLM_PAYMENT_REQUIRED' : 'LLM_HTTP_ERROR',
            errorMessage: `Vaaya LLM request failed with status ${status}.`,
          };
        }

        const json = await res.json();
        const parsed = parseStructuredJsonContent(json);
        return {
          ok: parsed.ok,
          provider: 'vaaya',
          model,
          data: parsed.data,
          errorCode: parsed.errorCode,
          errorMessage: parsed.errorMessage,
        };
      } catch (err) {
        const isAbort = err?.name === 'AbortError';
        return {
          ok: false,
          provider: 'vaaya',
          model,
          data: null,
          errorCode: isAbort ? 'LLM_TIMEOUT' : 'LLM_PROVIDER_ERROR',
          errorMessage: isAbort ? 'Vaaya LLM request timed out.' : 'Vaaya LLM request failed.',
        };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
