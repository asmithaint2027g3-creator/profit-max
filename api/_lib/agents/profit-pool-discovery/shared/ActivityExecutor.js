import { EXECUTION_STATUS } from './ExecutionStatus.js';
import { normalizeAgentError } from './AgentErrorHandler.js';

/**
 * Executes a single internal activity with standardized timing, error handling, and status tracking.
 * @param {{
 *   activityId: string,
 *   activityName: string,
 *   classification: string,
 *   run: () => Promise<{ status?: string, output?: any, warnings?: string[], errorCode?: string, errorMessage?: string }>
 * }} spec
 * @param {any} [context]
 */
export async function executeActivity(spec, context = null) {
  const startedAt = new Date().toISOString();
  try {
    if (context?.signal?.aborted) {
      return {
        activityId: spec.activityId,
        activityName: spec.activityName,
        classification: spec.classification,
        status: EXECUTION_STATUS.SKIPPED,
        output: null,
        warnings: [],
        errorCode: 'CANCELLED',
        errorMessage: 'Execution was cancelled.',
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    const res = await spec.run();
    const status = res?.status || EXECUTION_STATUS.COMPLETED;
    return {
      activityId: spec.activityId,
      activityName: spec.activityName,
      classification: spec.classification,
      status,
      output: res?.output ?? null,
      warnings: Array.isArray(res?.warnings) ? res.warnings : [],
      errorCode: res?.errorCode || null,
      errorMessage: res?.errorMessage || null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    const normalized = normalizeAgentError(err);
    context?.logger?.error?.('ACTIVITY_FAILED', { activityId: spec.activityId, errorCode: normalized.errorCode });
    return {
      activityId: spec.activityId,
      activityName: spec.activityName,
      classification: spec.classification,
      status: EXECUTION_STATUS.FAILED,
      output: null,
      warnings: [],
      errorCode: normalized.errorCode,
      errorMessage: normalized.errorMessage,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}
