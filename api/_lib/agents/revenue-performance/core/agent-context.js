/**
 * Build an immutable, server-controlled execution context from validated input.
 * @param {Record<string, any>} input
 * @returns {{
 *   agentId: 'pm_revenue_performance_analyst',
 *   tenantId: string,
 *   reportingPeriod: { label: string, startDate: string | null, endDate: string | null, previousLabel: string | null },
 *   currency: string,
 *   isDemoMode: boolean
 * }}
 */
export function createAgentExecutionContext(input) {
  return Object.freeze({
    agentId: 'pm_revenue_performance_analyst',
    tenantId: input.tenantId.trim(),
    reportingPeriod: Object.freeze({
      label: input.reportingPeriod.label,
      startDate: input.reportingPeriod.startDate,
      endDate: input.reportingPeriod.endDate,
      previousLabel: input.reportingPeriod.previousLabel ?? null,
    }),
    currency: input.currency,
    isDemoMode: Boolean(input.isDemoMode),
  });
}
