import { formatCurrencyValue } from './currency';
import type { ExecutiveAnalyticsOutput } from './executiveAnalyticsEngine';
import type { MetricNature, ResolvedDateWindow } from './reportingPeriod';

export interface MetricDefinitionSpec {
  metricId: string;
  metricName: string;
  domain: 'Revenue' | 'Sales & CRM' | 'Pipeline' | 'Marketing' | 'Traffic' | 'Customers' | 'Profitability' | 'Funnel';
  metricType: MetricNature;
  unit: 'currency' | '%' | 'count' | 'ratio' | 'days';
  businessDefinition: string;
  formula: string;
  requiredEntities: string[];
  requiredFields: string[];
  knownLimitations: string;
}

export interface MetricCalculationDetail {
  metricId: string;
  metricName: string;
  domain: MetricDefinitionSpec['domain'];
  metricType: MetricNature;
  businessDefinition: string;
  formula: string;
  numerator: string;
  denominator: string;
  selectedPeriod: string;
  comparisonPeriod: string;
  sourceIntegration: string;
  recordsUsed: number;
  dataFreshness: string;
  calculationStatus: 'CALCULATED' | 'ESTIMATED' | 'UNAVAILABLE';
  knownLimitations: string;
}

export const METRIC_DEFINITION_REGISTRY: Record<string, MetricDefinitionSpec> = {
  total_revenue: {
    metricId: 'total_revenue',
    metricName: 'Total Revenue',
    domain: 'Revenue',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Recognized sales revenue inside the selected reporting period.',
    formula: 'SUM(totalRevenue) across Sales Sheets and confirmed period records in [startDate, endDate].',
    requiredEntities: ['revenue', 'manual_input_records'],
    requiredFields: ['totalRevenue'],
    knownLimitations: 'Excludes open CRM pipeline; reflects recognized/reported revenue only.',
  },
  gross_profit: {
    metricId: 'gross_profit',
    metricName: 'Gross Profit',
    domain: 'Profitability',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Total revenue remaining after direct cost of goods/services sold.',
    formula: 'Total Revenue × (Gross Margin % / 100).',
    requiredEntities: ['revenue', 'manual_input_records'],
    requiredFields: ['totalRevenue', 'grossMargin'],
    knownLimitations: 'Requires both Revenue and Gross Margin %; never inferred from revenue alone.',
  },
  gross_margin: {
    metricId: 'gross_margin',
    metricName: 'Gross Margin',
    domain: 'Revenue',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Average gross margin percentage across valid sales records in the period.',
    formula: 'AVG(grossMargin) over records with valid margin % in [startDate, endDate].',
    requiredEntities: ['revenue', 'manual_input_records'],
    requiredFields: ['grossMargin'],
    knownLimitations: 'Simple average when transaction-level COGS is not itemized.',
  },
  pipeline_value: {
    metricId: 'pipeline_value',
    metricName: 'Open Pipeline Value',
    domain: 'Pipeline',
    metricType: 'SNAPSHOT',
    unit: 'currency',
    businessDefinition: 'Total value of open CRM opportunities as of the selected reporting end date.',
    formula: 'SUM(deal_value) for active opportunities <= endDate, or Opportunities × ACV estimate.',
    requiredEntities: ['opportunities', 'leads', 'manual_input_records'],
    requiredFields: ['pipelineValue | deal_value | (opportunities, acv)'],
    knownLimitations: 'Uses latest available snapshot if historical daily CRM snapshots are not stored.',
  },
  pipeline_coverage: {
    metricId: 'pipeline_coverage',
    metricName: 'Pipeline Coverage',
    domain: 'Pipeline',
    metricType: 'SNAPSHOT',
    unit: 'ratio',
    businessDefinition: 'Ratio of open pipeline value to recognized period revenue.',
    formula: 'Open Pipeline Value ÷ Period Total Revenue.',
    requiredEntities: ['opportunities', 'revenue'],
    requiredFields: ['pipelineValue', 'totalRevenue'],
    knownLimitations: 'Unavailable when Period Total Revenue is zero or missing.',
  },
  win_rate: {
    metricId: 'win_rate',
    metricName: 'Opportunity Win Rate',
    domain: 'Sales & CRM',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Percentage of qualified opportunities closed as won.',
    formula: '(Won Deals / Eligible Qualified Opportunities) × 100.',
    requiredEntities: ['opportunities', 'revenue', 'manual_input_records'],
    requiredFields: ['winRate'],
    knownLimitations: 'Requires consistent CRM stage closure dates for cohort accuracy.',
  },
  marketing_spend: {
    metricId: 'marketing_spend',
    metricName: 'Marketing Expenditure',
    domain: 'Marketing',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Total marketing expenditure incurred within the selected reporting window.',
    formula: 'SUM(marketingSpend) across Marketing Sheets and confirmed records in [startDate, endDate].',
    requiredEntities: ['marketing_campaigns', 'manual_input_records'],
    requiredFields: ['marketingSpend'],
    knownLimitations: 'Respects source precedence to avoid double-counting overlapping sheets.',
  },
  ctr: {
    metricId: 'ctr',
    metricName: 'Click-Through Rate (CTR)',
    domain: 'Marketing',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Share of ad impressions that resulted in clicks.',
    formula: '(Total Clicks / Total Impressions) × 100.',
    requiredEntities: ['marketing_campaigns'],
    requiredFields: ['clicks', 'impressions'],
    knownLimitations: 'Unavailable when impressions are zero or not imported.',
  },
  cpc: {
    metricId: 'cpc',
    metricName: 'Cost per Click (CPC)',
    domain: 'Marketing',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Average marketing cost incurred per campaign click.',
    formula: 'Marketing Spend ÷ Total Clicks.',
    requiredEntities: ['marketing_campaigns'],
    requiredFields: ['marketingSpend', 'clicks'],
    knownLimitations: 'Requires both Marketing Spend and Clicks > 0.',
  },
  cpl: {
    metricId: 'cpl',
    metricName: 'Cost per Lead (CPL)',
    domain: 'Marketing',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Average marketing spend required to generate one lead.',
    formula: 'Marketing Spend ÷ New Leads.',
    requiredEntities: ['marketing_campaigns', 'leads'],
    requiredFields: ['marketingSpend', 'newLeads'],
    knownLimitations: 'Requires New Leads > 0 in the active reporting window.',
  },
  roas: {
    metricId: 'roas',
    metricName: 'Return on Ad Spend (ROAS)',
    domain: 'Marketing',
    metricType: 'COHORT',
    unit: 'ratio',
    businessDefinition: 'Attributed campaign revenue generated per unit of marketing expenditure.',
    formula: 'Attributed Revenue ÷ Marketing Spend.',
    requiredEntities: ['marketing_campaigns'],
    requiredFields: ['attributed_revenue', 'marketingSpend'],
    knownLimitations: 'Never calculated without explicit Attributed Revenue; never substitutes total revenue.',
  },
  cac: {
    metricId: 'cac',
    metricName: 'Customer Acquisition Cost (CAC)',
    domain: 'Profitability',
    metricType: 'COHORT',
    unit: 'currency',
    businessDefinition: 'Total Sales & Marketing cost divided by New Customers acquired.',
    formula: '(Marketing Spend + Sales Spend) ÷ New Customers Acquired.',
    requiredEntities: ['marketing_campaigns', 'revenue', 'customers'],
    requiredFields: ['salesMarketingSpend', 'newCustomers'],
    knownLimitations: 'Requires New Customers > 0 and eligible acquisition spend.',
  },
  ltv: {
    metricId: 'ltv',
    metricName: 'Customer Lifetime Value (CLV)',
    domain: 'Customers',
    metricType: 'COHORT',
    unit: 'currency',
    businessDefinition: 'Projected gross-margin lifetime value per customer.',
    formula: '(Monthly ARPA × (Gross Margin % / 100)) ÷ (Monthly Churn % / 100).',
    requiredEntities: ['customers', 'revenue', 'manual_input_records'],
    requiredFields: ['arpaMonthly', 'grossMargin', 'monthlyChurn'],
    knownLimitations: 'Unavailable when Monthly Churn <= 0 or ARPA/Gross Margin is missing.',
  },
  retention_rate: {
    metricId: 'retention_rate',
    metricName: 'Customer Retention Rate',
    domain: 'Customers',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Percentage of active customers retained over the observation window.',
    formula: 'Renewal Rate % (if imported) or (100% − Monthly Churn %).',
    requiredEntities: ['customers', 'retention_renewals'],
    requiredFields: ['renewal_rate | monthlyChurn'],
    knownLimitations: 'Uses implied retention (100% − churn) until cohort renewal matrix is imported.',
  },
  visitors: {
    metricId: 'visitors',
    metricName: 'Website Visitors',
    domain: 'Traffic',
    metricType: 'PERIOD',
    unit: 'count',
    businessDefinition: 'Total website visitors recorded within the selected reporting window.',
    formula: 'SUM(visitors) across WEBSITE_TRAFFIC_DATA and velocity records in [startDate, endDate].',
    requiredEntities: ['website_analytics'],
    requiredFields: ['visitors'],
    knownLimitations: 'CRM sources do not supply website visitors; requires Traffic Sheet or Velocity.',
  },
  visitor_to_lead: {
    metricId: 'visitor_to_lead',
    metricName: 'Visitor-to-Lead Conversion Rate',
    domain: 'Funnel',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Percentage of website visitors that converted into leads.',
    formula: '(Website Leads ÷ Website Visitors) × 100.',
    requiredEntities: ['website_analytics'],
    requiredFields: ['websiteLeads', 'visitors'],
    knownLimitations: 'Requires Website Visitors > 0 and Website Leads in the same window.',
  },
  lead_qualification_rate: {
    metricId: 'lead_qualification_rate',
    metricName: 'Lead Qualification Rate',
    domain: 'Sales & CRM',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Share of evaluated CRM leads meeting SQL/MQL/Qualified criteria.',
    formula: '(Qualified Leads ÷ Total Leads) × 100.',
    requiredEntities: ['leads'],
    requiredFields: ['lead_status'],
    knownLimitations: 'Depends on consistent CRM lead status hygiene.',
  },
  attributed_won_revenue: {
    metricId: 'attributed_won_revenue',
    metricName: 'Attributed Won Revenue',
    domain: 'Revenue',
    metricType: 'PERIOD',
    unit: 'currency',
    businessDefinition: 'Closed-won deal value attributed to originating lead source or campaign.',
    formula: 'SUM(deal_value) across unique Closed Won opportunities grouped by source/campaign.',
    requiredEntities: ['opportunities', 'leads'],
    requiredFields: ['deal_value', 'closed_status', 'lead_source'],
    knownLimitations: 'Uses unique deal attribution without double-counting across multiple touches.',
  },
  revenue_per_lead: {
    metricId: 'revenue_per_lead',
    metricName: 'Revenue per Lead',
    domain: 'Revenue',
    metricType: 'COHORT',
    unit: 'currency',
    businessDefinition: 'Average won revenue generated per unique lead in the cohort.',
    formula: 'Attributed Won Revenue ÷ Total Leads.',
    requiredEntities: ['opportunities', 'leads'],
    requiredFields: ['deal_value', 'closed_status'],
    knownLimitations: 'Unavailable when total leads is 0 or no won revenue is recorded.',
  },
  ux_friction_signals: {
    metricId: 'ux_friction_signals',
    metricName: 'UX Friction Signals (Clarity)',
    domain: 'Traffic',
    metricType: 'COHORT',
    unit: 'count',
    businessDefinition: 'Combined rage clicks and dead clicks detected by Microsoft Clarity.',
    formula: 'SUM(rage_clicks + dead_clicks) across synced Clarity records.',
    requiredEntities: ['website_analytics'],
    requiredFields: ['rage_clicks', 'dead_clicks'],
    knownLimitations: 'Available only when Microsoft Clarity Data Export API is connected (1-3 day window).',
  },
  avg_scroll_depth: {
    metricId: 'avg_scroll_depth',
    metricName: 'Average Scroll Depth (Clarity)',
    domain: 'Traffic',
    metricType: 'COHORT',
    unit: '%',
    businessDefinition: 'Mean vertical page scroll percentage reported by Microsoft Clarity.',
    formula: 'AVG(avg_scroll_depth) across synced Clarity records.',
    requiredEntities: ['website_analytics'],
    requiredFields: ['avg_scroll_depth'],
    knownLimitations: 'Aggregate Clarity metric; not individual session playback.',
  },
};

export function getMetricCalculationDetail(
  metricId: string,
  analytics: ExecutiveAnalyticsOutput,
  window: ResolvedDateWindow,
  currency: string,
  lastUpdated: string | null
): MetricCalculationDetail {
  const spec = METRIC_DEFINITION_REGISTRY[metricId] || {
    metricId,
    metricName: metricId,
    domain: 'Revenue' as const,
    metricType: 'PERIOD' as const,
    unit: 'count' as const,
    businessDefinition: 'Calculated business metric.',
    formula: 'Derived from validated workspace records.',
    requiredEntities: [],
    requiredFields: [],
    knownLimitations: 'None documented.',
  };

  let numerator = 'Unavailable';
  let denominator = 'N/A';
  let status: 'CALCULATED' | 'ESTIMATED' | 'UNAVAILABLE' = 'UNAVAILABLE';

  switch (metricId) {
    case 'total_revenue':
      if (analytics.current.totalRevenue !== null) {
        numerator = formatCurrencyValue(analytics.current.totalRevenue, currency);
        status = 'CALCULATED';
      }
      break;
    case 'gross_profit':
      if (analytics.current.totalRevenue !== null && analytics.current.grossMargin !== null) {
        numerator = `${formatCurrencyValue(analytics.current.totalRevenue, currency)} × ${analytics.current.grossMargin}%`;
        status = 'CALCULATED';
      }
      break;
    case 'pipeline_value':
      if (analytics.snapshot.pipelineValue !== null) {
        numerator = formatCurrencyValue(analytics.snapshot.pipelineValue, currency);
        status = 'ESTIMATED';
      }
      break;
    case 'pipeline_coverage':
      if (analytics.snapshot.pipelineValue !== null && analytics.current.totalRevenue) {
        numerator = formatCurrencyValue(analytics.snapshot.pipelineValue, currency);
        denominator = formatCurrencyValue(analytics.current.totalRevenue, currency);
        status = 'CALCULATED';
      }
      break;
    case 'win_rate':
      if (analytics.cohort.winRate !== null) {
        numerator = `${analytics.cohort.winRate}%`;
        denominator = analytics.snapshot.opportunities !== null ? `${analytics.snapshot.opportunities} opps` : 'Eligible cohort';
        status = 'CALCULATED';
      }
      break;
    case 'marketing_spend':
      if (analytics.current.marketingSpend !== null) {
        numerator = formatCurrencyValue(analytics.current.marketingSpend, currency);
        status = 'CALCULATED';
      }
      break;
    case 'cac':
      if (analytics.cohort.cac !== null && analytics.current.salesMarketingSpend !== null && analytics.current.newCustomers) {
        numerator = formatCurrencyValue(analytics.current.salesMarketingSpend, currency);
        denominator = `${analytics.current.newCustomers} new customers`;
        status = 'CALCULATED';
      }
      break;
    case 'ltv':
      if (analytics.cohort.ltv !== null && analytics.current.arpaMonthly !== null && analytics.current.grossMargin !== null && analytics.current.monthlyChurn) {
        numerator = `${formatCurrencyValue(analytics.current.arpaMonthly, currency)} × ${analytics.current.grossMargin}%`;
        denominator = `${analytics.current.monthlyChurn}% monthly churn`;
        status = 'CALCULATED';
      }
      break;
    case 'retention_rate':
      if (analytics.cohort.retentionPct !== null) {
        numerator = `${analytics.cohort.retentionPct}%`;
        denominator = 'Active cohort';
        status = 'CALCULATED';
      }
      break;
    case 'visitors':
      if (analytics.current.visitors !== null) {
        numerator = analytics.current.visitors.toLocaleString();
        status = 'CALCULATED';
      }
      break;
    case 'visitor_to_lead':
      if (analytics.cohort.visitorToLeadRate !== null && analytics.current.websiteLeads !== null && analytics.current.visitors) {
        numerator = `${analytics.current.websiteLeads.toLocaleString()} leads`;
        denominator = `${analytics.current.visitors.toLocaleString()} visitors`;
        status = 'CALCULATED';
      }
      break;
    default:
      break;
  }

  return {
    metricId: spec.metricId,
    metricName: spec.metricName,
    domain: spec.domain,
    metricType: spec.metricType,
    businessDefinition: spec.businessDefinition,
    formula: spec.formula,
    numerator,
    denominator,
    selectedPeriod: window.startDate ? `${window.label} (${window.startDate} → ${window.endDate})` : window.label,
    comparisonPeriod: window.previousLabel || 'No prior comparison window',
    sourceIntegration: analytics.dataSourcesUsed.length > 0 ? analytics.dataSourcesUsed.join(', ') : 'No active source',
    recordsUsed: analytics.recordsEvaluatedCount ?? 0,
    dataFreshness: lastUpdated ? new Date(lastUpdated).toLocaleString() : 'Unavailable',
    calculationStatus: status,
    knownLimitations: spec.knownLimitations,
  };
}
