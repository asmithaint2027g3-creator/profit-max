export interface ToolInputDef {
  key: string;
  label: string;
  defaultValue: number;
  min: number;
  max?: number;
  step?: number;
  unit?: string;
}

export interface ToolKpiOutput {
  label: string;
  value: string;
  detail?: string;
}

export interface VerifiedToolDef {
  id: string;
  code: string;
  name: string;
  category: 'Business Calculators' | 'AI Sales & GTM Diagnostics';
  summary: string;
  inputs: ToolInputDef[];
  compute: (values: Record<string, number>) => {
    primaryLabel: string;
    primaryValue: string;
    outputs: ToolKpiOutput[];
  };
}

function fmtUsd(n: number): string {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export const VERIFIED_TOOLS: VerifiedToolDef[] = [
  {
    id: 'tool-01',
    code: 'TOOL 01',
    name: 'Revenue Calculator',
    category: 'Business Calculators',
    summary: 'Projects monthly and annualized closed-won revenue from active pipeline volume, win rate, and ACV.',
    inputs: [
      { key: 'opportunities', label: 'Monthly Qualified Opportunities', defaultValue: 40, min: 0 },
      { key: 'winRate', label: 'Win Rate (%)', defaultValue: 22, min: 0, max: 100 },
      { key: 'acv', label: 'Average Contract Value ($)', defaultValue: 25000, min: 0, step: 500 },
    ],
    compute: (v) => {
      const wonDeals = (v.opportunities * v.winRate) / 100;
      const monthlyRev = wonDeals * v.acv;
      const annualRev = monthlyRev * 12;
      return {
        primaryLabel: 'Projected Annualized Revenue',
        primaryValue: fmtUsd(annualRev),
        outputs: [
          { label: 'Monthly New ARR', value: fmtUsd(monthlyRev) },
          { label: 'Expected Monthly Wins', value: wonDeals.toFixed(1) },
          { label: 'Pipeline Value', value: fmtUsd(v.opportunities * v.acv) },
        ],
      };
    },
  },
  {
    id: 'tool-02',
    code: 'TOOL 02',
    name: 'Sales Velocity Calculator',
    category: 'Business Calculators',
    summary: 'Measures daily and quarterly revenue velocity across opportunities, win rate, ACV, and cycle length.',
    inputs: [
      { key: 'opportunities', label: 'Active Qualified Opportunities', defaultValue: 60, min: 0 },
      { key: 'winRate', label: 'Win Rate (%)', defaultValue: 25, min: 0, max: 100 },
      { key: 'acv', label: 'Average Selling Price ($)', defaultValue: 30000, min: 0, step: 500 },
      { key: 'cycleDays', label: 'Sales Cycle Length (Days)', defaultValue: 75, min: 1 },
    ],
    compute: (v) => {
      const days = Math.max(1, v.cycleDays);
      const dailyVelocity = (v.opportunities * (v.winRate / 100) * v.acv) / days;
      return {
        primaryLabel: 'Daily Sales Velocity',
        primaryValue: `${fmtUsd(dailyVelocity)} / day`,
        outputs: [
          { label: 'Monthly Velocity (30d)', value: fmtUsd(dailyVelocity * 30) },
          { label: 'Quarterly Velocity (90d)', value: fmtUsd(dailyVelocity * 90) },
          { label: 'Cycle Duration', value: `${days} days` },
        ],
      };
    },
  },
  {
    id: 'tool-03',
    code: 'TOOL 03',
    name: 'CAC / LTV Calculator',
    category: 'Business Calculators',
    summary: 'Evaluates Customer Acquisition Cost, Lifetime Value, LTV:CAC ratio, and CAC payback period.',
    inputs: [
      { key: 'salesMarketingSpend', label: 'Quarterly Sales & Marketing Spend ($)', defaultValue: 180000, min: 0, step: 1000 },
      { key: 'newCustomers', label: 'New Customers Acquired', defaultValue: 20, min: 1 },
      { key: 'arpaMonthly', label: 'Monthly ARPA ($)', defaultValue: 2000, min: 0, step: 100 },
      { key: 'grossMargin', label: 'Gross Margin (%)', defaultValue: 80, min: 1, max: 100 },
      { key: 'monthlyChurn', label: 'Monthly Logo Churn (%)', defaultValue: 2.5, min: 0.1, max: 100, step: 0.1 },
    ],
    compute: (v) => {
      const cac = v.salesMarketingSpend / Math.max(1, v.newCustomers);
      const gmMonthly = v.arpaMonthly * (v.grossMargin / 100);
      const ltv = gmMonthly / Math.max(0.001, v.monthlyChurn / 100);
      const ratio = ltv / Math.max(1, cac);
      const paybackMonths = cac / Math.max(1, gmMonthly);
      return {
        primaryLabel: 'LTV : CAC Ratio',
        primaryValue: `${ratio.toFixed(2)}x`,
        outputs: [
          { label: 'Customer Acquisition Cost', value: fmtUsd(cac) },
          { label: 'Customer Lifetime Value', value: fmtUsd(ltv) },
          { label: 'CAC Payback Period', value: `${paybackMonths.toFixed(1)} months` },
        ],
      };
    },
  },
  {
    id: 'tool-04',
    code: 'TOOL 04',
    name: 'ROI Calculator',
    category: 'Business Calculators',
    summary: 'Calculates net return on investment, ROI percentage, and payback period for commercial initiatives.',
    inputs: [
      { key: 'investment', label: 'Total Program Investment ($)', defaultValue: 60000, min: 1, step: 1000 },
      { key: 'annualGain', label: 'Expected Annual Revenue / Savings Lift ($)', defaultValue: 240000, min: 0, step: 1000 },
    ],
    compute: (v) => {
      const inv = Math.max(1, v.investment);
      const net = v.annualGain - inv;
      const roiPct = (net / inv) * 100;
      const paybackMonths = v.annualGain > 0 ? (inv / (v.annualGain / 12)) : 0;
      return {
        primaryLabel: 'Annual Net ROI',
        primaryValue: `${roiPct.toFixed(1)}%`,
        outputs: [
          { label: 'Net Annual Benefit', value: fmtUsd(net) },
          { label: 'Total Return Multiple', value: `${(v.annualGain / inv).toFixed(2)}x` },
          { label: 'Estimated Payback', value: paybackMonths > 0 ? `${paybackMonths.toFixed(1)} months` : 'N/A' },
        ],
      };
    },
  },
  {
    id: 'tool-05',
    code: 'TOOL 05',
    name: 'AI Readiness Assessment (6 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    summary: 'Scores commercial AI readiness across 6 operational pillars (1–10 scale).',
    inputs: [
      { key: 'dataHygiene', label: 'CRM Data Hygiene (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'workflowDocs', label: 'Workflow Documentation (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'telemetry', label: 'Pipeline Telemetry (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'governance', label: 'AI Governance & Compliance (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'enablement', label: 'Team Enablement (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'execSponsorship', label: 'Executive Sponsorship (1–10)', defaultValue: 7, min: 1, max: 10 },
    ],
    compute: (v) => {
      const avg = (v.dataHygiene + v.workflowDocs + v.telemetry + v.governance + v.enablement + v.execSponsorship) / 6;
      const pct = Math.round(avg * 10);
      return {
        primaryLabel: 'AI Readiness Index',
        primaryValue: `${pct} / 100`,
        outputs: [
          { label: 'Maturity Tier', value: pct >= 75 ? 'AI-Ready' : pct >= 50 ? 'Developing' : 'Foundational' },
          { label: 'Average Pillar Score', value: `${avg.toFixed(1)} / 10` },
        ],
      };
    },
  },
  {
    id: 'tool-06',
    code: 'TOOL 06',
    name: 'Automation Readiness Assessment (7 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    summary: 'Audits lead routing, CRM sync, and GTM automation readiness across 7 dimensions (1–10).',
    inputs: [
      { key: 'leadCapture', label: 'Lead Capture Automation (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'routing', label: 'Territory & Lead Routing (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'enrichment', label: 'Account Enrichment (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'handoff', label: 'Marketing-to-Sales Handoff (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'crmSync', label: 'CRM Bi-Directional Sync (1–10)', defaultValue: 7, min: 1, max: 10 },
      { key: 'alerts', label: 'Deal Risk Alerts (1–10)', defaultValue: 4, min: 1, max: 10 },
      { key: 'reporting', label: 'Automated Reporting (1–10)', defaultValue: 6, min: 1, max: 10 },
    ],
    compute: (v) => {
      const vals = Object.values(v);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      const pct = Math.round(avg * 10);
      return {
        primaryLabel: 'Automation Readiness Score',
        primaryValue: `${pct} / 100`,
        outputs: [
          { label: 'Readiness Band', value: pct >= 75 ? 'High Automation' : pct >= 50 ? 'Moderate' : 'Manual Heavy' },
          { label: 'Dimensions Audited', value: '7' },
        ],
      };
    },
  },
  {
    id: 'tool-07',
    code: 'TOOL 07',
    name: 'Lean Waste Assessment',
    category: 'AI Sales & GTM Diagnostics',
    summary: 'Quantifies weekly non-selling administrative drag and recoverable rep selling capacity.',
    inputs: [
      { key: 'reps', label: 'Active Sales Reps', defaultValue: 12, min: 1 },
      { key: 'adminHoursPerWeek', label: 'Weekly Non-Selling Admin Hours / Rep', defaultValue: 10, min: 0, max: 60 },
      { key: 'hourlyLoadedCost', label: 'Loaded Hourly Cost ($)', defaultValue: 75, min: 1 },
    ],
    compute: (v) => {
      const annualWasteHours = v.reps * v.adminHoursPerWeek * 50;
      const annualWasteCost = annualWasteHours * v.hourlyLoadedCost;
      return {
        primaryLabel: 'Annualized Selling Waste Cost',
        primaryValue: fmtUsd(annualWasteCost),
        outputs: [
          { label: 'Annual Non-Selling Hours', value: annualWasteHours.toLocaleString('en-US') },
          { label: 'Equivalent FTE Capacity Lost', value: `${(annualWasteHours / 2000).toFixed(1)} FTE` },
        ],
      };
    },
  },
  {
    id: 'tool-08',
    code: 'TOOL 08',
    name: 'Sales Process Automation (8 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    summary: 'Evaluates end-to-end pipeline automation coverage across 8 commercial workflow stages.',
    inputs: [
      { key: 'prospecting', label: 'Prospecting (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'qualification', label: 'Qualification (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'discovery', label: 'Discovery Notes & Sync (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'proposals', label: 'Proposal / CPQ (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'approvals', label: 'Deal Desk Approvals (1–10)', defaultValue: 4, min: 1, max: 10 },
      { key: 'forecasting', label: 'Forecast Rollup (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'onboarding', label: 'Customer Handoff (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'renewals', label: 'Renewal Tracking (1–10)', defaultValue: 6, min: 1, max: 10 },
    ],
    compute: (v) => {
      const vals = Object.values(v);
      const pct = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10);
      return {
        primaryLabel: 'Process Automation Coverage',
        primaryValue: `${pct}%`,
        outputs: [
          { label: 'Stages Audited', value: '8' },
          { label: 'Execution Tier', value: pct >= 75 ? 'Automated' : pct >= 50 ? 'Hybrid' : 'Ad-Hoc' },
        ],
      };
    },
  },
  {
    id: 'tool-09',
    code: 'TOOL 09',
    name: 'GTM Maturity Assessment (10 Dimensions)',
    category: 'AI Sales & GTM Diagnostics',
    summary: 'Benchmarks Go-To-Market maturity across 10 strategic revenue dimensions (1–10 scale).',
    inputs: [
      { key: 'icp', label: 'ICP Definition (1–10)', defaultValue: 7, min: 1, max: 10 },
      { key: 'positioning', label: 'Market Positioning (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'demandGen', label: 'Demand Generation (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'pipelineMgmt', label: 'Pipeline Governance (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'salesPlaybooks', label: 'Sales Playbooks (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'pricing', label: 'Pricing & Packaging (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'revops', label: 'RevOps & Telemetry (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'enablement', label: 'Enablement (1–10)', defaultValue: 5, min: 1, max: 10 },
      { key: 'retention', label: 'NRR & Expansion (1–10)', defaultValue: 6, min: 1, max: 10 },
      { key: 'leadership', label: 'GTM Alignment (1–10)', defaultValue: 7, min: 1, max: 10 },
    ],
    compute: (v) => {
      const vals = Object.values(v);
      const pct = Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10);
      return {
        primaryLabel: 'GTM Maturity Index',
        primaryValue: `${pct} / 100`,
        outputs: [
          { label: 'Maturity Stage', value: pct >= 75 ? 'Scale-Ready' : pct >= 55 ? 'Growth Stage' : 'Early Stage' },
          { label: 'Dimensions Evaluated', value: '10' },
        ],
      };
    },
  },
];
