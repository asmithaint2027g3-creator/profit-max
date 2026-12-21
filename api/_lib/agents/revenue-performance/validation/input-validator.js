import { isSupportedCurrency } from '../utils/currency-utils.js';
import { isValidIsoCalendarDate } from '../utils/date-utils.js';
import { AgentValidationError } from '../utils/error-handler.js';

/**
 * Validate authenticated tenant context, reporting period bounds, currency, and pre-computed analytics.
 * @param {Record<string, any>} input
 */
export function validateAgentInput(input) {
  if (!input || typeof input !== 'object') {
    throw new AgentValidationError('Agent input payload is required.', 400);
  }
  if (typeof input.tenantId !== 'string' || !input.tenantId.trim()) {
    throw new AgentValidationError('Unauthorized: authenticated tenantId is required.', 401);
  }
  if (!isSupportedCurrency(input.currency)) {
    throw new AgentValidationError(`Unsupported currency: ${String(input.currency)}`, 400);
  }
  const rp = input.reportingPeriod;
  if (!rp || typeof rp.label !== 'string' || !rp.label.trim()) {
    throw new AgentValidationError('reportingPeriod.label is required.', 400);
  }
  if (rp.preset === 'all_time') {
    if (rp.startDate !== null || rp.endDate !== null) {
      throw new AgentValidationError('all_time reportingPeriod must have null startDate and endDate.', 400);
    }
  } else {
    if (!isValidIsoCalendarDate(rp.startDate) || !isValidIsoCalendarDate(rp.endDate)) {
      throw new AgentValidationError('Bounded reportingPeriod requires valid YYYY-MM-DD startDate and endDate.', 400);
    }
    if (rp.startDate > rp.endDate) {
      throw new AgentValidationError('reportingPeriod.startDate cannot exceed endDate.', 400);
    }
  }
  if (!input.analytics || !input.analytics.current || !input.analytics.snapshot || !input.analytics.cohort) {
    throw new AgentValidationError('Pre-computed analytics (current, snapshot, cohort) are required.', 400);
  }
}
