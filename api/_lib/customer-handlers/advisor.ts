import { executeCalculation } from '../calculation-engine/index.js';
import type { CalculationExecutionContract } from '../calculation-engine/types.js';
import { buildDataQualitySummary, normalizeMetricRecord } from './canonicalMetrics.js';
import { computeKpiLibrary } from './kpiIntelligenceLibrary.js';

export interface StructuredRecommendation {
  observation: string;
  supportingEvidence: string;
  businessImpact: string;
  recommendedAction: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  missingInfoOrAssumptions: string;
  suggestedKpiToMonitor: string;
}

export interface AdvisorResponse {
  question: string;
  answer: string;
  reportingPeriod: string;
  aiEngineMode: 'DETERMINISTIC_GROUNDED_ENGINE';
  selectedEngineId: string | null;
  calculationExecution: CalculationExecutionContract | null;
  availableMetricsUsed: string[];
  missingInputs: string[];
  limitationsAndAssumptions: string[];
  recommendedNextSteps: string[];
  structuredRecommendations: StructuredRecommendation[];
  timestamp: string;
}

const memoryAdvisorHistory = new Map<string, AdvisorResponse[]>();

export function clearAdvisorHistoryForTest(): void {
  memoryAdvisorHistory.clear();
}

export function listAdvisorHistory(tenantId: string): AdvisorResponse[] {
  return memoryAdvisorHistory.get(tenantId) || [];
}

export function runGroundedBusinessAdvisor(params: {
  tenantId: string;
  question: string;
  validatedMetrics: Record<string, number>;
  reportingPeriod?: string;
  currency?: string;
  connectedSources?: string[];
  updatedAt?: string | null;
}): AdvisorResponse {
  const { tenantId, question } = params;
  const reportingPeriod = params.reportingPeriod || 'Current Period';
  const currency = params.currency || 'USD';
  const validatedMetrics = normalizeMetricRecord(params.validatedMetrics || {}).metrics;
  const q = question.toLowerCase();
  const availableKeys = Object.keys(validatedMetrics).filter(
    (k) => typeof validatedMetrics[k] === 'number' && Number.isFinite(validatedMetrics[k])
  );
  const dq = buildDataQualitySummary({
    metrics: validatedMetrics,
    updatedAt: params.updatedAt || null,
    connectedSources: params.connectedSources || [],
  });
  const kpiLib = computeKpiLibrary({
    metrics: validatedMetrics,
    reportingPeriod,
    currency,
    dataSource: dq.connectedSources.join(', ') || 'Workspace',
  });

  const recordAndReturn = (resp: Omit<AdvisorResponse, 'reportingPeriod' | 'aiEngineMode' | 'timestamp'>): AdvisorResponse => {
    const full: AdvisorResponse = {
      ...resp,
      reportingPeriod,
      aiEngineMode: 'DETERMINISTIC_GROUNDED_ENGINE',
      timestamp: new Date().toISOString(),
    };
    const prev = memoryAdvisorHistory.get(tenantId) || [];
    memoryAdvisorHistory.set(tenantId, [full, ...prev].slice(0, 25));
    return full;
  };

  // Intent 1: Missing metrics / Data quality
  if (q.includes('missing') || q.includes('what data') || q.includes('which model') || q.includes('incomplete')) {
    const coreKeys = ['opportunities', 'winRate', 'acv', 'cycleDays', 'salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin', 'monthlyChurn'];
    const missing = coreKeys.filter((k) => !availableKeys.includes(k));
    return recordAndReturn({
      question,
      answer:
        availableKeys.length === 0
          ? 'No validated business metrics are available yet in your workspace. Add manual inputs, confirm an uploaded document, or sync a connected CRM/Google Sheet before running calculations.'
          : `For ${reportingPeriod}, you have ${availableKeys.length} validated metric(s) (${availableKeys.join(', ')}) with ${dq.completenessPct}% core KPI completeness (${dq.freshnessStatus}). ${missing.length > 0 ? `Missing inputs: ${missing.join(', ')}.` : 'All core funnel and unit-economics inputs are available.'}`,
      selectedEngineId: null,
      calculationExecution: null,
      availableMetricsUsed: availableKeys,
      missingInputs: missing,
      limitationsAndAssumptions: [
        'Advisor uses deterministic grounded calculation only (no external LLM configured) and never fabricates missing figures.',
      ],
      recommendedNextSteps:
        missing.length > 0
          ? ['Enter missing metrics in Settings -> Manual Input or import from Google Sheets / Documents.']
          : ['Run Sales Velocity (Tool 02) and CAC/LTV (Tool 03).'],
      structuredRecommendations: missing.length
        ? [
            {
              observation: `${missing.length} core commercial input(s) are missing.`,
              supportingEvidence: `Completeness = ${dq.completenessPct}% (${dq.corePresentCount}/${dq.coreCount}).`,
              businessImpact: 'Incomplete inputs block downstream CAC payback, velocity, and retention diagnostics.',
              recommendedAction: `Supply ${missing.join(', ')} via Integrations, Document Intelligence, or Settings.`,
              priority: 'HIGH',
              missingInfoOrAssumptions: `Missing: ${missing.join(', ')}`,
              suggestedKpiToMonitor: 'Core KPI Completeness (%)',
            },
          ]
        : [],
    });
  }

  // Intent 2: Retention / Churn / Customer Growth
  if (q.includes('churn') || q.includes('retention') || q.includes('ltv') || q.includes('customer growth')) {
    const required = ['arpaMonthly', 'grossMargin', 'monthlyChurn'];
    const missing = required.filter((k) => validatedMetrics[k] === undefined);
    if (missing.length > 0) {
      return recordAndReturn({
        question,
        answer: `Cannot compute verified Customer Retention or LTV for ${reportingPeriod} because required inputs are missing: ${missing.join(', ')}.`,
        selectedEngineId: '15',
        calculationExecution: null,
        availableMetricsUsed: availableKeys,
        missingInputs: missing,
        limitationsAndAssumptions: ['ProfitMachines never fabricates churn, margin, or ARPA values.'],
        recommendedNextSteps: [`Provide ${missing.join(', ')} in Settings or Google Sheets.`],
        structuredRecommendations: [],
      });
    }
    const retKpi = kpiLib.kpis.find((k) => k.id === 'kpi-retention');
    const ltvKpi = kpiLib.kpis.find((k) => k.id === 'kpi-ltv');
    return recordAndReturn({
      question,
      answer: `For ${reportingPeriod}, confirmed Monthly Churn is ${validatedMetrics.monthlyChurn}% (Monthly Retention: ${retKpi?.formattedValue}), yielding an estimated LTV of ${ltvKpi?.formattedValue}.`,
      selectedEngineId: '15',
      calculationExecution: null,
      availableMetricsUsed: required,
      missingInputs: [],
      limitationsAndAssumptions: ['Deterministic lifetime calculation assumes constant monthly churn and gross margin.'],
      recommendedNextSteps: ['Track monthly churn and NRR/GRR cohorts in Revenue Intelligence.'],
      structuredRecommendations: [
        {
          observation: `Monthly churn is ${validatedMetrics.monthlyChurn}% with ${ltvKpi?.formattedValue} LTV.`,
          supportingEvidence: `ARPA=${validatedMetrics.arpaMonthly}, Gross Margin=${validatedMetrics.grossMargin}%, Churn=${validatedMetrics.monthlyChurn}%.`,
          businessImpact: 'Retention directly governs compounding ARR and LTV:CAC efficiency.',
          recommendedAction: 'Monitor cohort retention and run Model 15 in Analytics & Models for discounted survival sensitivity.',
          priority: validatedMetrics.monthlyChurn > 3 ? 'HIGH' : 'MEDIUM',
          missingInfoOrAssumptions: 'NRR/GRR expansion cohorts not yet imported.',
          suggestedKpiToMonitor: 'Monthly Customer Retention Rate (%)',
        },
      ],
    });
  }

  // Intent 3: CAC / Acquisition Cost / Marketing expenditure
  if (q.includes('cac') || q.includes('acquisition') || q.includes('marketing') || q.includes('channel')) {
    const required = ['salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin', 'monthlyChurn'];
    const missing = required.filter((k) => validatedMetrics[k] === undefined);
    if (missing.length > 0) {
      return recordAndReturn({
        question,
        answer: `Cannot compute verified Customer Acquisition Cost (CAC) or LTV:CAC yet because the following confirmed inputs are missing: ${missing.join(', ')}.`,
        selectedEngineId: 'tool-03',
        calculationExecution: null,
        availableMetricsUsed: availableKeys,
        missingInputs: missing,
        limitationsAndAssumptions: ['ProfitMachines never fabricates missing S&M spend, customer count, or churn values.'],
        recommendedNextSteps: [`Provide ${missing.join(', ')} via Manual Input, Google Sheets, or Document Intelligence.`],
        structuredRecommendations: [],
      });
    }

    const exec = executeCalculation({
      tenantId,
      engineKind: 'tool',
      toolOrModelId: 'tool-03',
      inputData: validatedMetrics,
      inputSource: 'manual',
      inputSourceRefs: ['tenant_validated_metrics'],
    });
    return recordAndReturn({
      question,
      answer: exec.calculationResult?.interpretation || 'Calculation completed.',
      selectedEngineId: 'tool-03',
      calculationExecution: exec,
      availableMetricsUsed: required,
      missingInputs: [],
      limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
      recommendedNextSteps: ['Compare CAC Payback against your 12-month capital efficiency target in Reports.'],
      structuredRecommendations: [
        {
          observation: exec.calculationResult?.interpretation || 'CAC/LTV evaluated.',
          supportingEvidence: `Tool 03 Primary Output: ${exec.calculationResult?.primaryValue}`,
          businessImpact: 'Governs acquisition capital efficiency and payback velocity.',
          recommendedAction: 'Review channel spend allocation and run Model 16 (Shapley Attribution) when multi-touch data is available.',
          priority: (exec.calculationResult?.primaryNumericValue ?? 0) < 3 ? 'HIGH' : 'MEDIUM',
          missingInfoOrAssumptions: 'Assumes constant monthly churn without expansion offset.',
          suggestedKpiToMonitor: 'CAC Payback Period (Months)',
        },
      ],
    });
  }

  // Intent 4: Pipeline / Velocity / Slowed growth / Performance / Priority
  if (
    q.includes('pipeline') ||
    q.includes('velocity') ||
    q.includes('slow') ||
    q.includes('opportunit') ||
    q.includes('perform') ||
    q.includes('priorit')
  ) {
    const required = ['opportunities', 'winRate', 'acv', 'cycleDays'];
    const missing = required.filter((k) => validatedMetrics[k] === undefined);
    if (missing.length > 0) {
      return recordAndReturn({
        question,
        answer: `Cannot compute verified Sales Velocity yet for ${reportingPeriod} because these confirmed inputs are missing: ${missing.join(', ')}.`,
        selectedEngineId: 'tool-02',
        calculationExecution: null,
        availableMetricsUsed: availableKeys,
        missingInputs: missing,
        limitationsAndAssumptions: ['Sales Velocity requires active opportunities, win rate (%), average deal value ($), and cycle length (days).'],
        recommendedNextSteps: [`Enter ${missing.join(', ')} in Manual Input or connect your CRM.`],
        structuredRecommendations: [],
      });
    }

    const exec = executeCalculation({
      tenantId,
      engineKind: 'tool',
      toolOrModelId: 'tool-02',
      inputData: validatedMetrics,
      inputSource: 'manual',
      inputSourceRefs: ['tenant_validated_metrics'],
    });
    return recordAndReturn({
      question,
      answer: exec.calculationResult?.interpretation || 'Sales Velocity computed.',
      selectedEngineId: 'tool-02',
      calculationExecution: exec,
      availableMetricsUsed: required,
      missingInputs: [],
      limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
      recommendedNextSteps: ['Run Model 05 (Pipeline Leakage) and Model 06 (Stage Conversion Elasticity) in Analytics & Models.'],
      structuredRecommendations: [
        {
          observation: exec.calculationResult?.interpretation || 'Sales Velocity evaluated.',
          supportingEvidence: `Daily Velocity: ${exec.calculationResult?.primaryValue} (${reportingPeriod})`,
          businessImpact: 'Directly determines quarterly revenue run-rate and pipeline coverage.',
          recommendedAction: 'Audit stage conversion bottlenecks and sales cycle length.',
          priority: validatedMetrics.cycleDays > 60 ? 'HIGH' : 'MEDIUM',
          missingInfoOrAssumptions: 'Assumes uniform velocity across active opportunities.',
          suggestedKpiToMonitor: 'Daily Sales Velocity ($/day)',
        },
      ],
    });
  }

  // Default: Revenue projection check
  const revRequired = ['opportunities', 'winRate', 'acv'];
  const missingRev = revRequired.filter((k) => validatedMetrics[k] === undefined);
  if (missingRev.length > 0) {
    return recordAndReturn({
      question,
      answer:
        availableKeys.length === 0
          ? 'No validated business metrics are currently available. Please add Manual Inputs, confirm an uploaded document, or connect Google Sheets / CRM first.'
          : `Validated metrics present (${availableKeys.join(', ')}), but Revenue Projection requires: ${missingRev.join(', ')}.`,
      selectedEngineId: 'tool-01',
      calculationExecution: null,
      availableMetricsUsed: availableKeys,
      missingInputs: missingRev,
      limitationsAndAssumptions: ['ProfitMachines Advisor never invents unconfirmed numbers.'],
      recommendedNextSteps: ['Complete missing funnel metrics in Settings or upload a spreadsheet in Documents.'],
      structuredRecommendations: [],
    });
  }

  const exec = executeCalculation({
    tenantId,
    engineKind: 'tool',
    toolOrModelId: 'tool-01',
    inputData: validatedMetrics,
    inputSource: 'manual',
    inputSourceRefs: ['tenant_validated_metrics'],
  });
  return recordAndReturn({
    question,
    answer: exec.calculationResult?.interpretation || 'Projected revenue calculated.',
    selectedEngineId: 'tool-01',
    calculationExecution: exec,
    availableMetricsUsed: revRequired,
    missingInputs: [],
    limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
    recommendedNextSteps: ['Save this analysis in Reports & Insights or explore scenario gaps in Revenue Intelligence.'],
    structuredRecommendations: [
      {
        observation: exec.calculationResult?.interpretation || 'Revenue projection computed.',
        supportingEvidence: `Tool 01 Output: ${exec.calculationResult?.primaryValue} (${reportingPeriod})`,
        businessImpact: 'Quantifies expected annualized new revenue from current pipeline.',
        recommendedAction: 'Validate win-rate stability and track actual vs. projected attainment.',
        priority: 'MEDIUM',
        missingInfoOrAssumptions: 'Excludes customer churn and expansion revenue.',
        suggestedKpiToMonitor: 'Projected Annualized Revenue',
      },
    ],
  });
}
