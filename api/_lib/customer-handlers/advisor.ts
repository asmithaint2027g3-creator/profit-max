import { executeCalculation } from '../calculation-engine/index.js';
import type { CalculationExecutionContract } from '../calculation-engine/types.js';

export interface AdvisorResponse {
  question: string;
  answer: string;
  selectedEngineId: string | null;
  calculationExecution: CalculationExecutionContract | null;
  availableMetricsUsed: string[];
  missingInputs: string[];
  limitationsAndAssumptions: string[];
  recommendedNextSteps: string[];
}

export function runGroundedBusinessAdvisor(params: {
  tenantId: string;
  question: string;
  validatedMetrics: Record<string, number>;
}): AdvisorResponse {
  const { tenantId, question, validatedMetrics } = params;
  const q = question.toLowerCase();
  const availableKeys = Object.keys(validatedMetrics).filter(
    (k) => typeof validatedMetrics[k] === 'number' && Number.isFinite(validatedMetrics[k])
  );

  // Intent 1: Missing metrics check
  if (q.includes('missing') || q.includes('what data') || q.includes('which model')) {
    const coreKeys = ['opportunities', 'winRate', 'acv', 'cycleDays', 'salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin', 'monthlyChurn'];
    const missing = coreKeys.filter((k) => !availableKeys.includes(k));
    return {
      question,
      answer:
        availableKeys.length === 0
          ? 'No validated business metrics are available yet in your workspace. Add manual inputs, confirm an uploaded document, or sync a connected CRM/Google Sheet before running calculations.'
          : `You currently have ${availableKeys.length} validated metric(s) (${availableKeys.join(', ')}). ${missing.length > 0 ? `To unlock full Sales Velocity and CAC/LTV diagnostics, please provide: ${missing.join(', ')}.` : 'All core funnel and unit-economics inputs are available.'}`,
      selectedEngineId: null,
      calculationExecution: null,
      availableMetricsUsed: availableKeys,
      missingInputs: missing,
      limitationsAndAssumptions: ['Advisor only reads confirmed tenant metrics and never invents missing figures.'],
      recommendedNextSteps: missing.length > 0 ? ['Enter missing metrics in Settings -> Manual Input or upload a CSV/XLSX financial sheet.'] : ['Run Sales Velocity (Tool 02) and CAC/LTV (Tool 03).'],
    };
  }

  // Intent 2: CAC / Acquisition Cost / Marketing expenditure
  if (q.includes('cac') || q.includes('acquisition') || q.includes('marketing')) {
    const required = ['salesMarketingSpend', 'newCustomers', 'arpaMonthly', 'grossMargin', 'monthlyChurn'];
    const missing = required.filter((k) => validatedMetrics[k] === undefined);
    if (missing.length > 0) {
      return {
        question,
        answer: `Cannot compute verified Customer Acquisition Cost (CAC) or LTV:CAC yet because the following confirmed inputs are missing: ${missing.join(', ')}.`,
        selectedEngineId: 'tool-03',
        calculationExecution: null,
        availableMetricsUsed: availableKeys,
        missingInputs: missing,
        limitationsAndAssumptions: ['ProfitMachines never fabricates missing S&M spend, customer count, or churn values.'],
        recommendedNextSteps: [`Provide ${missing.join(', ')} via Manual Input or Document Intelligence.`],
      };
    }

    const exec = executeCalculation({
      tenantId,
      engineKind: 'tool',
      toolOrModelId: 'tool-03',
      inputData: validatedMetrics,
      inputSource: 'manual',
      inputSourceRefs: ['tenant_validated_metrics'],
    });
    return {
      question,
      answer: exec.calculationResult?.interpretation || 'Calculation completed.',
      selectedEngineId: 'tool-03',
      calculationExecution: exec,
      availableMetricsUsed: required,
      missingInputs: [],
      limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
      recommendedNextSteps: ['Compare CAC Payback against your 12-month capital efficiency target in Reports.'],
    };
  }

  // Intent 3: Pipeline / Velocity / Slowed growth / Losing opportunities
  if (q.includes('pipeline') || q.includes('velocity') || q.includes('slow') || q.includes('opportunit')) {
    const required = ['opportunities', 'winRate', 'acv', 'cycleDays'];
    const missing = required.filter((k) => validatedMetrics[k] === undefined);
    if (missing.length > 0) {
      return {
        question,
        answer: `Cannot compute verified Sales Velocity yet because these confirmed inputs are missing: ${missing.join(', ')}.`,
        selectedEngineId: 'tool-02',
        calculationExecution: null,
        availableMetricsUsed: availableKeys,
        missingInputs: missing,
        limitationsAndAssumptions: ['Sales Velocity requires active opportunities, win rate (%), average deal value ($), and cycle length (days).'],
        recommendedNextSteps: [`Enter ${missing.join(', ')} in Manual Input or connect your CRM.`],
      };
    }

    const exec = executeCalculation({
      tenantId,
      engineKind: 'tool',
      toolOrModelId: 'tool-02',
      inputData: validatedMetrics,
      inputSource: 'manual',
      inputSourceRefs: ['tenant_validated_metrics'],
    });
    return {
      question,
      answer: exec.calculationResult?.interpretation || 'Sales Velocity computed.',
      selectedEngineId: 'tool-02',
      calculationExecution: exec,
      availableMetricsUsed: required,
      missingInputs: [],
      limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
      recommendedNextSteps: ['Run Model 05 (Pipeline Leakage) and Model 06 (Stage Conversion Elasticity) in Analytics & Models.'],
    };
  }

  // Default: Revenue projection check
  const revRequired = ['opportunities', 'winRate', 'acv'];
  const missingRev = revRequired.filter((k) => validatedMetrics[k] === undefined);
  if (missingRev.length > 0) {
    return {
      question,
      answer: `To analyze your revenue performance with the Common Calculation Engine, please provide confirmed values for: ${missingRev.join(', ')}.`,
      selectedEngineId: 'tool-01',
      calculationExecution: null,
      availableMetricsUsed: availableKeys,
      missingInputs: missingRev,
      limitationsAndAssumptions: ['Grounded advisor only reports validated numbers from the Common Calculation Engine.'],
      recommendedNextSteps: ['Add metrics in Manual Input, upload a financial CSV/XLSX in Document Intelligence, or connect a CRM.'],
    };
  }

  const exec = executeCalculation({
    tenantId,
    engineKind: 'tool',
    toolOrModelId: 'tool-01',
    inputData: validatedMetrics,
    inputSource: 'manual',
    inputSourceRefs: ['tenant_validated_metrics'],
  });
  return {
    question,
    answer: exec.calculationResult?.interpretation || 'Revenue projection computed.',
    selectedEngineId: 'tool-01',
    calculationExecution: exec,
    availableMetricsUsed: revRequired,
    missingInputs: [],
    limitationsAndAssumptions: exec.calculationResult?.assumptionsAndLimitations || [],
    recommendedNextSteps: ['Explore Marketing Debt → Revenue Gap scenarios in Revenue Intelligence.'],
  };
}
