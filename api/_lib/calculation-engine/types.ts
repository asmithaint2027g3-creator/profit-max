export type EngineKind = 'tool' | 'model' | 'revenue_intelligence';

export type DataClassification =
  | 'ACTUAL_DATA'
  | 'USER_ASSUMPTIONS'
  | 'ILLUSTRATIVE_SCENARIO'
  | 'MODEL_ESTIMATE';

export type InputSourceType =
  | 'manual'
  | 'document_confirmed'
  | 'integration_zoho'
  | 'integration_pipedrive'
  | 'integration_salesforce'
  | 'integration_google_sheets'
  | 'scenario_assumption';

export interface CalculationOutputKpi {
  key: string;
  label: string;
  value: string;
  numericValue?: number;
  unit?: string;
}

export interface CalculationChartSeries {
  title: string;
  subtitle?: string;
  chartType: 'bar' | 'line' | 'area' | 'pie';
  xKey: string;
  yKeys: Array<{ key: string; label: string; color: string }>;
  data: Array<Record<string, string | number>>;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface CalculationExecutionContract {
  executionId: string;
  tenantId: string;
  engineKind: EngineKind;
  toolOrModelId: string;
  name: string;
  modelVersion: string;
  inputData: Record<string, unknown>;
  inputSource: InputSourceType;
  inputSourceRefs: string[];
  dataClassification: DataClassification;
  validationResult: {
    valid: boolean;
    issues: ValidationIssue[];
  };
  calculationResult: {
    primaryLabel: string;
    primaryValue: string;
    primaryNumericValue?: number;
    supportingKpis: CalculationOutputKpi[];
    charts: CalculationChartSeries[];
    methodology: string;
    interpretation: string;
    assumptionsAndLimitations: string[];
    extra?: Record<string, unknown>;
  } | null;
  executionStatus: 'COMPLETED' | 'VALIDATION_ERROR' | 'DISABLED_SPEC_REVIEW' | 'ERROR';
  errorMessage?: string;
  timestamp: string;
}
