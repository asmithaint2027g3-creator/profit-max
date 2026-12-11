export interface ToolInputSchema {
  key: string;
  label: string;
  unit: string;
  min: number;
  max?: number;
  step?: number;
  placeholder: string;
}

export interface ToolUiSchema {
  id: string;
  code: string;
  name: string;
  category: 'Business Calculators' | 'AI Sales & GTM Diagnostics' | 'Growth & Revenue Intelligence';
  purpose: string;
  inputs: ToolInputSchema[];
}

export const CUSTOMER_TOOLS_SCHEMA: ToolUiSchema[] = [
  {
    id: 'tool-01',
    code: 'TOOL 01',
    name: 'Revenue Calculator',
    category: 'Business Calculators',
    purpose: 'Projects monthly and annualized closed-won revenue from active pipeline volume, win rate, and ACV.',
    inputs: [
      { key: 'opportunities', label: 'Monthly Qualified Opportunities', unit: 'count', min: 0, placeholder: 'e.g. 40' },
      { key: 'winRate', label: 'Win Rate', unit: '%', min: 0, max: 100, step: 0.5, placeholder: 'e.g. 25' },
      { key: 'acv', label: 'Average Contract Value (ACV)', unit: 'USD', min: 0, step: 500, placeholder: 'e.g. 25000' },
    ],
  },
  {
    id: 'tool-02',
    code: 'TOOL 02',
    name: 'Sales Velocity Calculator',
    category: 'Business Calculators',
    purpose: 'Measures daily, monthly, and quarterly revenue velocity across opportunities, win rate, ACV, and cycle length.',
    inputs: [
      { key: 'opportunities', label: 'Active Qualified Opportunities', unit: 'count', min: 0, placeholder: 'e.g. 60' },
      { key: 'winRate', label: 'Win Rate', unit: '%', min: 0, max: 100, step: 0.5, placeholder: 'e.g. 25' },
      { key: 'acv', label: 'Average Selling Price', unit: 'USD', min: 0, step: 500, placeholder: 'e.g. 30000' },
      { key: 'cycleDays', label: 'Sales Cycle Length', unit: 'days', min: 1, placeholder: 'e.g. 75' },
    ],
  },
  {
    id: 'tool-03',
    code: 'TOOL 03',
    name: 'CAC / LTV Calculator',
    category: 'Business Calculators',
    purpose: 'Evaluates Customer Acquisition Cost, Lifetime Value, LTV:CAC ratio, and CAC payback period.',
    inputs: [
      { key: 'salesMarketingSpend', label: 'Quarterly S&M Spend', unit: 'USD', min: 0, step: 1000, placeholder: 'e.g. 180000' },
      { key: 'newCustomers', label: 'New Customers Acquired', unit: 'count', min: 1, placeholder: 'e.g. 20' },
      { key: 'arpaMonthly', label: 'Monthly ARPA', unit: 'USD/mo', min: 1, step: 100, placeholder: 'e.g. 2000' },
      { key: 'grossMargin', label: 'Gross Margin', unit: '%', min: 1, max: 100, placeholder: 'e.g. 80' },
      { key: 'monthlyChurn', label: 'Monthly Logo Churn', unit: '%', min: 0.01, max: 100, step: 0.1, placeholder: 'e.g. 2.5' },
    ],
  },
  {
    id: 'tool-04',
    code: 'TOOL 04',
    name: 'ROI Calculator',
    category: 'Business Calculators',
    purpose: 'Calculates net return on investment, ROI percentage, and payback period for commercial initiatives.',
    inputs: [
      { key: 'investment', label: 'Total Program Investment', unit: 'USD', min: 1, step: 1000, placeholder: 'e.g. 60000' },
      { key: 'annualGain', label: 'Expected Annual Gain', unit: 'USD', min: 0, step: 1000, placeholder: 'e.g. 240000' },
    ],
  },
  {
    id: 'tool-05',
    code: 'TOOL 05',
    name: 'AI Readiness Assessment',
    category: 'AI Sales & GTM Diagnostics',
    purpose: 'Scores commercial AI readiness across 6 operational pillars (1–10 scale).',
    inputs: [
      { key: 'dataHygiene', label: 'CRM Data Hygiene', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'workflowDocs', label: 'Workflow Documentation', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'telemetry', label: 'Pipeline Telemetry', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'governance', label: 'AI Governance & Compliance', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'enablement', label: 'Team Enablement', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'execSponsorship', label: 'Executive Sponsorship', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
    ],
  },
  {
    id: 'tool-06',
    code: 'TOOL 06',
    name: 'Automation Readiness Assessment',
    category: 'AI Sales & GTM Diagnostics',
    purpose: 'Audits lead routing, CRM sync, and GTM automation readiness across 7 dimensions (1–10).',
    inputs: [
      { key: 'leadCapture', label: 'Lead Capture Automation', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'routing', label: 'Territory & Lead Routing', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'enrichment', label: 'Account Enrichment', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'handoff', label: 'Marketing-to-Sales Handoff', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'crmSync', label: 'CRM Bi-Directional Sync', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'alerts', label: 'Deal Risk Alerts', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'reporting', label: 'Automated Reporting', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
    ],
  },
  {
    id: 'tool-07',
    code: 'TOOL 07',
    name: 'Lean Waste Assessment',
    category: 'AI Sales & GTM Diagnostics',
    purpose: 'Quantifies weekly non-selling administrative drag and recoverable rep selling capacity.',
    inputs: [
      { key: 'reps', label: 'Active Sales Reps', unit: 'count', min: 1, placeholder: 'e.g. 12' },
      { key: 'adminHoursPerWeek', label: 'Weekly Non-Selling Admin Hours / Rep', unit: 'hrs/wk', min: 0, max: 60, placeholder: 'e.g. 10' },
      { key: 'hourlyLoadedCost', label: 'Loaded Hourly Cost', unit: 'USD/hr', min: 1, placeholder: 'e.g. 75' },
    ],
  },
  {
    id: 'tool-08',
    code: 'TOOL 08',
    name: 'Sales Process Automation Assessment',
    category: 'AI Sales & GTM Diagnostics',
    purpose: 'Evaluates end-to-end pipeline automation coverage across 8 commercial workflow stages.',
    inputs: [
      { key: 'prospecting', label: 'Prospecting', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'qualification', label: 'Qualification', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'discovery', label: 'Discovery Notes & Sync', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'proposals', label: 'Proposal / CPQ', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'approvals', label: 'Deal Desk Approvals', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'forecasting', label: 'Forecast Rollup', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'onboarding', label: 'Customer Handoff', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'renewals', label: 'Renewal Tracking', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
    ],
  },
  {
    id: 'tool-09',
    code: 'TOOL 09',
    name: 'GTM Maturity Assessment',
    category: 'AI Sales & GTM Diagnostics',
    purpose: 'Benchmarks Go-To-Market maturity across 10 strategic revenue dimensions (1–10 scale).',
    inputs: [
      { key: 'icp', label: 'ICP Definition', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'positioning', label: 'Market Positioning', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'demandGen', label: 'Demand Generation', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'pipelineMgmt', label: 'Pipeline Governance', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'salesPlaybooks', label: 'Sales Playbooks', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'pricing', label: 'Pricing & Packaging', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'revops', label: 'RevOps & Telemetry', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'enablement', label: 'Enablement', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'retention', label: 'NRR & Expansion', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
      { key: 'leadership', label: 'GTM Alignment', unit: '1–10', min: 1, max: 10, placeholder: '1–10' },
    ],
  },
  {
    id: 'aaarrr-growth-funnel',
    code: 'TOOL 10',
    name: 'AAARRR Growth Funnel',
    category: 'Growth & Revenue Intelligence',
    purpose: 'Interactive six-stage lifecycle diagnostic (Awareness, Acquisition, Activation, Retention, Referral, Revenue) driven by canonical business data.',
    inputs: [],
  },
];
