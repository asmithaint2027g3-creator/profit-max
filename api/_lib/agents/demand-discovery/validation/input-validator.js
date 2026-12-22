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
  if (input.scoringWeights !== undefined) {
    const sw = input.scoringWeights;
    if (!sw || typeof sw !== 'object' || Array.isArray(sw)) {
      throw new AgentValidationError('scoringWeights must be a plain object with the 4 ICP dimensions.', 400);
    }
    const expectedKeys = ['firmographic', 'technographic', 'business_pain', 'commercial_economics'];
    const actualKeys = Object.keys(sw);
    if (
      actualKeys.length !== expectedKeys.length ||
      expectedKeys.some((k) => !Object.prototype.hasOwnProperty.call(sw, k))
    ) {
      throw new AgentValidationError(
        'scoringWeights must include exactly: firmographic, technographic, business_pain, commercial_economics.',
        400
      );
    }
    let total = 0;
    for (const k of expectedKeys) {
      const val = sw[k];
      if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
        throw new AgentValidationError(`scoringWeights.${k} must be a finite non-negative number.`, 400);
      }
      total += val;
    }
    const isPctTotal = Math.abs(total - 100) <= 1e-4;
    const isDecimalTotal = Math.abs(total - 1) <= 1e-6;
    if (!isPctTotal && !isDecimalTotal) {
      throw new AgentValidationError(
        `scoringWeights must total 100% (or 1.0 in decimal form); received ${Number(total.toFixed(4))}.`,
        400
      );
    }
  }
}
