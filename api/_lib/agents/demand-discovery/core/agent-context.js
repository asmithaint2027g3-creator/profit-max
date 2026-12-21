/**
 * Build an immutable, server-controlled execution context for Demand Discovery & ICP Precision.
 * @param {Record<string, any>} input
 * @param {Record<string, any>} config
 */
export function createDemandDiscoveryContext(input, config) {
  const defaultDays = config?.context?.configurable_parameters?.inactivityThresholdDays?.default ?? 90;
  const rawDays = input.inactivityThresholdDays;
  const inactivityThresholdDays =
    typeof rawDays === 'number' && Number.isInteger(rawDays) && rawDays >= 1 ? rawDays : defaultDays;

  return Object.freeze({
    agentId: 'pm_demand_discovery_icp_analyst',
    tenantId: input.tenantId.trim(),
    reportingPeriod: Object.freeze({
      label: input.reportingPeriod.label,
      startDate: input.reportingPeriod.startDate,
      endDate: input.reportingPeriod.endDate,
      previousLabel: input.reportingPeriod.previousLabel ?? null,
    }),
    currency: input.currency,
    isDemoMode: Boolean(input.isDemoMode),
    inactivityThresholdDays,
    referenceDateIso:
      typeof input.referenceDateIso === 'string' ? input.referenceDateIso : new Date().toISOString().slice(0, 10),
  });
}
