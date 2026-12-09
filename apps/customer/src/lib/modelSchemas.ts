export type ModelFieldType = 'number' | 'currency' | 'percent' | 'select' | 'numberList' | 'table';

export interface TableColumnDef {
  key: string;
  label: string;
  type: 'text' | 'number' | 'currency' | 'percent';
  unit?: string;
}

export interface ModelFieldDef {
  key: string;
  label: string;
  unit?: string;
  type: ModelFieldType;
  required: boolean;
  helper: string;
  min?: number;
  max?: number;
  step?: number;
  options?: Array<{ value: string; label: string }>;
  columns?: TableColumnDef[];
}

export interface ModelUiSchema {
  modelNumber: string;
  name: string;
  category: 'Revenue Intelligence' | 'Pipeline Mathematics' | 'Predictive Revenue' | 'Marketing Mathematics' | 'AI Sales Mathematics';
  enabled: boolean;
  disabledReason?: string;
  businessSummary: string;
  fields: ModelFieldDef[];
  defaultInputs: Record<string, any>;
}

export const ANALYTICAL_MODEL_SCHEMAS: ModelUiSchema[] = [
  {
    modelNumber: '01',
    name: 'Revenue Velocity Equation',
    category: 'Revenue Intelligence',
    enabled: true,
    businessSummary: 'Measures how quickly your active sales pipeline converts into closed recurring revenue.',
    fields: [
      { key: 'qualifiedOpportunities', label: 'Qualified Active Opportunities', unit: 'Deals', type: 'number', required: true, helper: 'Number of qualified deals currently in your active pipeline', min: 0, step: 1 },
      { key: 'winRatePct', label: 'Historical Win Rate', unit: '%', type: 'percent', required: true, helper: 'Percentage of qualified opportunities that close-won', min: 0, max: 100, step: 0.5 },
      { key: 'avgContractValue', label: 'Average Contract Value (ACV)', unit: 'USD', type: 'currency', required: true, helper: 'Average annual contract value per closed deal', min: 0, step: 500 },
      { key: 'salesCycleDays', label: 'Average Sales Cycle Length', unit: 'Days', type: 'number', required: true, helper: 'Average calendar days from qualification to closed-won', min: 1, step: 1 },
    ],
    defaultInputs: { qualifiedOpportunities: 120, winRatePct: 24, avgContractValue: 45000, salesCycleDays: 75 },
  },
  {
    modelNumber: '02',
    name: 'Funnel Entropy Model',
    category: 'Revenue Intelligence',
    enabled: true,
    businessSummary: 'Evaluates how evenly or predictably opportunities are distributed across your sales funnel stages.',
    fields: [
      {
        key: 'stages',
        label: 'Pipeline Stage Distribution',
        type: 'table',
        required: true,
        helper: 'Enter each active pipeline stage and current deal count',
        columns: [
          { key: 'name', label: 'Stage Name', type: 'text' },
          { key: 'count', label: 'Deal Count', type: 'number', unit: 'Deals' },
        ],
      },
    ],
    defaultInputs: {
      stages: [
        { name: 'Discovery', count: 140 },
        { name: 'Qualification', count: 85 },
        { name: 'Proposal', count: 42 },
        { name: 'Negotiation', count: 18 },
      ],
    },
  },
  {
    modelNumber: '03',
    name: 'Bayesian Win Probability',
    category: 'Revenue Intelligence',
    enabled: true,
    businessSummary: 'Updates an opportunity win probability based on observed buyer engagement signals.',
    fields: [
      { key: 'priorWinPct', label: 'Baseline Win Rate', unit: '%', type: 'percent', required: true, helper: 'Historical win rate before observing the buyer signal', min: 0.1, max: 100, step: 0.5 },
      { key: 'signalInWonPct', label: 'Signal Frequency in Won Deals', unit: '%', type: 'percent', required: true, helper: 'How often won deals exhibited this buyer signal', min: 0, max: 100, step: 0.5 },
      { key: 'overallSignalPct', label: 'Overall Signal Frequency', unit: '%', type: 'percent', required: true, helper: 'How often all opportunities exhibit this buyer signal', min: 0.1, max: 100, step: 0.5 },
    ],
    defaultInputs: { priorWinPct: 22, signalInWonPct: 75, overallSignalPct: 35 },
  },
  {
    modelNumber: '04',
    name: 'Markov Sales Funnel Model',
    category: 'Pipeline Mathematics',
    enabled: true,
    businessSummary: 'Projects future stage-by-stage pipeline volume across upcoming periods using historical stage transitions.',
    fields: [
      { key: 'steps', label: 'Forecast Horizon', unit: 'Periods', type: 'number', required: true, helper: 'Number of forward periods to project (1–12)', min: 1, max: 12, step: 1 },
      {
        key: 'stages',
        label: 'Stages & Transition Probabilities (%)',
        type: 'table',
        required: true,
        helper: 'Each stage row transitions across stages (comma-separated % per stage)',
        columns: [
          { key: 'name', label: 'Stage Name', type: 'text' },
          { key: 'count', label: 'Current Deals', type: 'number' },
          { key: 'transitionsText', label: 'Transitions (%)', type: 'text' },
        ],
      },
    ],
    defaultInputs: {
      steps: 3,
      stages: [
        { name: 'Lead', count: 200, transitionsText: '30, 50, 0' },
        { name: 'Opportunity', count: 80, transitionsText: '0, 40, 35' },
        { name: 'Closed Won', count: 20, transitionsText: '0, 0, 100' },
      ],
    },
  },
  {
    modelNumber: '05',
    name: 'Pipeline Leakage Function',
    category: 'Pipeline Mathematics',
    enabled: true,
    businessSummary: 'Identifies which pipeline stage is losing the highest proportion of active and incoming opportunities.',
    fields: [
      {
        key: 'stages',
        label: 'Stage-Level Pipeline Attrition',
        type: 'table',
        required: true,
        helper: 'Enter active, newly entered, and lost opportunities per stage',
        columns: [
          { key: 'name', label: 'Stage Name', type: 'text' },
          { key: 'active', label: 'Starting Active', type: 'number' },
          { key: 'entered', label: 'Newly Entered', type: 'number' },
          { key: 'lost', label: 'Lost / Disqualified', type: 'number' },
        ],
      },
    ],
    defaultInputs: {
      stages: [
        { name: 'Discovery', active: 60, entered: 80, lost: 45 },
        { name: 'Technical Validation', active: 40, entered: 55, lost: 18 },
        { name: 'Commercial Proposal', active: 25, entered: 30, lost: 9 },
      ],
    },
  },
  {
    modelNumber: '06',
    name: 'Stage Conversion Elasticity',
    category: 'Pipeline Mathematics',
    enabled: true,
    businessSummary: 'Quantifies how sensitive total closed revenue is to conversion improvements at a specific stage.',
    fields: [
      { key: 'pctDeltaRevenue', label: 'Observed Revenue Change', unit: '%', type: 'percent', required: true, helper: 'Percentage change in closed revenue', min: -100, max: 500, step: 0.5 },
      { key: 'pctDeltaConversion', label: 'Stage Conversion Rate Change', unit: '%', type: 'percent', required: true, helper: 'Percentage change in conversion rate at the target stage', min: -99, max: 500, step: 0.5 },
    ],
    defaultInputs: { pctDeltaRevenue: 18, pctDeltaConversion: 10 },
  },
  {
    modelNumber: '07',
    name: 'Pipeline Coverage Confidence',
    category: 'Pipeline Mathematics',
    enabled: true,
    businessSummary: 'Evaluates whether probability-weighted active pipeline is sufficient to meet your revenue target.',
    fields: [
      { key: 'quotaTarget', label: 'Period Revenue Quota Target', unit: 'USD', type: 'currency', required: true, helper: 'Contractual revenue goal for the period', min: 1, step: 10000 },
      {
        key: 'deals',
        label: 'Active Pipeline Deals',
        type: 'table',
        required: true,
        helper: 'Enter key deals or cohorts with contract value and win probability',
        columns: [
          { key: 'name', label: 'Deal / Segment', type: 'text' },
          { key: 'value', label: 'Contract Value', type: 'currency', unit: 'USD' },
          { key: 'winProbabilityPct', label: 'Win Probability', type: 'percent', unit: '%' },
        ],
      },
    ],
    defaultInputs: {
      quotaTarget: 1500000,
      deals: [
        { name: 'Enterprise Cohort A', value: 1200000, winProbabilityPct: 60 },
        { name: 'Mid-Market Cohort B', value: 1800000, winProbabilityPct: 35 },
        { name: 'Strategic Expansion C', value: 900000, winProbabilityPct: 70 },
      ],
    },
  },
  {
    modelNumber: '08',
    name: 'Sales Cycle Variance',
    category: 'Pipeline Mathematics',
    enabled: true,
    businessSummary: 'Measures predictability and dispersion across historical closed deal cycle lengths.',
    fields: [
      { key: 'cycleDaysText', label: 'Closed Deal Cycle Durations (Comma-Separated Days)', unit: 'Days', type: 'numberList', required: true, helper: 'Enter historical closed-won deal durations in days (e.g. 42, 55, 68, 90, 49)' },
    ],
    defaultInputs: { cycleDaysText: '42, 55, 68, 90, 49, 61, 74, 58' },
  },
  {
    modelNumber: '09',
    name: 'Revenue Forecast Confidence Interval',
    category: 'Predictive Revenue',
    enabled: true,
    businessSummary: 'Computes the upper and lower revenue forecast bounds for a chosen executive confidence level.',
    fields: [
      { key: 'expectedForecast', label: 'Expected Point Forecast', unit: 'USD', type: 'currency', required: true, helper: 'Mean expected revenue for the period', min: 0, step: 10000 },
      {
        key: 'confidenceLevel',
        label: 'Statistical Confidence Level',
        type: 'select',
        required: true,
        helper: 'Select desired confidence interval',
        options: [
          { value: '90', label: '90% Confidence' },
          { value: '95', label: '95% Confidence' },
          { value: '99', label: '99% Confidence' },
        ],
      },
      { key: 'forecastStdError', label: 'Historical Forecast Standard Deviation', unit: 'USD', type: 'currency', required: true, helper: 'Historical forecast dispersion in USD', min: 0, step: 5000 },
      { key: 'sampleSize', label: 'Active Cohort / Deal Count', unit: 'Deals', type: 'number', required: true, helper: 'Number of independent deals in the forecast cohort', min: 1, step: 1 },
    ],
    defaultInputs: { expectedForecast: 2400000, confidenceLevel: '95', forecastStdError: 480000, sampleSize: 36 },
  },
  {
    modelNumber: '10',
    name: 'Monte Carlo Revenue Simulation',
    category: 'Predictive Revenue',
    enabled: true,
    businessSummary: 'Simulates thousands of potential pipeline outcomes to establish conservative (P10), median (P50), and upside (P90) revenue projections.',
    fields: [
      { key: 'iterations', label: 'Simulation Runs', unit: 'Runs', type: 'number', required: true, helper: 'Number of simulated scenarios (100–3,000)', min: 100, max: 3000, step: 100 },
      {
        key: 'deals',
        label: 'Active Opportunity Portfolio',
        type: 'table',
        required: true,
        helper: 'Enter deals with contract value and win probability',
        columns: [
          { key: 'name', label: 'Opportunity', type: 'text' },
          { key: 'value', label: 'Deal Value', type: 'currency', unit: 'USD' },
          { key: 'winProbabilityPct', label: 'Win Prob (%)', type: 'percent', unit: '%' },
        ],
      },
    ],
    defaultInputs: {
      iterations: 1000,
      deals: [
        { name: 'Global Retail Deal', value: 450000, winProbabilityPct: 55 },
        { name: 'FinTech Platform Deal', value: 320000, winProbabilityPct: 70 },
        { name: 'Manufacturing Rollout', value: 600000, winProbabilityPct: 35 },
        { name: 'Healthcare Expansion', value: 280000, winProbabilityPct: 80 },
      ],
    },
  },
  {
    modelNumber: '11',
    name: 'Expected Revenue Value (ERV)',
    category: 'Predictive Revenue',
    enabled: true,
    businessSummary: 'Calculates the risk-adjusted expected revenue contribution of each active opportunity.',
    fields: [
      {
        key: 'deals',
        label: 'Opportunities to Evaluate',
        type: 'table',
        required: true,
        helper: 'Enter each opportunity ACV and estimated win probability',
        columns: [
          { key: 'name', label: 'Opportunity', type: 'text' },
          { key: 'acv', label: 'Annual Contract Value', type: 'currency', unit: 'USD' },
          { key: 'winProbabilityPct', label: 'Win Probability', type: 'percent', unit: '%' },
        ],
      },
    ],
    defaultInputs: {
      deals: [
        { name: 'Acme Corp', acv: 180000, winProbabilityPct: 65 },
        { name: 'Northstar Logistics', acv: 240000, winProbabilityPct: 40 },
        { name: 'Apex BioSystems', acv: 120000, winProbabilityPct: 75 },
      ],
    },
  },
  {
    modelNumber: '12',
    name: 'Revenue at Risk (RaR)',
    category: 'Predictive Revenue',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved account health weighting and risk exposure criteria before enabling automated scoring.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '13',
    name: 'Lead Decay Function',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Models how buyer responsiveness declines as time elapses before first outreach.',
    fields: [
      { key: 'initialValue', label: 'Initial Lead Value / Score', unit: 'Points', type: 'number', required: true, helper: 'Baseline engagement score or value at inbound capture', min: 1, step: 1 },
      { key: 'decayRate', label: 'Decay Rate per Time Unit', unit: 'Rate', type: 'number', required: true, helper: 'Observed decay rate per hour or day (e.g. 0.15)', min: 0, max: 5, step: 0.01 },
      { key: 'elapsedTime', label: 'Elapsed Response Delay', unit: 'Hours / Days', type: 'number', required: true, helper: 'Time elapsed before sales follow-up', min: 0, step: 0.5 },
    ],
    defaultInputs: { initialValue: 100, decayRate: 0.15, elapsedTime: 4 },
  },
  {
    modelNumber: '14',
    name: 'CRM Data Decay Index',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Quantifies the share of your CRM database compromised by invalid, departed, or stale contacts.',
    fields: [
      { key: 'totalRecords', label: 'Total CRM Records', unit: 'Records', type: 'number', required: true, helper: 'Total contact/account records in CRM', min: 1, step: 100 },
      { key: 'invalidRecords', label: 'Invalid / Bounced Records', unit: 'Records', type: 'number', required: true, helper: 'Records with invalid email or phone data', min: 0, step: 10 },
      { key: 'departedContacts', label: 'Departed Contacts', unit: 'Records', type: 'number', required: true, helper: 'Contacts who have changed roles or companies', min: 0, step: 10 },
      { key: 'staleRecords', label: 'Stale / Unverified Records', unit: 'Records', type: 'number', required: true, helper: 'Records untouched beyond hygiene threshold', min: 0, step: 10 },
    ],
    defaultInputs: { totalRecords: 50000, invalidRecords: 3200, departedContacts: 4100, staleRecords: 5500 },
  },
  {
    modelNumber: '15',
    name: 'Customer Lifetime Value (Probabilistic)',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Projects discounted lifetime contribution margin per customer accounting for multi-period survival.',
    fields: [
      { key: 'discountRatePct', label: 'Annual Discount Rate', unit: '%', type: 'percent', required: true, helper: 'Cost of capital / discount rate per period', min: 0, max: 50, step: 0.5 },
      {
        key: 'periods',
        label: 'Customer Period Projections',
        type: 'table',
        required: true,
        helper: 'Enter expected revenue, gross margin %, and retention survival % per period',
        columns: [
          { key: 'revenue', label: 'Revenue ($)', type: 'currency' },
          { key: 'grossMarginPct', label: 'Gross Margin (%)', type: 'percent' },
          { key: 'survivalRatePct', label: 'Survival Rate (%)', type: 'percent' },
        ],
      },
    ],
    defaultInputs: {
      discountRatePct: 10,
      periods: [
        { revenue: 40000, grossMarginPct: 75, survivalRatePct: 100 },
        { revenue: 44000, grossMarginPct: 75, survivalRatePct: 88 },
        { revenue: 48000, grossMarginPct: 76, survivalRatePct: 78 },
        { revenue: 52000, grossMarginPct: 76, survivalRatePct: 70 },
      ],
    },
  },
  {
    modelNumber: '16',
    name: 'Marketing Attribution Model',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Allocates fair revenue credit across marketing channels based on their marginal contribution across channel combinations.',
    fields: [
      { key: 'channelsText', label: 'Marketing Channels (2–4 Comma-Separated)', type: 'text' as any, required: true, helper: 'Enter 2 to 4 channels (e.g. Organic, Paid Search, Outbound)' },
      {
        key: 'coalitionRows',
        label: 'Observed Revenue by Channel Combination',
        type: 'table',
        required: true,
        helper: 'Enter combined revenue for each channel subset (join channel names with +)',
        columns: [
          { key: 'combination', label: 'Channel Combination', type: 'text' },
          { key: 'revenue', label: 'Observed Revenue ($)', type: 'currency' },
        ],
      },
    ],
    defaultInputs: {
      channelsText: 'Organic, Paid Search, Outbound',
      coalitionRows: [
        { combination: 'Organic', revenue: 120000 },
        { combination: 'Paid Search', revenue: 180000 },
        { combination: 'Outbound', revenue: 210000 },
        { combination: 'Organic+Paid Search', revenue: 360000 },
        { combination: 'Organic+Outbound', revenue: 410000 },
        { combination: 'Outbound+Paid Search', revenue: 450000 },
        { combination: 'Organic+Outbound+Paid Search', revenue: 680000 },
      ],
    },
  },
  {
    modelNumber: '17',
    name: 'Customer Acquisition Efficiency',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Compares customer lifetime contribution against total acquisition cost to evaluate go-to-market efficiency.',
    fields: [
      { key: 'clv', label: 'Customer Lifetime Value (Gross Margin)', unit: 'USD', type: 'currency', required: true, helper: 'Expected lifetime gross margin per customer', min: 0, step: 1000 },
      { key: 'cac', label: 'Customer Acquisition Cost (CAC)', unit: 'USD', type: 'currency', required: true, helper: 'Fully loaded sales & marketing cost per new customer', min: 1, step: 500 },
    ],
    defaultInputs: { clv: 96000, cac: 24000 },
  },
  {
    modelNumber: '18',
    name: 'Virality Coefficient',
    category: 'Marketing Mathematics',
    enabled: true,
    businessSummary: 'Projects organic customer compounding based on referral invitations and invite conversion rates.',
    fields: [
      { key: 'invitesPerCustomer', label: 'Invitations Sent per Customer', unit: 'Invites', type: 'number', required: true, helper: 'Average referrals or invitations generated by each customer', min: 0, step: 0.1 },
      { key: 'inviteConversionPct', label: 'Invitation Conversion Rate', unit: '%', type: 'percent', required: true, helper: 'Percentage of invited prospects that convert into customers', min: 0, max: 100, step: 0.5 },
      { key: 'initialCustomers', label: 'Starting Customer Cohort', unit: 'Customers', type: 'number', required: false, helper: 'Baseline cohort size for 5-cycle projection', min: 1, step: 10 },
    ],
    defaultInputs: { invitesPerCustomer: 3.5, inviteConversionPct: 22, initialCustomers: 100 },
  },
  {
    modelNumber: '19',
    name: 'Marketing Mix Optimization',
    category: 'Marketing Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved channel diminishing-return response curves before enabling constrained budget optimization.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '20',
    name: 'AI Opportunity Score',
    category: 'AI Sales Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved scoring normalization scale and risk factor calibration before enabling calculation.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '21',
    name: 'Buying Intent Function',
    category: 'AI Sales Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved signal channel weights and time-decay calibration before enabling calculation.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '22',
    name: 'Customer Churn Probability',
    category: 'AI Sales Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved logistic regression coefficients calibrated on your historical retention dataset.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '23',
    name: 'Next Best Action Score',
    category: 'AI Sales Mathematics',
    enabled: true,
    businessSummary: 'Ranks candidate commercial actions by comparing expected value impact against execution cost.',
    fields: [
      {
        key: 'actions',
        label: 'Candidate Commercial Actions',
        type: 'table',
        required: true,
        helper: 'Compare expected value and cost across candidate next actions',
        columns: [
          { key: 'name', label: 'Action Name', type: 'text' },
          { key: 'successProbabilityPct', label: 'Success Prob (%)', type: 'percent' },
          { key: 'valueImpact', label: 'Value Impact ($)', type: 'currency' },
          { key: 'executionCost', label: 'Execution Cost ($)', type: 'currency' },
        ],
      },
    ],
    defaultInputs: {
      actions: [
        { name: 'Executive Briefing', successProbabilityPct: 45, valueImpact: 120000, executionCost: 4500 },
        { name: 'Custom ROI Pilot', successProbabilityPct: 60, valueImpact: 140000, executionCost: 14000 },
        { name: 'Technical Security Review', successProbabilityPct: 75, valueImpact: 85000, executionCost: 3000 },
      ],
    },
  },
  {
    modelNumber: '24',
    name: 'Graph Relationship Score',
    category: 'AI Sales Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Requires approved stakeholder centrality, sentiment, and graph density specifications before enabling calculation.',
    fields: [],
    defaultInputs: {},
  },
  {
    modelNumber: '25',
    name: 'Revenue Operating System Equation',
    category: 'AI Sales Mathematics',
    enabled: false,
    disabledReason: 'Specification Review Required — Calculation Disabled',
    businessSummary: 'Flagged for executive specification review before enabling end-to-end operating system simulation.',
    fields: [],
    defaultInputs: {},
  },
];
