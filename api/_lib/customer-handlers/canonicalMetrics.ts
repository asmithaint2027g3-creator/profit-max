export interface CanonicalMetricDefinition {
  canonicalKey: string;
  snakeAlias: string;
  label: string;
  unit: 'USD' | '%' | 'count' | 'days';
  min?: number;
  max?: number;
  coreExecutive?: boolean;
  aliases: string[];
}

export const CANONICAL_METRIC_DEFINITIONS: CanonicalMetricDefinition[] = [
  {
    canonicalKey: 'totalRevenue',
    snakeAlias: 'total_revenue',
    label: 'Total Revenue',
    unit: 'USD',
    min: 0,
    coreExecutive: true,
    aliases: ['totalrevenue', 'total_revenue', 'revenue', 'annual_revenue', 'recognized_revenue'],
  },
  {
    canonicalKey: 'grossMargin',
    snakeAlias: 'gross_margin_pct',
    label: 'Contribution / Gross Margin',
    unit: '%',
    min: 0,
    max: 100,
    coreExecutive: true,
    aliases: ['grossmargin', 'gross_margin', 'gross_margin_pct', 'contribution_margin', 'margin_pct'],
  },
  {
    canonicalKey: 'marketingSpend',
    snakeAlias: 'marketing_spend',
    label: 'Marketing Spend',
    unit: 'USD',
    min: 0,
    coreExecutive: true,
    aliases: ['marketingspend', 'marketing_spend', 'marketing_expenditure', 'ad_spend'],
  },
  {
    canonicalKey: 'salesSpend',
    snakeAlias: 'sales_spend',
    label: 'Sales Spend',
    unit: 'USD',
    min: 0,
    coreExecutive: true,
    aliases: ['salesspend', 'sales_spend', 'sales_expenditure'],
  },
  {
    canonicalKey: 'salesMarketingSpend',
    snakeAlias: 'sales_marketing_spend',
    label: 'Combined S&M Spend',
    unit: 'USD',
    min: 0,
    aliases: ['salesmarketingspend', 'sales_marketing_spend', 'sm_spend'],
  },
  {
    canonicalKey: 'opportunities',
    snakeAlias: 'qualified_opportunities',
    label: 'Qualified Opportunities',
    unit: 'count',
    min: 0,
    coreExecutive: true,
    aliases: ['opportunities', 'qualified_opportunities', 'open_opps', 'qualified_opps'],
  },
  {
    canonicalKey: 'winRate',
    snakeAlias: 'win_rate_pct',
    label: 'Win Rate',
    unit: '%',
    min: 0,
    max: 100,
    coreExecutive: true,
    aliases: ['winrate', 'win_rate', 'win_rate_pct', 'close_rate'],
  },
  {
    canonicalKey: 'acv',
    snakeAlias: 'average_deal_value',
    label: 'Average Deal Value (ACV)',
    unit: 'USD',
    min: 0,
    coreExecutive: true,
    aliases: ['acv', 'average_deal_value', 'avg_deal_value', 'average_contract_value', 'average_selling_price'],
  },
  {
    canonicalKey: 'cycleDays',
    snakeAlias: 'sales_cycle_days',
    label: 'Sales Cycle Length',
    unit: 'days',
    min: 1,
    coreExecutive: true,
    aliases: ['cycledays', 'sales_cycle_days', 'avg_sales_cycle_days', 'sales_cycle_length'],
  },
  {
    canonicalKey: 'newCustomers',
    snakeAlias: 'new_customers',
    label: 'New Customers Acquired',
    unit: 'count',
    min: 0,
    coreExecutive: true,
    aliases: ['newcustomers', 'new_customers', 'won_deals', 'customers_acquired'],
  },
  {
    canonicalKey: 'arpaMonthly',
    snakeAlias: 'arpa_monthly',
    label: 'Monthly ARPA',
    unit: 'USD',
    min: 0,
    aliases: ['arpamonthly', 'arpa_monthly', 'monthly_arpa', 'arpa'],
  },
  {
    canonicalKey: 'monthlyChurn',
    snakeAlias: 'monthly_churn_pct',
    label: 'Monthly Churn',
    unit: '%',
    min: 0,
    max: 100,
    coreExecutive: true,
    aliases: ['monthlychurn', 'monthly_churn', 'monthly_churn_pct', 'churn_rate'],
  },
  {
    canonicalKey: 'pipelineValue',
    snakeAlias: 'pipeline_value',
    label: 'Pipeline Value',
    unit: 'USD',
    min: 0,
    aliases: ['pipelinevalue', 'pipeline_value', 'open_pipeline'],
  },
  {
    canonicalKey: 'newLeads',
    snakeAlias: 'new_leads',
    label: 'New Leads',
    unit: 'count',
    min: 0,
    aliases: ['newleads', 'new_leads', 'leads'],
  },
  {
    canonicalKey: 'mqls',
    snakeAlias: 'mqls',
    label: 'Marketing Qualified Leads (MQLs)',
    unit: 'count',
    min: 0,
    aliases: ['mqls', 'mql', 'marketing_qualified_leads'],
  },
  {
    canonicalKey: 'sqls',
    snakeAlias: 'sqls',
    label: 'Sales Qualified Leads (SQLs)',
    unit: 'count',
    min: 0,
    aliases: ['sqls', 'sql', 'sales_qualified_leads'],
  },
  {
    canonicalKey: 'visitors',
    snakeAlias: 'visitors',
    label: 'Website Visitors',
    unit: 'count',
    min: 0,
    aliases: ['visitors', 'traffic', 'website_visitors'],
  },
  {
    canonicalKey: 'cac',
    snakeAlias: 'cac',
    label: 'Customer Acquisition Cost (CAC)',
    unit: 'USD',
    min: 0,
    aliases: ['cac', 'customer_acquisition_cost'],
  },
  {
    canonicalKey: 'clv',
    snakeAlias: 'clv',
    label: 'Customer Lifetime Value (CLV)',
    unit: 'USD',
    min: 0,
    aliases: ['clv', 'ltv', 'customer_lifetime_value'],
  },
];

const ALIAS_TO_DEF = new Map<string, CanonicalMetricDefinition>();
for (const def of CANONICAL_METRIC_DEFINITIONS) {
  ALIAS_TO_DEF.set(def.canonicalKey.toLowerCase(), def);
  ALIAS_TO_DEF.set(def.snakeAlias.toLowerCase(), def);
  for (const a of def.aliases) {
    ALIAS_TO_DEF.set(a.toLowerCase(), def);
  }
}

export function resolveCanonicalMetricDefinition(rawKey: string): CanonicalMetricDefinition | null {
  const cleaned = String(rawKey || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return null;
  return ALIAS_TO_DEF.get(cleaned) || ALIAS_TO_DEF.get(cleaned.replace(/_/g, '')) || null;
}

export function resolveCanonicalMetricKey(rawKey: string): string {
  const def = resolveCanonicalMetricDefinition(rawKey);
  return def ? def.canonicalKey : String(rawKey || '').trim();
}

export interface NormalizationResult {
  metrics: Record<string, number>;
  invalidFields: Array<{ key: string; reason: string }>;
  missingCoreMetrics: string[];
}

/**
 * Normalizes camelCase and snake_case business metric keys into the canonical schema.
 * Never coerces null, undefined, or empty strings to 0.
 */
export function normalizeMetricRecord(raw: Record<string, unknown>): NormalizationResult {
  const metrics: Record<string, number> = {};
  const invalidFields: Array<{ key: string; reason: string }> = [];

  for (const [rawKey, rawVal] of Object.entries(raw || {})) {
    if (rawVal === null || rawVal === undefined || rawVal === '') continue;
    const def = resolveCanonicalMetricDefinition(rawKey);
    const canonicalKey = def ? def.canonicalKey : rawKey;

    const numVal =
      typeof rawVal === 'number' ? rawVal : Number(String(rawVal).replace(/[$,%\s,]/g, ''));

    if (!Number.isFinite(numVal)) {
      invalidFields.push({ key: canonicalKey, reason: `Value for "${rawKey}" is not a finite number.` });
      continue;
    }

    if (def?.min !== undefined && numVal < def.min) {
      invalidFields.push({ key: canonicalKey, reason: `${def.label} must be >= ${def.min}.` });
      continue;
    }
    if (def?.max !== undefined && numVal > def.max) {
      invalidFields.push({ key: canonicalKey, reason: `${def.label} must be <= ${def.max}.` });
      continue;
    }

    metrics[canonicalKey] = numVal;
  }

  const missingCoreMetrics = CANONICAL_METRIC_DEFINITIONS.filter(
    (d) => d.coreExecutive && metrics[d.canonicalKey] === undefined
  ).map((d) => d.canonicalKey);

  return { metrics, invalidFields, missingCoreMetrics };
}

export function mergeCanonicalMetrics(
  existingRaw: Record<string, unknown> | undefined | null,
  incomingRaw: Record<string, unknown>
): NormalizationResult {
  const base = normalizeMetricRecord(existingRaw || {});
  const next = normalizeMetricRecord(incomingRaw);
  const merged = { ...base.metrics, ...next.metrics };

  // Derive combined S&M spend automatically only when both components exist and combined wasn't explicitly supplied
  if (
    merged.salesMarketingSpend === undefined &&
    merged.marketingSpend !== undefined &&
    merged.salesSpend !== undefined
  ) {
    merged.salesMarketingSpend = Number((merged.marketingSpend + merged.salesSpend).toFixed(2));
  }

  const missingCoreMetrics = CANONICAL_METRIC_DEFINITIONS.filter(
    (d) => d.coreExecutive && merged[d.canonicalKey] === undefined
  ).map((d) => d.canonicalKey);

  return {
    metrics: merged,
    invalidFields: [...base.invalidFields, ...next.invalidFields],
    missingCoreMetrics,
  };
}

export interface DataQualitySummary {
  presentCount: number;
  coreCount: number;
  corePresentCount: number;
  completenessPct: number;
  missingCoreMetrics: string[];
  freshnessStatus: 'NO_DATA' | 'FRESH' | 'STALE';
  lastUpdatedAt: string | null;
  ageHours: number | null;
  connectedSources: string[];
}

export function buildDataQualitySummary(params: {
  metrics: Record<string, number>;
  updatedAt: string | null;
  connectedSources?: string[];
  staleThresholdHours?: number;
}): DataQualitySummary {
  const threshold = params.staleThresholdHours ?? 168; // 7 days default
  const coreDefs = CANONICAL_METRIC_DEFINITIONS.filter((d) => d.coreExecutive);
  const presentKeys = Object.keys(params.metrics || {}).filter(
    (k) => typeof params.metrics[k] === 'number' && Number.isFinite(params.metrics[k])
  );
  const missingCoreMetrics = coreDefs
    .filter((d) => params.metrics[d.canonicalKey] === undefined)
    .map((d) => d.canonicalKey);
  const corePresentCount = coreDefs.length - missingCoreMetrics.length;
  const completenessPct = coreDefs.length > 0 ? Math.round((corePresentCount / coreDefs.length) * 100) : 0;

  let freshnessStatus: DataQualitySummary['freshnessStatus'] = 'NO_DATA';
  let ageHours: number | null = null;
  if (presentKeys.length > 0 && params.updatedAt) {
    const ms = Date.now() - new Date(params.updatedAt).getTime();
    if (Number.isFinite(ms) && ms >= 0) {
      ageHours = Number((ms / 3_600_000).toFixed(1));
      freshnessStatus = ageHours > threshold ? 'STALE' : 'FRESH';
    } else {
      freshnessStatus = 'FRESH';
    }
  } else if (presentKeys.length > 0) {
    freshnessStatus = 'FRESH';
  }

  return {
    presentCount: presentKeys.length,
    coreCount: coreDefs.length,
    corePresentCount,
    completenessPct,
    missingCoreMetrics,
    freshnessStatus,
    lastUpdatedAt: params.updatedAt,
    ageHours,
    connectedSources: params.connectedSources || [],
  };
}
