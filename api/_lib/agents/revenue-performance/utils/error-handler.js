/**
 * Error thrown when Revenue Performance Agent input validation or authorization fails.
 */
export class AgentValidationError extends Error {
  /**
   * @param {string} message
   * @param {number} [status=400]
   */
  constructor(message, status = 400) {
    super(message);
    this.name = 'AgentValidationError';
    this.status = status;
  }
}

/**
 * Convert an error into a safe, non-PII structured log/error object.
 * @param {unknown} err
 * @param {{ warn?: (msg: string, meta?: Record<string, unknown>) => void }} [logger]
 * @returns {{ status: number, message: string, name: string }}
 */
export function handleSafeAgentError(err, logger) {
  const status = err instanceof AgentValidationError ? err.status : 500;
  const name = err instanceof Error ? err.name : 'UnknownError';
  const message = err instanceof Error ? err.message : 'Unexpected agent error.';
  if (logger && typeof logger.warn === 'function') {
    logger.warn('RevenuePerformanceAgent error', { name, status, message });
  }
  return { status, name, message };
}
