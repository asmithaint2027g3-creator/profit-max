import { AgentValidationError } from '../utils/error-handler.js';

export const CANONICAL_METRIC_TYPES = Object.freeze({
  total_revenue: 'PERIOD',
  gross_profit: 'PERIOD',
  gross_margin: 'COHORT',
  pipeline_value: 'SNAPSHOT',
  pipeline_coverage: 'SNAPSHOT',
  win_rate: 'COHORT',
});

/**
 * Assert that a metric value is either null/undefined or a finite number.
 * @param {unknown} val
 * @param {string} fieldName
 * @returns {number | null}
 */
export function assertFiniteOrNull(val, fieldName) {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new AgentValidationError(`Invalid non-finite numeric value for ${fieldName}.`, 400);
  }
  return val;
}

/**
 * Verify that each KPI object preserves canonical metricId/metricType and null/status consistency.
 * @param {any[]} kpis
 */
export function validateCanonicalKpiIntegrity(kpis) {
  for (const kpi of kpis) {
    const expectedType = CANONICAL_METRIC_TYPES[kpi.metricId];
    if (!expectedType || kpi.metricType !== expectedType) {
      throw new AgentValidationError(`Canonical metricType mismatch for ${kpi.metricId}.`, 500);
    }
    if (kpi.value === null && kpi.status !== 'UNAVAILABLE') {
      throw new AgentValidationError(`KPI ${kpi.metricId} has null value without UNAVAILABLE status.`, 500);
    }
  }
}
