import { isSupportedCurrency } from '../../revenue-performance/utils/currency-utils.js';
import { isValidIsoCalendarDate } from '../../revenue-performance/utils/date-utils.js';
import { AgentValidationError } from '../../revenue-performance/utils/error-handler.js';

/**
 * Validate Demand Discovery icp_inputs and target_company_inputs.
 * @param {Record<string, any>} input
 */
export function validateDemandDiscoveryInput(input) {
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
  if (input.inactivityThresholdDays !== undefined) {
    if (
      typeof input.inactivityThresholdDays !== 'number' ||
      !Number.isInteger(input.inactivityThresholdDays) ||
      input.inactivityThresholdDays < 1
    ) {
      throw new AgentValidationError('inactivityThresholdDays must be a positive integer.', 400);
    }
  }
  if (!Array.isArray(input.historicalOpportunities)) {
    throw new AgentValidationError('historicalOpportunities array is required.', 400);
  }
  if (!Array.isArray(input.accounts)) {
    throw new AgentValidationError('accounts array is required.', 400);
  }
  for (const opp of input.historicalOpportunities) {
    if (opp && opp.deal_value !== null && opp.deal_value !== undefined) {
      if (typeof opp.deal_value !== 'number' || !Number.isFinite(opp.deal_value)) {
        throw new AgentValidationError('Invalid non-finite deal_value in historicalOpportunities.', 400);
      }
    }
  }
}
