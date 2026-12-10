import { DISABLED_SPEC_REVIEW_MODELS } from '../model-engine/types.js';
import type { CalculationExecutionContract } from '../calculation-engine/types.js';
import { isSupabaseConfigured, sbInsert, sbSelect } from '../supabase-admin.js';
import { normalizeMetricRecord } from './canonicalMetrics.js';
import { PersistenceStatus, toPersistenceStatus } from './persistenceStatus.js';
import { deriveCanonicalMetricsFromEntities, getStandardModelSummary } from './standardBusinessModel.js';

export type KpiCategory =
  | 'Revenue and Growth'
  | 'Sales Performance'
  | 'Marketing Performance'
  | 'Customer Acquisition'
  | 'Customer Retention'
  | 'Customer Lifetime Value'
  | 'Revenue Operations'
  | 'Financial Performance'
  | 'Pipeline Health'
  | 'Forecasting'
  | 'Business Efficiency'
  | 'AI and Automation Readiness';

export interface KpiDefinitionResult {
  id: string;
  name: string;
  category: KpiCategory;
  definition: string;
  methodology: string;
  requiredMetrics: string[];
  unit: string;
  currency: string | null;
  reportingPeriod: string;
  dataSource: string;
  status: 'CALCULATED' | 'MISSING_INPUTS';
  value: number | null;
  formattedValue: string;
  missingInputs: string[];
  explanation: string;
}

export interface ModelGovernanceRecord {
  modelNumber: string;
  name: string;
  category: string;
  enabled: boolean;
  calibrationGap: string | null;
  requiredCanonicalKeys: string[];
  dataSourceRequirements: string;
}

export const MODEL_GOVERNANCE_CATALOG: ModelGovernanceRecord[] = [
  { modelNumber: '01', name: 'Revenue Velocity Equation', category: 'Revenue Intelligence', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['opportunities', 'winRate', 'acv', 'cycleDays'], dataSourceRequirements: 'CRM Opportunities / Manual Funnel Metrics' },
  { modelNumber: '02', name: 'Funnel Entropy Model', category: 'Revenue Intelligence', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Stage Count Distribution' },
  { modelNumber: '03', name: 'Bayesian Win Probability', category: 'Revenue Intelligence', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['winRate'], dataSourceRequirements: 'Historical Win Rate & Signal Likelihoods' },
  { modelNumber: '04', name: 'Markov Sales Funnel Model', category: 'Pipeline Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Stage Transition Matrix' },
  { modelNumber: '05', name: 'Pipeline Leakage Function', category: 'Pipeline Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Stage Entered & Lost Counts' },
  { modelNumber: '06', name: 'Stage Conversion Elasticity', category: 'Pipeline Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Stage Conversion Rates & Deal Value' },
  { modelNumber: '07', name: 'Pipeline Coverage Confidence', category: 'Pipeline Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['pipelineValue'], dataSourceRequirements: 'Weighted Pipeline Cohorts & Quota Target' },
  { modelNumber: '08', name: 'Sales Cycle Variance', category: 'Pipeline Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['cycleDays'], dataSourceRequirements: 'Deal Cycle Duration Samples' },
  { modelNumber: '09', name: 'Revenue Forecast Confidence Interval', category: 'Predictive Revenue', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['totalRevenue'], dataSourceRequirements: 'Historical Revenue Mean & Variance' },
  { modelNumber: '10', name: 'Monte Carlo Revenue Simulation', category: 'Predictive Revenue', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Open Deal Value & Win Probability List' },
  { modelNumber: '11', name: 'Expected Revenue Value (ERV)', category: 'Predictive Revenue', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['acv', 'winRate'], dataSourceRequirements: 'Deal ACV & Win Probabilities' },
  { modelNumber: '12', name: 'Revenue at Risk (RaR)', category: 'Predictive Revenue', enabled: false, calibrationGap: 'Requires historical cohort drawdown & loss-tail calibration.', requiredCanonicalKeys: ['totalRevenue'], dataSourceRequirements: 'Historical Revenue Volatility & Churn Cohorts' },
  { modelNumber: '13', name: 'Lead Decay Function', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['newLeads'], dataSourceRequirements: 'Lead Response Latency & Half-Life' },
  { modelNumber: '14', name: 'CRM Data Decay Index', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'CRM Field Completeness & Staleness Rates' },
  { modelNumber: '15', name: 'Customer Lifetime Value (Probabilistic)', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['arpaMonthly', 'grossMargin', 'monthlyChurn'], dataSourceRequirements: 'ARPA, Gross Margin, Monthly Churn, Discount Rate' },
  { modelNumber: '16', name: 'Marketing Attribution Model', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['marketingSpend'], dataSourceRequirements: 'Multi-Channel Touchpoint Revenue Permutations' },
  { modelNumber: '17', name: 'Customer Acquisition Efficiency', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: ['salesMarketingSpend', 'newCustomers'], dataSourceRequirements: 'S&M Spend & Net New ARR / Customers' },
  { modelNumber: '18', name: 'Virality Coefficient', category: 'Marketing Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Invites per Customer & Invite Conversion Rate' },
  { modelNumber: '19', name: 'Marketing Mix Optimization', category: 'Marketing Mathematics', enabled: false, calibrationGap: 'Requires multi-period channel spend-response elasticity calibration.', requiredCanonicalKeys: ['marketingSpend'], dataSourceRequirements: 'Historical Channel Spend & Attributed Revenue Series' },
  { modelNumber: '20', name: 'AI Opportunity Score', category: 'AI Sales Mathematics', enabled: false, calibrationGap: 'Requires empirically calibrated win/loss feature weights.', requiredCanonicalKeys: ['opportunities'], dataSourceRequirements: 'Historical Closed-Won / Closed-Lost Deal Features' },
  { modelNumber: '21', name: 'Buying Intent Function', category: 'AI Sales Mathematics', enabled: false, calibrationGap: 'Requires calibrated intent-signal decay and weight parameters.', requiredCanonicalKeys: [], dataSourceRequirements: 'First/Third-Party Intent Telemetry Logs' },
  { modelNumber: '22', name: 'Customer Churn Probability', category: 'AI Sales Mathematics', enabled: false, calibrationGap: 'Requires longitudinal retention & product usage survival calibration.', requiredCanonicalKeys: ['monthlyChurn'], dataSourceRequirements: 'Cohort Retention & Usage Telemetry' },
  { modelNumber: '23', name: 'Next Best Action Score', category: 'AI Sales Mathematics', enabled: true, calibrationGap: null, requiredCanonicalKeys: [], dataSourceRequirements: 'Action Success Probability, Value Impact & Cost' },
  { modelNumber: '24', name: 'Graph Relationship Score', category: 'AI Sales Mathematics', enabled: false, calibrationGap: 'Requires stakeholder engagement graph centrality calibration.', requiredCanonicalKeys: [], dataSourceRequirements: 'Multi-Threaded Contact & Activity Graph' },
  { modelNumber: '25', name: 'Revenue Operating System Equation', category: 'AI Sales Mathematics', enabled: false, calibrationGap: 'Requires cross-functional validated weights across Marketing, Sales & CS.', requiredCanonicalKeys: ['totalRevenue'], dataSourceRequirements: 'Full Cross-Module Historical Telemetry' },
];

export async function buildModelPrefillContext(params: {
  tenantId: string;
  modelNumber: string;
  manualMetrics?: Record<string, unknown>;
}) {
  const code = params.modelNumber.padStart(2, '0');
  const gov = MODEL_GOVERNANCE_CATALOG.find((m) => m.modelNumber === code);
  const [entityMetrics, entitySummary] = await Promise.all([
    deriveCanonicalMetricsFromEntities(params.tenantId),
    getStandardModelSummary(params.tenantId),
  ]);
  const workspaceNorm = normalizeMetricRecord(params.manualMetrics || {}).metrics;
  const combined: Record<string, number> = { ...workspaceNorm, ...entityMetrics };

  const prefillValues: Record<string, number> = {};
  if (code === '01') {
    if (combined.opportunities !== undefined) prefillValues.qualifiedOpportunities = combined.opportunities;
    if (combined.winRate !== undefined) prefillValues.winRatePct = combined.winRate;
    if (combined.acv !== undefined) prefillValues.avgContractValue = combined.acv;
    if (combined.cycleDays !== undefined) prefillValues.salesCycleDays = combined.cycleDays;
  } else if (code === '03') {
    if (combined.winRate !== undefined) prefillValues.priorWinPct = combined.winRate;
  } else if (code === '15') {
    if (combined.arpaMonthly !== undefined) prefillValues.monthlyArpa = combined.arpaMonthly;
    if (combined.grossMargin !== undefined) prefillValues.grossMarginPct = combined.grossMargin;
    if (combined.monthlyChurn !== undefined) prefillValues.monthlyChurnPct = combined.monthlyChurn;
  }

  return {
    modelNumber: code,
    enabled: !DISABLED_SPEC_REVIEW_MODELS.has(code),
    governance: gov || null,
    prefillValues,
    connectedSources: entitySummary.sources,
    missingCanonicalKeys: (gov?.requiredCanonicalKeys || []).filter((k) => combined[k] === undefined),
  };
}

export function computeKpiLibrary(params: {
  metrics: Record<string, unknown>;
  reportingPeriod: string;
  currency: string;
  dataSource: string;
}): { kpis: KpiDefinitionResult[]; calculatedCount: number; totalCount: number } {
  const m = normalizeMetricRecord(params.metrics || {}).metrics;
  const { reportingPeriod, currency, dataSource } = params;
  const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'INR' ? '₹' : '$';
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const smSpend =
    m.salesMarketingSpend ??
    (m.marketingSpend !== undefined && m.salesSpend !== undefined ? m.marketingSpend + m.salesSpend : undefined);

  const defs: Array<Omit<KpiDefinitionResult, 'reportingPeriod' | 'dataSource' | 'currency'> & { currencyReq?: boolean }> = [];

  const add = (
    id: string,
    name: string,
    category: KpiCategory,
    definition: string,
    methodology: string,
    requiredMetrics: string[],
    unit: string,
    calc: () => { value: number; formattedValue: string; explanation: string } | null,
    currencyReq = false
  ) => {
    const missingInputs = requiredMetrics.filter((k) => {
      if (k === 'salesMarketingSpend') return smSpend === undefined;
      return m[k] === undefined;
    });
    const res = missingInputs.length === 0 ? calc() : null;
    defs.push({
      id,
      name,
      category,
      definition,
      methodology,
      requiredMetrics,
      unit,
      currencyReq,
      status: res ? 'CALCULATED' : 'MISSING_INPUTS',
      value: res ? Number(res.value.toFixed(2)) : null,
      formattedValue: res ? res.formattedValue : 'Missing inputs',
      missingInputs,
      explanation: res ? res.explanation : `Requires: ${missingInputs.join(', ')}.`,
    });
  };

  add(
    'kpi-arr',
    'Annualized Run-Rate Revenue (ARR)',
    'Revenue and Growth',
    'Annualized recurring or run-rate revenue from confirmed period revenue.',
    'If monthly ARPA & customers exist: ARPA × Customers × 12; otherwise Total Revenue.',
    ['totalRevenue'],
    'USD',
    () => ({
      value: m.totalRevenue,
      formattedValue: `${sym}${Math.round(m.totalRevenue).toLocaleString(locale)}`,
      explanation: `Confirmed revenue for ${reportingPeriod}.`,
    }),
    true
  );

  add(
    'kpi-mrr',
    'Monthly Recurring Revenue (MRR)',
    'Revenue and Growth',
    'Normalized monthly revenue run-rate.',
    'Total Revenue / 12 (when annualized) or ARPA × Active Customers.',
    ['totalRevenue'],
    'USD/mo',
    () => {
      const mrr = m.totalRevenue / 12;
      return {
        value: mrr,
        formattedValue: `${sym}${Math.round(mrr).toLocaleString(locale)}/mo`,
        explanation: 'Annualized revenue divided by 12 months.',
      };
    },
    true
  );

  add(
    'kpi-pipeline-value',
    'Active Pipeline Value',
    'Pipeline Health',
    'Total monetary value of qualified open opportunities.',
    'Pipeline Value or Opportunities × ACV.',
    m.pipelineValue !== undefined ? ['pipelineValue'] : ['opportunities', 'acv'],
    'USD',
    () => {
      const val = m.pipelineValue !== undefined ? m.pipelineValue : m.opportunities * m.acv;
      return {
        value: val,
        formattedValue: `${sym}${Math.round(val).toLocaleString(locale)}`,
        explanation: 'Sum of qualified opportunity values.',
      };
    },
    true
  );

  add(
    'kpi-win-rate',
    'Opportunity Win Rate',
    'Sales Performance',
    'Percentage of qualified closed opportunities won.',
    '(Closed-Won / Total Closed) × 100.',
    ['winRate'],
    '%',
    () => ({
      value: m.winRate,
      formattedValue: `${m.winRate}%`,
      explanation: 'Validated close rate across qualified opportunities.',
    })
  );

  add(
    'kpi-sales-velocity',
    'Daily Sales Velocity',
    'Sales Performance',
    'Daily revenue generation pace through the sales funnel.',
    '(Opportunities × (Win Rate / 100) × ACV) / Sales Cycle Days.',
    ['opportunities', 'winRate', 'acv', 'cycleDays'],
    'USD/day',
    () => {
      if (m.cycleDays <= 0) return null;
      const v = (m.opportunities * (m.winRate / 100) * m.acv) / m.cycleDays;
      return {
        value: v,
        formattedValue: `${sym}${Math.round(v).toLocaleString(locale)}/day`,
        explanation: 'Daily expected pipeline conversion rate.',
      };
    },
    true
  );

  add(
    'kpi-acv',
    'Average Deal Size (ACV)',
    'Sales Performance',
    'Average contract value per won opportunity.',
    'Total Won Contract Value / Won Deals.',
    ['acv'],
    'USD',
    () => ({
      value: m.acv,
      formattedValue: `${sym}${Math.round(m.acv).toLocaleString(locale)}`,
      explanation: 'Mean deal size across active/won opportunities.',
    }),
    true
  );

  add(
    'kpi-cycle-days',
    'Sales Cycle Length',
    'Revenue Operations',
    'Average elapsed days from qualification to close.',
    'Mean(Close Date − Created Date).',
    ['cycleDays'],
    'days',
    () => ({
      value: m.cycleDays,
      formattedValue: `${m.cycleDays} days`,
      explanation: 'Observed average days to close.',
    })
  );

  add(
    'kpi-cac',
    'Customer Acquisition Cost (CAC)',
    'Customer Acquisition',
    'Fully loaded Sales & Marketing spend per new customer acquired.',
    'S&M Spend / New Customers Acquired.',
    ['salesMarketingSpend', 'newCustomers'],
    'USD',
    () => {
      if (m.newCustomers <= 0 || smSpend === undefined) return null;
      const cac = smSpend / m.newCustomers;
      return {
        value: cac,
        formattedValue: `${sym}${Math.round(cac).toLocaleString(locale)}`,
        explanation: 'Acquisition cost per net-new logo.',
      };
    },
    true
  );

  add(
    'kpi-ltv',
    'Customer Lifetime Value (LTV)',
    'Customer Lifetime Value',
    'Gross-margin lifetime contribution per customer.',
    '(Monthly ARPA × Gross Margin %) / Monthly Churn %.',
    ['arpaMonthly', 'grossMargin', 'monthlyChurn'],
    'USD',
    () => {
      if (m.monthlyChurn <= 0) return null;
      const ltv = (m.arpaMonthly * (m.grossMargin / 100)) / (m.monthlyChurn / 100);
      return {
        value: ltv,
        formattedValue: `${sym}${Math.round(ltv).toLocaleString(locale)}`,
        explanation: 'Expected gross-margin lifetime revenue per customer.',
      };
    },
    true
  );

  add(
    'kpi-cac-payback',
    'CAC Payback Period',
    'Financial Performance',
    'Months required to recover upfront CAC from monthly gross margin.',
    'CAC / (Monthly ARPA × Gross Margin %).',
    ['salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin'],
    'months',
    () => {
      const gmMo = m.arpaMonthly * (m.grossMargin / 100);
      if (m.newCustomers <= 0 || smSpend === undefined || gmMo <= 0) return null;
      const payback = smSpend / m.newCustomers / gmMo;
      return {
        value: payback,
        formattedValue: `${payback.toFixed(1)} mo`,
        explanation: 'Months of gross margin needed to recover CAC.',
      };
    }
  );

  add(
    'kpi-gross-margin',
    'Gross / Contribution Margin',
    'Financial Performance',
    'Share of revenue retained after direct delivery costs.',
    '((Revenue − COGS) / Revenue) × 100.',
    ['grossMargin'],
    '%',
    () => ({
      value: m.grossMargin,
      formattedValue: `${m.grossMargin}%`,
      explanation: 'Confirmed gross margin percentage.',
    })
  );

  add(
    'kpi-churn',
    'Monthly Customer Churn Rate',
    'Customer Retention',
    'Percentage of customers lost per month.',
    '(Churned Customers / Starting Customers) × 100.',
    ['monthlyChurn'],
    '%',
    () => ({
      value: m.monthlyChurn,
      formattedValue: `${m.monthlyChurn}%`,
      explanation: 'Confirmed monthly customer logo churn.',
    })
  );

  add(
    'kpi-retention',
    'Monthly Customer Retention Rate',
    'Customer Retention',
    'Percentage of customers retained each month.',
    '100% − Monthly Churn Rate (%).',
    ['monthlyChurn'],
    '%',
    () => {
      const ret = 100 - m.monthlyChurn;
      return {
        value: ret,
        formattedValue: `${ret.toFixed(1)}%`,
        explanation: 'Complement of monthly customer churn.',
      };
    }
  );

  add(
    'kpi-marketing-roi',
    'Marketing ROI',
    'Marketing Performance',
    'Net revenue return on marketing expenditure.',
    '((Total Revenue − Marketing Spend) / Marketing Spend) × 100.',
    ['totalRevenue', 'marketingSpend'],
    '%',
    () => {
      if (m.marketingSpend <= 0) return null;
      const roi = ((m.totalRevenue - m.marketingSpend) / m.marketingSpend) * 100;
      return {
        value: roi,
        formattedValue: `${roi.toFixed(1)}%`,
        explanation: 'Revenue generated relative to marketing spend.',
      };
    }
  );

  add(
    'kpi-lead-conversion',
    'Lead-to-Opportunity Conversion',
    'Marketing Performance',
    'Ratio of qualified opportunities created from new leads.',
    '(Qualified Opportunities / New Leads) × 100.',
    ['opportunities', 'newLeads'],
    '%',
    () => {
      if (m.newLeads <= 0) return null;
      const conv = (m.opportunities / m.newLeads) * 100;
      return {
        value: conv,
        formattedValue: `${conv.toFixed(1)}%`,
        explanation: 'Share of new leads converting to qualified opportunities.',
      };
    }
  );

  const kpis: KpiDefinitionResult[] = defs.map(({ currencyReq, ...rest }) => ({
    ...rest,
    currency: currencyReq ? currency : null,
    reportingPeriod,
    dataSource,
  }));

  return {
    kpis,
    calculatedCount: kpis.filter((k) => k.status === 'CALCULATED').length,
    totalCount: kpis.length,
  };
}

const memoryModelHistory = new Map<string, CalculationExecutionContract[]>();

export function clearModelHistoryMemoryForTest(): void {
  memoryModelHistory.clear();
}

export async function saveModelExecutionHistory(
  exec: CalculationExecutionContract
): Promise<PersistenceStatus> {
  const existing = memoryModelHistory.get(exec.tenantId) || [];
  memoryModelHistory.set(exec.tenantId, [exec, ...existing].slice(0, 50));

  if (!isSupabaseConfigured()) {
    return toPersistenceStatus(false, 'Supabase is not configured; stored in memory fallback.');
  }

  try {
    const dbRes = await sbInsert('calculation_executions', {
      execution_id: exec.executionId,
      user_id: exec.tenantId,
      engine_kind: exec.engineKind,
      tool_or_model_id: exec.toolOrModelId,
      model_version: exec.modelVersion,
      input_source: exec.inputSource,
      input_source_refs: exec.inputSourceRefs,
      data_classification: exec.dataClassification,
      input_data: exec.inputData,
      calculation_result: exec.calculationResult,
      execution_status: exec.executionStatus,
    });
    return toPersistenceStatus(
      dbRes.ok,
      dbRes.error || `Database insert failed (${dbRes.status})`
    );
  } catch (err) {
    return toPersistenceStatus(false, err, 'Database insert threw an error.');
  }
}

export async function listModelExecutionHistory(
  tenantId: string,
  modelNumber?: string
): Promise<CalculationExecutionContract[]> {
  if (isSupabaseConfigured()) {
    const modelFilter = modelNumber
      ? `&tool_or_model_id=eq.${encodeURIComponent(`model-${modelNumber.padStart(2, '0')}`)}`
      : '';
    const res = await sbSelect<any[]>(
      'calculation_executions',
      `?user_id=eq.${encodeURIComponent(tenantId)}&engine_kind=eq.model${modelFilter}&order=created_at.desc&limit=20`
    );
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      return res.data.map((row) => ({
        executionId: row.execution_id,
        tenantId: row.user_id,
        engineKind: 'model',
        toolOrModelId: row.tool_or_model_id,
        name: row.tool_or_model_id,
        modelVersion: row.model_version,
        inputData: row.input_data || {},
        inputSource: row.input_source || 'manual',
        inputSourceRefs: row.input_source_refs || [],
        dataClassification: row.data_classification || 'MODEL_ESTIMATE',
        validationResult: { valid: true, issues: [] },
        calculationResult: row.calculation_result || null,
        executionStatus: row.execution_status || 'COMPLETED',
        timestamp: row.created_at,
      }));
    }
  }
  const mem = memoryModelHistory.get(tenantId) || [];
  if (!modelNumber) return mem;
  const target = `model-${modelNumber.padStart(2, '0')}`;
  return mem.filter((m) => m.toolOrModelId === target);
}
