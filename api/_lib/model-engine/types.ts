export interface ModelKpi {
  label: string;
  value: string;
  numericValue?: number;
  unit?: string;
  tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate';
  helper?: string;
}

export interface ModelChartSeries {
  title: string;
  subtitle?: string;
  chartType: 'bar' | 'line' | 'area' | 'pie';
  xKey: string;
  yKeys: Array<{ key: string; label: string; color: string }>;
  data: Array<Record<string, string | number>>;
}

export interface ModelCalculationResult {
  modelNumber: string;
  modelName: string;
  category: string;
  calculationVersion: string;
  executedAt: string;
  primaryResult: ModelKpi;
  supportingKpis: ModelKpi[];
  charts: ModelChartSeries[];
  interpretation: string;
  improvementOpportunities: string[];
  assumptionsAndLimitations: string[];
  normalizedInputs: Record<string, unknown>;
}

export const DISABLED_SPEC_REVIEW_MODELS = new Set([
  '12',
  '19',
  '20',
  '21',
  '22',
  '24',
  '25',
]);
