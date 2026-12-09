import { v4 as uuidv4 } from 'uuid';
import { evaluateAnalyticalModel } from '../model-engine/evaluators.js';
import { DISABLED_SPEC_REVIEW_MODELS } from '../model-engine/types.js';
import { evaluateFiveVelocity } from './fiveVelocityEvaluator.js';
import { evaluateMarketingDebt } from './marketingDebtEvaluator.js';
import { validateAndEvaluateTool } from './toolsEvaluators.js';
import type {
  CalculationExecutionContract,
  DataClassification,
  EngineKind,
  InputSourceType,
} from './types.js';

export interface ExecuteCalculationRequest {
  tenantId: string;
  engineKind: EngineKind;
  toolOrModelId: string;
  inputData: Record<string, unknown>;
  inputSource?: InputSourceType;
  inputSourceRefs?: string[];
  dataClassification?: DataClassification;
}

export function executeCalculation(req: ExecuteCalculationRequest): CalculationExecutionContract {
  const executionId = uuidv4();
  const timestamp = new Date().toISOString();
  const inputSource: InputSourceType = req.inputSource || 'manual';
  const inputSourceRefs = req.inputSourceRefs || [];
  const defaultClassification: DataClassification =
    inputSource === 'scenario_assumption'
      ? 'USER_ASSUMPTIONS'
      : req.engineKind === 'model'
        ? 'MODEL_ESTIMATE'
        : 'ACTUAL_DATA';
  const dataClassification = req.dataClassification || defaultClassification;

  if (req.engineKind === 'tool') {
    const { issues, output } = validateAndEvaluateTool(req.toolOrModelId, req.inputData || {});
    if (issues.length || !output) {
      return {
        executionId,
        tenantId: req.tenantId,
        engineKind: 'tool',
        toolOrModelId: req.toolOrModelId,
        name: req.toolOrModelId,
        modelVersion: '1.0.0',
        inputData: req.inputData || {},
        inputSource,
        inputSourceRefs,
        dataClassification,
        validationResult: { valid: false, issues },
        calculationResult: null,
        executionStatus: 'VALIDATION_ERROR',
        errorMessage: issues.map((i) => i.message).join(' '),
        timestamp,
      };
    }

    return {
      executionId,
      tenantId: req.tenantId,
      engineKind: 'tool',
      toolOrModelId: output.toolId,
      name: output.toolName,
      modelVersion: output.version,
      inputData: output.normalizedInputs,
      inputSource,
      inputSourceRefs,
      dataClassification,
      validationResult: { valid: true, issues: [] },
      calculationResult: {
        primaryLabel: output.primaryLabel,
        primaryValue: output.primaryValue,
        primaryNumericValue: output.primaryNumericValue,
        supportingKpis: output.supportingKpis,
        charts: [],
        methodology: output.methodology,
        interpretation: output.interpretation,
        assumptionsAndLimitations: output.assumptionsAndLimitations,
        extra: { toolCode: output.toolCode },
      },
      executionStatus: 'COMPLETED',
      timestamp,
    };
  }

  if (req.engineKind === 'revenue_intelligence') {
    if (req.toolOrModelId === 'rev-velocity-05') {
      const { issues, output } = evaluateFiveVelocity(req.inputData || {});
      if (issues.length || !output) {
        return {
          executionId,
          tenantId: req.tenantId,
          engineKind: 'revenue_intelligence',
          toolOrModelId: 'rev-velocity-05',
          name: 'Five Velocity Metrics Engine',
          modelVersion: '1.0.0',
          inputData: req.inputData || {},
          inputSource,
          inputSourceRefs,
          dataClassification,
          validationResult: { valid: false, issues },
          calculationResult: null,
          executionStatus: 'VALIDATION_ERROR',
          errorMessage: issues.map((i) => i.message).join(' '),
          timestamp,
        };
      }
      return {
        executionId,
        tenantId: req.tenantId,
        engineKind: 'revenue_intelligence',
        toolOrModelId: 'rev-velocity-05',
        name: 'Five Velocity Metrics Engine',
        modelVersion: '1.0.0',
        inputData: output.normalizedInputs,
        inputSource,
        inputSourceRefs,
        dataClassification,
        validationResult: { valid: true, issues: [] },
        calculationResult: {
          primaryLabel: 'Sales Velocity (Daily)',
          primaryValue: output.cards[4].formattedCurrent,
          primaryNumericValue: output.cards[4].currentValue ?? undefined,
          supportingKpis: output.supportingKpis,
          charts: output.charts,
          methodology: output.methodology,
          interpretation: output.interpretation,
          assumptionsAndLimitations: output.assumptionsAndLimitations,
          extra: {
            reportingPeriod: output.reportingPeriod,
            cards: output.cards,
            conversions: output.conversions,
            pipelinePerformance: output.pipelinePerformance,
            bottleneck: output.bottleneck,
          },
        },
        executionStatus: 'COMPLETED',
        timestamp,
      };
    }

    const { issues, output } = evaluateMarketingDebt(req.inputData || {});
    if (issues.length || !output) {
      return {
        executionId,
        tenantId: req.tenantId,
        engineKind: 'revenue_intelligence',
        toolOrModelId: 'rev-debt-01',
        name: 'Marketing Debt → Revenue Gap Engine',
        modelVersion: '1.0.0',
        inputData: req.inputData || {},
        inputSource,
        inputSourceRefs,
        dataClassification,
        validationResult: { valid: false, issues },
        calculationResult: null,
        executionStatus: 'VALIDATION_ERROR',
        errorMessage: issues.map((i) => i.message).join(' '),
        timestamp,
      };
    }

    return {
      executionId,
      tenantId: req.tenantId,
      engineKind: 'revenue_intelligence',
      toolOrModelId: 'rev-debt-01',
      name: 'Marketing Debt → Revenue Gap Engine',
      modelVersion: '1.0.0',
      inputData: output.normalizedInputs,
      inputSource,
      inputSourceRefs,
      dataClassification,
      validationResult: { valid: true, issues: [] },
      calculationResult: {
        primaryLabel: 'Marketing Debt Index',
        primaryValue: `${output.marketingDebtPct.toFixed(1)}%`,
        primaryNumericValue: output.marketingDebtPct,
        supportingKpis: output.supportingKpis,
        charts: output.charts,
        methodology: output.methodology,
        interpretation: output.interpretation,
        assumptionsAndLimitations: output.assumptionsAndLimitations,
        extra: {
          marketingDebtIndex: output.marketingDebtIndex,
          realizedRevenue: output.realizedRevenue,
          revenueGap: output.revenueGap,
          realizedProfit: output.realizedProfit,
          recoverableProfit: output.recoverableProfit,
          actualRevenuePct: output.actualRevenuePct,
        },
      },
      executionStatus: 'COMPLETED',
      timestamp,
    };
  }

  // Analytical Model (01-25)
  const code = String(req.toolOrModelId || '').replace(/^model-/, '').padStart(2, '0');
  if (DISABLED_SPEC_REVIEW_MODELS.has(code)) {
    return {
      executionId,
      tenantId: req.tenantId,
      engineKind: 'model',
      toolOrModelId: `model-${code}`,
      name: `Model ${code}`,
      modelVersion: 'pending-calibration',
      inputData: req.inputData || {},
      inputSource,
      inputSourceRefs,
      dataClassification,
      validationResult: {
        valid: false,
        issues: [{ field: 'modelNumber', message: `Model ${code} is disabled pending Specification Review & Calibration.` }],
      },
      calculationResult: null,
      executionStatus: 'DISABLED_SPEC_REVIEW',
      errorMessage: 'Specification Review Required — Calculation Disabled',
      timestamp,
    };
  }

  try {
    const res = evaluateAnalyticalModel(code, req.inputData || {});
    return {
      executionId,
      tenantId: req.tenantId,
      engineKind: 'model',
      toolOrModelId: `model-${res.modelNumber}`,
      name: res.modelName,
      modelVersion: res.calculationVersion,
      inputData: res.normalizedInputs,
      inputSource,
      inputSourceRefs,
      dataClassification,
      validationResult: { valid: true, issues: [] },
      calculationResult: {
        primaryLabel: res.primaryResult.label,
        primaryValue: res.primaryResult.value,
        primaryNumericValue: res.primaryResult.numericValue,
        supportingKpis: res.supportingKpis.map((k, idx) => ({
          key: `kpi_${idx}`,
          label: k.label,
          value: k.value,
          numericValue: k.numericValue,
          unit: k.unit,
        })),
        charts: res.charts,
        methodology: `ProfitMachines Growth Science Model ${res.modelNumber} (${res.category})`,
        interpretation: res.interpretation,
        assumptionsAndLimitations: res.assumptionsAndLimitations,
        extra: {
          improvementOpportunities: res.improvementOpportunities,
        },
      },
      executionStatus: 'COMPLETED',
      timestamp,
    };
  } catch (err: any) {
    return {
      executionId,
      tenantId: req.tenantId,
      engineKind: 'model',
      toolOrModelId: `model-${code}`,
      name: `Model ${code}`,
      modelVersion: '1.0.0',
      inputData: req.inputData || {},
      inputSource,
      inputSourceRefs,
      dataClassification,
      validationResult: {
        valid: false,
        issues: [{ field: 'inputs', message: err?.message || 'Invalid model inputs.' }],
      },
      calculationResult: null,
      executionStatus: 'VALIDATION_ERROR',
      errorMessage: err?.message || 'Invalid model inputs.',
      timestamp,
    };
  }
}
