import type { CalculationExecutionContract, InputSourceType } from '../calculation-engine/types.js';
import { isSupabaseConfigured, sbInsert, sbSelect } from '../supabase-admin.js';
import { CANONICAL_METRIC_DEFINITIONS, normalizeMetricRecord } from './canonicalMetrics.js';
import { deriveCanonicalMetricsFromEntities, getStandardModelSummary } from './standardBusinessModel.js';

export type FieldSourceKind =
  | 'CONNECTED_ENTITIES'
  | 'CONFIRMED_WORKSPACE'
  | 'PREVIOUS_CALCULATION'
  | 'MANUAL_ENTRY'
  | 'UNAVAILABLE';

export interface ToolInputReviewItem {
  key: string;
  label: string;
  unit: string;
  value: number | null;
  source: FieldSourceKind;
  sourceLabel: string;
  reportingPeriod: string | null;
  currency: string | null;
  valid: boolean;
  validationMessage: string | null;
}

export interface ToolPrefillContext {
  toolId: string;
  reportingPeriod: string;
  currency: string;
  inputs: ToolInputReviewItem[];
  availableCount: number;
  requiredCount: number;
  completenessPct: number;
  completenessFormula: string;
  reliabilityStatus: 'HIGH_RELIABILITY' | 'PARTIAL_CONNECTED' | 'MANUAL_READY' | 'INCOMPLETE';
  missingInputs: string[];
  connectedSources: string[];
}

export interface ToolMetadataSpec {
  toolId: string;
  requiredKeys: Array<{ key: string; label: string; unit: string; min: number; max?: number }>;
  connectedCanonicalKeys: string[];
}

export const TOOL_METADATA_SPECS: Record<string, ToolMetadataSpec> = {
  'tool-01': {
    toolId: 'tool-01',
    connectedCanonicalKeys: ['opportunities', 'winRate', 'acv'],
    requiredKeys: [
      { key: 'opportunities', label: 'Monthly Qualified Opportunities', unit: 'count', min: 0 },
      { key: 'winRate', label: 'Win Rate', unit: '%', min: 0, max: 100 },
      { key: 'acv', label: 'Average Contract Value (ACV)', unit: 'USD', min: 0 },
    ],
  },
  'tool-02': {
    toolId: 'tool-02',
    connectedCanonicalKeys: ['opportunities', 'winRate', 'acv', 'cycleDays'],
    requiredKeys: [
      { key: 'opportunities', label: 'Active Qualified Opportunities', unit: 'count', min: 0 },
      { key: 'winRate', label: 'Win Rate', unit: '%', min: 0, max: 100 },
      { key: 'acv', label: 'Average Selling Price', unit: 'USD', min: 0 },
      { key: 'cycleDays', label: 'Sales Cycle Length', unit: 'days', min: 1 },
    ],
  },
  'tool-03': {
    toolId: 'tool-03',
    connectedCanonicalKeys: ['salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin', 'monthlyChurn'],
    requiredKeys: [
      { key: 'salesMarketingSpend', label: 'Quarterly S&M Spend', unit: 'USD', min: 0 },
      { key: 'newCustomers', label: 'New Customers Acquired', unit: 'count', min: 1 },
      { key: 'arpaMonthly', label: 'Monthly ARPA', unit: 'USD/mo', min: 1 },
      { key: 'grossMargin', label: 'Gross Margin', unit: '%', min: 1, max: 100 },
      { key: 'monthlyChurn', label: 'Monthly Logo Churn', unit: '%', min: 0.01, max: 100 },
    ],
  },
  'tool-04': {
    toolId: 'tool-04',
    connectedCanonicalKeys: ['totalRevenue'],
    requiredKeys: [
      { key: 'investment', label: 'Total Program Investment', unit: 'USD', min: 1 },
      { key: 'annualGain', label: 'Expected Annual Gain', unit: 'USD', min: 0 },
    ],
  },
  'tool-05': {
    toolId: 'tool-05',
    connectedCanonicalKeys: [],
    requiredKeys: [
      { key: 'dataHygiene', label: 'CRM Data Hygiene', unit: '1-10', min: 1, max: 10 },
      { key: 'workflowDocs', label: 'Workflow Documentation', unit: '1-10', min: 1, max: 10 },
      { key: 'telemetry', label: 'Pipeline Telemetry', unit: '1-10', min: 1, max: 10 },
      { key: 'governance', label: 'AI Governance & Compliance', unit: '1-10', min: 1, max: 10 },
      { key: 'enablement', label: 'Team Enablement', unit: '1-10', min: 1, max: 10 },
      { key: 'execSponsorship', label: 'Executive Sponsorship', unit: '1-10', min: 1, max: 10 },
    ],
  },
  'tool-06': {
    toolId: 'tool-06',
    connectedCanonicalKeys: [],
    requiredKeys: [
      { key: 'leadCapture', label: 'Lead Capture Automation', unit: '1-10', min: 1, max: 10 },
      { key: 'routing', label: 'Territory & Lead Routing', unit: '1-10', min: 1, max: 10 },
      { key: 'enrichment', label: 'Account Enrichment', unit: '1-10', min: 1, max: 10 },
      { key: 'handoff', label: 'Marketing-to-Sales Handoff', unit: '1-10', min: 1, max: 10 },
      { key: 'crmSync', label: 'CRM Bi-Directional Sync', unit: '1-10', min: 1, max: 10 },
      { key: 'alerts', label: 'Deal Risk Alerts', unit: '1-10', min: 1, max: 10 },
      { key: 'reporting', label: 'Automated Reporting', unit: '1-10', min: 1, max: 10 },
    ],
  },
  'tool-07': {
    toolId: 'tool-07',
    connectedCanonicalKeys: [],
    requiredKeys: [
      { key: 'reps', label: 'Active Sales Reps', unit: 'count', min: 1 },
      { key: 'adminHoursPerWeek', label: 'Weekly Non-Selling Admin Hours / Rep', unit: 'hrs/wk', min: 0, max: 60 },
      { key: 'hourlyLoadedCost', label: 'Loaded Hourly Cost', unit: 'USD/hr', min: 1 },
    ],
  },
  'tool-08': {
    toolId: 'tool-08',
    connectedCanonicalKeys: [],
    requiredKeys: [
      { key: 'prospecting', label: 'Prospecting', unit: '1-10', min: 1, max: 10 },
      { key: 'qualification', label: 'Qualification', unit: '1-10', min: 1, max: 10 },
      { key: 'discovery', label: 'Discovery Notes & Sync', unit: '1-10', min: 1, max: 10 },
      { key: 'proposals', label: 'Proposal / CPQ', unit: '1-10', min: 1, max: 10 },
      { key: 'approvals', label: 'Deal Desk Approvals', unit: '1-10', min: 1, max: 10 },
      { key: 'forecasting', label: 'Forecast Rollup', unit: '1-10', min: 1, max: 10 },
      { key: 'onboarding', label: 'Customer Handoff', unit: '1-10', min: 1, max: 10 },
      { key: 'renewals', label: 'Renewal Tracking', unit: '1-10', min: 1, max: 10 },
    ],
  },
  'tool-09': {
    toolId: 'tool-09',
    connectedCanonicalKeys: [],
    requiredKeys: [
      { key: 'icp', label: 'ICP Definition', unit: '1-10', min: 1, max: 10 },
      { key: 'positioning', label: 'Market Positioning', unit: '1-10', min: 1, max: 10 },
      { key: 'demandGen', label: 'Demand Generation', unit: '1-10', min: 1, max: 10 },
      { key: 'pipelineMgmt', label: 'Pipeline Governance', unit: '1-10', min: 1, max: 10 },
      { key: 'salesPlaybooks', label: 'Sales Playbooks', unit: '1-10', min: 1, max: 10 },
      { key: 'pricing', label: 'Pricing & Packaging', unit: '1-10', min: 1, max: 10 },
      { key: 'revops', label: 'RevOps & Telemetry', unit: '1-10', min: 1, max: 10 },
      { key: 'enablement', label: 'Enablement', unit: '1-10', min: 1, max: 10 },
      { key: 'retention', label: 'NRR & Expansion', unit: '1-10', min: 1, max: 10 },
      { key: 'leadership', label: 'GTM Alignment', unit: '1-10', min: 1, max: 10 },
    ],
  },
};

export interface ToolHistoryRecord {
  executionId: string;
  tenantId: string;
  toolOrModelId: string;
  toolName: string;
  modelVersion: string;
  inputSource: InputSourceType;
  inputSourceRefs: string[];
  dataClassification: string;
  inputData: Record<string, unknown>;
  calculationResult: CalculationExecutionContract['calculationResult'];
  recommendations: string[];
  timestamp: string;
  persistenceStatus: 'SUPABASE_PERSISTED' | 'EPHEMERAL_MEMORY_PENDING_MIGRATION';
}

const memoryToolHistory = new Map<string, ToolHistoryRecord[]>();

export function clearToolHistoryMemoryForTest(): void {
  memoryToolHistory.clear();
}

export function generateToolRecommendations(
  execution: CalculationExecutionContract,
  prefill?: ToolPrefillContext | null
): string[] {
  const recs: string[] = [];
  const res = execution.calculationResult;
  if (!res) return recs;

  const toolId = execution.toolOrModelId;
  const inputs = (execution.inputData || {}) as Record<string, number>;

  if (toolId === 'tool-01') {
    const winRate = Number(inputs.winRate ?? 0);
    if (winRate < 25) {
      recs.push('Win rate is below 25%; prioritize stage-exit qualification criteria to lift annualized revenue without increasing lead spend.');
    } else {
      recs.push('Maintain current qualification conversion discipline and test ACV expansion levers on top-tier opportunities.');
    }
  } else if (toolId === 'tool-02') {
    const cycleDays = Number(inputs.cycleDays ?? 0);
    if (cycleDays > 60) {
      recs.push(`Sales cycle length (${cycleDays} days) is a primary velocity lever; audit late-stage legal/procurement bottlenecks.`);
    } else {
      recs.push('Cycle speed is compact; focus on expanding qualified active opportunities to scale daily revenue velocity.');
    }
  } else if (toolId === 'tool-03') {
    const ratio = res.primaryNumericValue ?? 0;
    const payback = res.supportingKpis.find((k) => k.key === 'cac_payback')?.numericValue ?? 0;
    if (ratio < 3) {
      recs.push(`LTV:CAC (${ratio.toFixed(2)}x) is under 3.0x; prioritize monthly churn reduction or S&M spend efficiency.`);
    }
    if (payback > 12) {
      recs.push(`CAC payback (${payback.toFixed(1)} months) exceeds 12 months; review ARPA expansion and onboarding speed.`);
    }
    if (ratio >= 3 && payback <= 12) {
      recs.push(`Unit economics (${ratio.toFixed(2)}x LTV:CAC, ${payback.toFixed(1)} mo payback) support disciplined pipeline scaling.`);
    }
  } else if (toolId === 'tool-04') {
    const roi = res.primaryNumericValue ?? 0;
    if (roi < 0) {
      recs.push('Projected 12-month gain does not recover investment; re-scope initiative milestones or validate expected annual gain assumptions.');
    } else {
      recs.push('Positive 12-month ROI; track realized benefit monthly against baseline actuals in Executive Overview.');
    }
  } else if (toolId === 'tool-05' || toolId === 'tool-06' || toolId === 'tool-08' || toolId === 'tool-09') {
    const weakDims = Object.entries(inputs)
      .filter(([, v]) => typeof v === 'number' && v < 6)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3);
    if (weakDims.length > 0) {
      recs.push(
        `Lowest-scoring dimensions requiring priority remediation: ${weakDims.map(([k, v]) => `${k} (${v}/10)`).join(', ')}.`
      );
    } else {
      recs.push('All evaluated dimensions score 6/10 or higher; standardize telemetry governance to sustain maturity.');
    }
  } else if (toolId === 'tool-07') {
    const fte = res.supportingKpis.find((k) => k.key === 'fte_lost')?.numericValue ?? 0;
    if (fte >= 1) {
      recs.push(`Administrative drag equals ${fte.toFixed(1)} FTE; automate CRM logging and account research to reclaim selling capacity.`);
    } else {
      recs.push('Administrative overhead is under 1.0 FTE; monitor rep selling-time allocation quarterly.');
    }
  }

  if (prefill && prefill.connectedSources.length === 0) {
    recs.push('Connect Google Sheets or Zoho CRM in Integrations to feed this tool with live verified actuals.');
  }

  return recs;
}

export async function buildToolPrefillContext(params: {
  tenantId: string;
  toolId: string;
  manualRecord?: { reportingPeriod?: string; currency?: string; metrics?: Record<string, unknown> } | null;
}): Promise<ToolPrefillContext> {
  const spec = TOOL_METADATA_SPECS[params.toolId];
  if (!spec) {
    return {
      toolId: params.toolId,
      reportingPeriod: 'Current Period',
      currency: 'USD',
      inputs: [],
      availableCount: 0,
      requiredCount: 0,
      completenessPct: 0,
      completenessFormula: 'Input Completeness (%) = (Valid Non-Null Inputs / Total Required Inputs) × 100',
      reliabilityStatus: 'INCOMPLETE',
      missingInputs: [],
      connectedSources: [],
    };
  }

  const [entityMetrics, entitySummary, history] = await Promise.all([
    deriveCanonicalMetricsFromEntities(params.tenantId),
    getStandardModelSummary(params.tenantId),
    listToolExecutionHistory(params.tenantId, params.toolId, 1),
  ]);

  const workspaceNorm = normalizeMetricRecord(params.manualRecord?.metrics || {}).metrics;
  // Derive salesMarketingSpend if both marketingSpend and salesSpend are present
  if (
    workspaceNorm.salesMarketingSpend === undefined &&
    workspaceNorm.marketingSpend !== undefined &&
    workspaceNorm.salesSpend !== undefined
  ) {
    workspaceNorm.salesMarketingSpend = Number(
      (workspaceNorm.marketingSpend + workspaceNorm.salesSpend).toFixed(2)
    );
  }

  const lastRunInputs = (history[0]?.inputData || {}) as Record<string, unknown>;
  const reportingPeriod = params.manualRecord?.reportingPeriod || 'Current Period';
  const currency = params.manualRecord?.currency || 'USD';

  const inputs: ToolInputReviewItem[] = spec.requiredKeys.map((req) => {
    let val: number | null = null;
    let source: FieldSourceKind = 'UNAVAILABLE';
    let sourceLabel = 'Not available — enter manually';

    if (typeof entityMetrics[req.key] === 'number' && Number.isFinite(entityMetrics[req.key])) {
      val = entityMetrics[req.key];
      source = 'CONNECTED_ENTITIES';
      sourceLabel = `Connected Entities (${entitySummary.sources.join(', ') || 'CRM/Sheets'})`;
    } else if (typeof workspaceNorm[req.key] === 'number' && Number.isFinite(workspaceNorm[req.key])) {
      val = workspaceNorm[req.key];
      source = 'CONFIRMED_WORKSPACE';
      sourceLabel = 'Confirmed Workspace Metrics';
    } else if (typeof lastRunInputs[req.key] === 'number' && Number.isFinite(lastRunInputs[req.key] as number)) {
      val = lastRunInputs[req.key] as number;
      source = 'PREVIOUS_CALCULATION';
      sourceLabel = 'Previous Saved Calculation';
    }

    let valid = val !== null;
    let validationMessage: string | null = null;
    if (val !== null) {
      if (val < req.min) {
        valid = false;
        validationMessage = `${req.label} must be >= ${req.min}.`;
      } else if (req.max !== undefined && val > req.max) {
        valid = false;
        validationMessage = `${req.label} must be <= ${req.max}.`;
      }
    }

    return {
      key: req.key,
      label: req.label,
      unit: req.unit,
      value: val,
      source,
      sourceLabel,
      reportingPeriod: val !== null ? reportingPeriod : null,
      currency: req.unit.includes('USD') ? currency : null,
      valid,
      validationMessage,
    };
  });

  const availableCount = inputs.filter((i) => i.value !== null && i.valid).length;
  const requiredCount = inputs.length;
  const completenessPct = requiredCount > 0 ? Math.round((availableCount / requiredCount) * 100) : 0;
  const missingInputs = inputs.filter((i) => i.value === null).map((i) => i.key);
  const connectedCount = inputs.filter(
    (i) => i.source === 'CONNECTED_ENTITIES' || i.source === 'CONFIRMED_WORKSPACE'
  ).length;

  let reliabilityStatus: ToolPrefillContext['reliabilityStatus'] = 'INCOMPLETE';
  if (availableCount === requiredCount) {
    reliabilityStatus = connectedCount === requiredCount ? 'HIGH_RELIABILITY' : connectedCount > 0 ? 'PARTIAL_CONNECTED' : 'MANUAL_READY';
  } else if (connectedCount > 0) {
    reliabilityStatus = 'PARTIAL_CONNECTED';
  }

  return {
    toolId: params.toolId,
    reportingPeriod,
    currency,
    inputs,
    availableCount,
    requiredCount,
    completenessPct,
    completenessFormula: 'Input Completeness (%) = (Valid Non-Null Inputs / Total Required Inputs) × 100',
    reliabilityStatus,
    missingInputs,
    connectedSources: entitySummary.sources,
  };
}

export async function saveToolExecutionHistory(
  execution: CalculationExecutionContract,
  recommendations: string[]
): Promise<ToolHistoryRecord> {
  const existing = memoryToolHistory.get(execution.tenantId) || [];

  // Duplicate-retry protection: if identical tool + inputs were saved within the last 5 seconds, return existing record
  const nowMs = Date.now();
  const sig = JSON.stringify(execution.inputData || {});
  const recentDup = existing.find(
    (h) =>
      h.toolOrModelId === execution.toolOrModelId &&
      JSON.stringify(h.inputData || {}) === sig &&
      nowMs - new Date(h.timestamp).getTime() < 5000
  );
  if (recentDup) {
    return recentDup;
  }

  let persistedToDb = false;
  if (isSupabaseConfigured()) {
    const dbRes = await sbInsert('calculation_executions', {
      execution_id: execution.executionId,
      user_id: execution.tenantId,
      engine_kind: execution.engineKind,
      tool_or_model_id: execution.toolOrModelId,
      model_version: execution.modelVersion,
      input_source: execution.inputSource,
      input_source_refs: execution.inputSourceRefs,
      data_classification: execution.dataClassification,
      input_data: execution.inputData,
      calculation_result: {
        ...(execution.calculationResult || {}),
        recommendations,
      },
      execution_status: execution.executionStatus,
    });
    if (dbRes.ok) persistedToDb = true;
  }

  const record: ToolHistoryRecord = {
    executionId: execution.executionId,
    tenantId: execution.tenantId,
    toolOrModelId: execution.toolOrModelId,
    toolName: execution.name,
    modelVersion: execution.modelVersion,
    inputSource: execution.inputSource,
    inputSourceRefs: execution.inputSourceRefs,
    dataClassification: execution.dataClassification,
    inputData: execution.inputData,
    calculationResult: execution.calculationResult,
    recommendations,
    timestamp: execution.timestamp,
    persistenceStatus: persistedToDb
      ? 'SUPABASE_PERSISTED'
      : 'EPHEMERAL_MEMORY_PENDING_MIGRATION',
  };

  memoryToolHistory.set(execution.tenantId, [record, ...existing].slice(0, 50));
  return record;
}

export async function listToolExecutionHistory(
  tenantId: string,
  toolId?: string,
  limit = 15
): Promise<ToolHistoryRecord[]> {
  if (isSupabaseConfigured()) {
    const filter = toolId
      ? `?user_id=eq.${encodeURIComponent(tenantId)}&engine_kind=eq.tool&tool_or_model_id=eq.${encodeURIComponent(toolId)}&order=created_at.desc&limit=${limit}`
      : `?user_id=eq.${encodeURIComponent(tenantId)}&engine_kind=eq.tool&order=created_at.desc&limit=${limit}`;
    const res = await sbSelect<any[]>('calculation_executions', filter);
    if (res.ok && Array.isArray(res.data) && res.data.length > 0) {
      return res.data.map((row) => ({
        executionId: String(row.execution_id),
        tenantId: String(row.user_id),
        toolOrModelId: String(row.tool_or_model_id),
        toolName: String(row.tool_or_model_id),
        modelVersion: String(row.model_version || '1.0.0'),
        inputSource: (row.input_source || 'manual') as InputSourceType,
        inputSourceRefs: Array.isArray(row.input_source_refs) ? row.input_source_refs : [],
        dataClassification: String(row.data_classification || 'ACTUAL_DATA'),
        inputData: row.input_data || {},
        calculationResult: row.calculation_result || null,
        recommendations: Array.isArray(row.calculation_result?.recommendations)
          ? row.calculation_result.recommendations
          : [],
        timestamp: row.created_at,
        persistenceStatus: 'SUPABASE_PERSISTED',
      }));
    }
  }

  const mem = memoryToolHistory.get(tenantId) || [];
  const filtered = toolId ? mem.filter((m) => m.toolOrModelId === toolId) : mem;
  return filtered.slice(0, limit);
}

export function getToolCanonicalMetricCatalog() {
  return CANONICAL_METRIC_DEFINITIONS;
}
