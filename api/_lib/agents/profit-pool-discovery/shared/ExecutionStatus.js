/**
 * Canonical execution statuses for Profit Pool Discovery agents and activities.
 */
export const EXECUTION_STATUS = Object.freeze({
  PENDING: 'PENDING',
  RUNNING: 'RUNNING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  SKIPPED: 'SKIPPED',
  SKIPPED_NO_VERIFIED_INPUTS: 'SKIPPED_NO_VERIFIED_INPUTS',
  UNAVAILABLE: 'UNAVAILABLE',
});

export const VALID_EXECUTION_STATUSES = new Set(Object.values(EXECUTION_STATUS));

/**
 * Checks whether a status string is a valid execution status.
 * @param {string} status
 * @returns {boolean}
 */
export function isValidExecutionStatus(status) {
  return typeof status === 'string' && VALID_EXECUTION_STATUSES.has(status);
}
