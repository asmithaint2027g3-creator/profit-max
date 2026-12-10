import { buildDataQualitySummary, normalizeMetricRecord } from './canonicalMetrics.js';
import { computeKpiLibrary, KpiDefinitionResult } from './kpiIntelligenceLibrary.js';
import { buildRevenueIntelligenceSummary } from './revenueIntelligenceEngine.js';
import { deriveCanonicalMetricsFromEntities } from './standardBusinessModel.js';

export type ExecutiveRoleKey = 'ceo' | 'cfo' | 'cro' | 'cmo' | 'revops' | 'sales_manager';

export const EXECUTIVE_ROLE_SPECS: Record<
  ExecutiveRoleKey,
  { label: string; focus: string; kpiIds: string[] }
> = {
  ceo: {
    label: 'CEO / Founder',
    focus: 'Overall revenue performance, pipeline health, retention, and strategic growth.',
    kpiIds: ['kpi-arr', 'kpi-mrr', 'kpi-pipeline-value', 'kpi-win-rate', 'kpi-retention', 'kpi-ltv'],
  },
  cfo: {
    label: 'CFO',
    focus: 'Revenue, gross margin, CAC payback, unit economics, and financial data quality.',
    kpiIds: ['kpi-arr', 'kpi-gross-margin', 'kpi-cac', 'kpi-ltv', 'kpi-cac-payback', 'kpi-marketing-roi'],
  },
  cro: {
    label: 'CRO',
    focus: 'Pipeline value, win rate, sales velocity, deal size, and forecast attainment.',
    kpiIds: ['kpi-pipeline-value', 'kpi-win-rate', 'kpi-sales-velocity', 'kpi-acv', 'kpi-cycle-days', 'kpi-arr'],
  },
  cmo: {
    label: 'CMO',
    focus: 'Marketing ROI, lead-to-opportunity conversion, CAC, and demand generation.',
    kpiIds: ['kpi-marketing-roi', 'kpi-lead-conversion', 'kpi-cac', 'kpi-pipeline-value'],
  },
  revops: {
    label: 'RevOps Leader',
    focus: 'End-to-end funnel conversion, data completeness, cycle length, and CRM quality.',
    kpiIds: ['kpi-lead-conversion', 'kpi-win-rate', 'kpi-cycle-days', 'kpi-sales-velocity', 'kpi-pipeline-value'],
  },
  sales_manager: {
    label: 'Sales Manager',
    focus: 'Team pipeline, win rate, deal size, sales cycle length, and velocity.',
    kpiIds: ['kpi-pipeline-value', 'kpi-win-rate', 'kpi-acv', 'kpi-cycle-days', 'kpi-sales-velocity'],
  },
};

export function resolveAuthorizedExecutiveRoles(
  platformRole: string,
  jobTitle?: string
): { allowedRoles: ExecutiveRoleKey[]; defaultRole: ExecutiveRoleKey } {
  const roleUpper = (platformRole || 'USER').toUpperCase();
  if (roleUpper === 'SUPER_ADMIN' || roleUpper === 'ADMIN') {
    return {
      allowedRoles: ['ceo', 'cfo', 'cro', 'cmo', 'revops', 'sales_manager'],
      defaultRole: 'ceo',
    };
  }
  if (roleUpper === 'SALES_MANAGER') {
    return { allowedRoles: ['sales_manager', 'cro'], defaultRole: 'sales_manager' };
  }
  if (roleUpper === 'OPERATIONS_MANAGER' || roleUpper === 'ANALYST') {
    return { allowedRoles: ['revops', 'cfo'], defaultRole: 'revops' };
  }
  if (roleUpper === 'CONTENT_MANAGER') {
    return { allowedRoles: ['cmo'], defaultRole: 'cmo' };
  }

  // Standard USER: map executive job title if provided, defaulting to CEO/Founder overview without granting admin rights
  const jt = (jobTitle || '').toLowerCase();
  if (jt.includes('cfo') || jt.includes('finance')) return { allowedRoles: ['cfo', 'ceo'], defaultRole: 'cfo' };
  if (jt.includes('cro') || jt.includes('revenue')) return { allowedRoles: ['cro', 'ceo'], defaultRole: 'cro' };
  if (jt.includes('cmo') || jt.includes('marketing')) return { allowedRoles: ['cmo', 'ceo'], defaultRole: 'cmo' };
  if (jt.includes('revops') || jt.includes('operations')) return { allowedRoles: ['revops', 'ceo'], defaultRole: 'revops' };
  if (jt.includes('sales manager')) return { allowedRoles: ['sales_manager', 'ceo'], defaultRole: 'sales_manager' };
  return { allowedRoles: ['ceo'], defaultRole: 'ceo' };
}

export async function buildRoleDashboardPayload(params: {
  tenantId: string;
  platformRole: string;
  jobTitle?: string;
  requestedRole?: string;
  manualMetrics?: Record<string, unknown>;
  reportingPeriod?: string;
  currency?: string;
  updatedAt?: string | null;
  connectedSources?: string[];
}) {
  const { allowedRoles, defaultRole } = resolveAuthorizedExecutiveRoles(params.platformRole, params.jobTitle);
  const reqRole = (params.requestedRole || '').toLowerCase() as ExecutiveRoleKey;
  if (params.requestedRole && !allowedRoles.includes(reqRole)) {
    return {
      authorized: false as const,
      allowedRoles,
      error: `Role "${params.requestedRole}" is not authorized for platform role "${params.platformRole}".`,
    };
  }

  const activeRole: ExecutiveRoleKey = allowedRoles.includes(reqRole) ? reqRole : defaultRole;
  const spec = EXECUTIVE_ROLE_SPECS[activeRole];
  const reportingPeriod = params.reportingPeriod || 'Current Period';
  const currency = params.currency || 'USD';
  const entityMetrics = await deriveCanonicalMetricsFromEntities(params.tenantId);
  const manualNorm = normalizeMetricRecord(params.manualMetrics || {}).metrics;
  const normMetrics: Record<string, number> = { ...entityMetrics, ...manualNorm };

  const [kpiLib, revSummary] = await Promise.all([
    computeKpiLibrary({
      metrics: normMetrics,
      reportingPeriod,
      currency,
      dataSource: params.connectedSources?.join(', ') || 'Workspace',
    }),
    buildRevenueIntelligenceSummary({
      tenantId: params.tenantId,
      manualMetrics: normMetrics,
      reportingPeriod,
      currency,
    }),
  ]);

  const roleKpis: KpiDefinitionResult[] = spec.kpiIds
    .map((id) => kpiLib.kpis.find((k) => k.id === id))
    .filter((k): k is KpiDefinitionResult => Boolean(k));

  const dataQuality = buildDataQualitySummary({
    metrics: normMetrics,
    updatedAt: params.updatedAt || null,
    connectedSources: params.connectedSources || [],
  });

  return {
    authorized: true as const,
    activeRole,
    roleLabel: spec.label,
    roleFocus: spec.focus,
    allowedRoles,
    reportingPeriod,
    currency,
    kpis: roleKpis,
    dataQuality,
    insights: revSummary.insights,
    forecasting: revSummary.forecasting,
  };
}
