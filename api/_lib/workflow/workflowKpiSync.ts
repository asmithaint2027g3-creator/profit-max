import { isVihanaDemoAccount, ManualPeriodRecord } from '../customer-handlers/demoDataset.js';
import {
  BaseStandardEntity,
  deriveCanonicalMetricsFromEntities,
  listStandardEntities,
} from '../customer-handlers/standardBusinessModel.js';

export interface WorkflowKpiSyncSummary {
  metricValues: Record<string, number | null>;
  derivedDetails: {
    totalLeads: number | null;
    sqls: number | null;
    wonDeals: number | null;
    qualifiedPipelineValue: number | null;
    salesConversionRate: number | null;
    totalRecognizedRevenue: number | null;
    leadQualificationRate: number | null;
  };
  dataClassification: 'VERIFIED_ACTUALS' | 'PARTIAL_DATA' | 'DEMO_DATA' | 'UNAVAILABLE';
}

const SQL_STATUSES = new Set(['sql', 'sql qualified', 'qualified', 'converted']);

function extractFiniteNumber(obj: Record<string, unknown>, keys: string[]): number | null {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
  }
  return null;
}

function hasMixedCurrency(entities: BaseStandardEntity[]): boolean {
  const currencies = new Set<string>();
  for (const e of entities) {
    const c = e.currency || (typeof e.payload?.currency === 'string' ? e.payload.currency : null);
    if (typeof c === 'string' && c.trim()) {
      currencies.add(c.trim().toUpperCase());
    }
  }
  return currencies.size > 1;
}

/**
 * Compute tenant-scoped workflow KPI values from canonical standard_business_entities
 * and optional validated manual period history.
 * Never fabricates missing values or coerces null to zero.
 */
export async function computeWorkflowKpiMetricsForTenant(params: {
  tenantId: string;
  manualHistory?: ManualPeriodRecord[];
  listEntitiesFn?: typeof listStandardEntities;
  deriveCanonicalFn?: typeof deriveCanonicalMetricsFromEntities;
}): Promise<WorkflowKpiSyncSummary> {
  const { tenantId } = params;
  const listFn = params.listEntitiesFn ?? listStandardEntities;
  const deriveFn = params.deriveCanonicalFn ?? deriveCanonicalMetricsFromEntities;

  const [entities, canonicalDerived] = await Promise.all([
    listFn(tenantId),
    deriveFn(tenantId),
  ]);

  const manualHistory = Array.isArray(params.manualHistory) ? params.manualHistory : [];
  const latestManual = manualHistory.length > 0 ? manualHistory[manualHistory.length - 1] : null;
  const manualMetrics = latestManual?.metrics || {};

  const leads = entities.filter((e) => e.entityType === 'leads');
  const opps = entities.filter((e) => e.entityType === 'opportunities');
  const revenueEntities = entities.filter((e) => e.entityType === 'revenue');

  // 1. Total leads
  const totalLeads =
    leads.length > 0
      ? leads.length
      : typeof manualMetrics.newLeads === 'number' && Number.isFinite(manualMetrics.newLeads)
        ? manualMetrics.newLeads
        : null;

  // 2. SQLs (only count when lead status fields are actually present; never treat missing status as 0)
  const leadsWithStatus = leads.filter((l) => {
    const st = l.payload?.lead_status ?? l.payload?.status;
    return typeof st === 'string' && st.trim().length > 0;
  });
  let sqls: number | null = null;
  if (leadsWithStatus.length > 0) {
    sqls = leadsWithStatus.filter((l) =>
      SQL_STATUSES.has(String(l.payload?.lead_status ?? l.payload?.status).trim().toLowerCase())
    ).length;
  } else if (typeof manualMetrics.sqls === 'number' && Number.isFinite(manualMetrics.sqls)) {
    sqls = manualMetrics.sqls;
  }

  // 3. Lead qualification rate (%)
  const leadQualificationRate =
    totalLeads !== null && totalLeads > 0 && sqls !== null
      ? Number(((sqls / totalLeads) * 100).toFixed(1))
      : null;

  // 4. Qualified pipeline value (respects mixed-currency safety)
  const oppMixedCurrency = hasMixedCurrency(opps);
  const qualifiedPipelineValue = oppMixedCurrency
    ? null
    : typeof canonicalDerived.pipelineValue === 'number' && Number.isFinite(canonicalDerived.pipelineValue)
      ? canonicalDerived.pipelineValue
      : typeof manualMetrics.pipelineValue === 'number' && Number.isFinite(manualMetrics.pipelineValue)
        ? manualMetrics.pipelineValue
        : null;

  // 5. Won deals & Sales conversion rate (%)
  const closedOpps = opps.filter(
    (o) => o.payload?.closed_status === 'won' || o.payload?.closed_status === 'lost'
  );
  const wonOpps = closedOpps.filter((o) => o.payload?.closed_status === 'won');
  const wonDeals = closedOpps.length > 0 ? wonOpps.length : null;

  const salesConversionRate =
    typeof canonicalDerived.winRate === 'number' && Number.isFinite(canonicalDerived.winRate)
      ? canonicalDerived.winRate
      : typeof manualMetrics.winRate === 'number' && Number.isFinite(manualMetrics.winRate)
        ? manualMetrics.winRate
        : null;

  // 6. Total recognized revenue (from revenue entities, else won opportunities, else manual totalRevenue)
  let totalRecognizedRevenue: number | null = null;
  const revMixedCurrency = hasMixedCurrency(revenueEntities);
  const valuedRevEntities = revMixedCurrency
    ? []
    : revenueEntities
        .map((r) => extractFiniteNumber(r.payload || {}, ['recognized_revenue', 'totalRevenue', 'revenue', 'amount']))
        .filter((v): v is number => v !== null);

  if (valuedRevEntities.length > 0) {
    totalRecognizedRevenue = Number(valuedRevEntities.reduce((acc, v) => acc + v, 0).toFixed(2));
  } else if (!oppMixedCurrency && wonOpps.length > 0) {
    const wonValues = wonOpps
      .map((o) => extractFiniteNumber(o.payload || {}, ['deal_value', 'amount']))
      .filter((v): v is number => v !== null);
    if (wonValues.length > 0) {
      totalRecognizedRevenue = Number(wonValues.reduce((acc, v) => acc + v, 0).toFixed(2));
    }
  }
  if (
    totalRecognizedRevenue === null &&
    typeof manualMetrics.totalRevenue === 'number' &&
    Number.isFinite(manualMetrics.totalRevenue)
  ) {
    totalRecognizedRevenue = manualMetrics.totalRevenue;
  }

  const metricValues: Record<string, number | null> = {
    total_leads: totalLeads,
    lead_qualification_rate: leadQualificationRate,
    qualified_pipeline_value: qualifiedPipelineValue,
    sales_conversion_rate: salesConversionRate,
    total_recognized_revenue: totalRecognizedRevenue,
  };

  // Determine honest data classification
  const anyDemo =
    isVihanaDemoAccount(tenantId) ||
    latestManual?.dataClassification === 'DEMO_DATA' ||
    entities.some((e) => e.payload?.dataClassification === 'DEMO_DATA' || e.payload?.is_demo === true);

  const metricVals = Object.values(metricValues);
  const nonNullCount = metricVals.filter((v) => v !== null).length;

  let dataClassification: WorkflowKpiSyncSummary['dataClassification'] = 'UNAVAILABLE';
  if (entities.length === 0 && nonNullCount === 0) {
    dataClassification = anyDemo ? 'DEMO_DATA' : 'UNAVAILABLE';
  } else if (anyDemo) {
    dataClassification = 'DEMO_DATA';
  } else if (nonNullCount === metricVals.length && !oppMixedCurrency && !revMixedCurrency) {
    dataClassification = 'VERIFIED_ACTUALS';
  } else if (nonNullCount > 0) {
    dataClassification = 'PARTIAL_DATA';
  }

  return {
    metricValues,
    derivedDetails: {
      totalLeads,
      sqls,
      wonDeals,
      qualifiedPipelineValue,
      salesConversionRate,
      totalRecognizedRevenue,
      leadQualificationRate,
    },
    dataClassification,
  };
}
