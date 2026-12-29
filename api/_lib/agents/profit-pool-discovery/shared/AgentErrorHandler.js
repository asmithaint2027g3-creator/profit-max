const NON_RETRYABLE_CODES = new Set([
  'UNAUTHORIZED_TENANT',
  'TENANT_ISOLATION_VIOLATION',
  'INVALID_INPUT',
  'INVALID_URL',
  'SSRF_BLOCKED',
  'VALIDATION_FAILED',
]);

/**
 * Formats an error safely without exposing secrets or stack traces to clients.
 * @param {any} err
 * @param {string} [defaultCode]
 */
export function normalizeAgentError(err, defaultCode = 'AGENT_EXECUTION_ERROR') {
  const code = typeof err?.errorCode === 'string' && err.errorCode ? err.errorCode : defaultCode;
  const message =
    typeof err?.errorMessage === 'string' && err.errorMessage
      ? err.errorMessage
      : typeof err?.message === 'string' && err.message
        ? err.message
        : 'An unexpected agent execution error occurred.';
  return {
    errorCode: code,
    errorMessage: message,
    retryable: !NON_RETRYABLE_CODES.has(code),
  };
}

/**
 * Executes an async operation with bounded retries for transient failures.
 * @template T
 * @param {() => Promise<T>} fn
 * @param {{ maxRetries?: number, baseDelayMs?: number, shouldRetry?: (errOrResult: any) => boolean }} [options]
 * @returns {Promise<{ result: T, attempts: number }>}
 */
export async function executeWithRetry(fn, options = {}) {
  const maxRetries = Math.max(0, Number.isFinite(options.maxRetries) ? options.maxRetries : 1);
  const baseDelayMs = Math.max(0, Number.isFinite(options.baseDelayMs) ? options.baseDelayMs : 50);

  let lastError = null;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      const result = await fn();
      if (options.shouldRetry && options.shouldRetry(result) && attempt <= maxRetries) {
        if (baseDelayMs > 0) await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
        continue;
      }
      return { result, attempts: attempt };
    } catch (err) {
      lastError = err;
      const normalized = normalizeAgentError(err);
      if (!normalized.retryable || attempt > maxRetries) {
        throw err;
      }
      if (baseDelayMs > 0) await new Promise((r) => setTimeout(r, baseDelayMs * attempt));
    }
  }
  throw lastError;
}
