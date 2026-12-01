import { SubmenuKpiMap } from './types';

export const growthIntelligenceKpis: SubmenuKpiMap = {
  'business-growth-diagnostics': [
    {
      name: 'Revenue Growth Attribution Clarity',
      submenuId: 'business-growth-diagnostics',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(ARR Variance Explained by Diagnosed Drivers ÷ Total YoY ARR Change) × 100',
      calculationInputs: '($4,600,000 ÷ $5,000,000) × 100 = 92%'
    },
    {
      name: 'Bottleneck Conversion Lift',
      submenuId: 'business-growth-diagnostics',
      illustrativeValue: '+8 pts',
      unit: 'Percentage points',
      formula: 'Post-Diagnostic Stage Conversion % − Pre-Diagnostic Stage Conversion %',
      calculationInputs: '28% − 20% = +8 pts'
    },
    {
      name: 'Diagnostic-to-Action Speed',
      submenuId: 'business-growth-diagnostics',
      illustrativeValue: '10 days',
      unit: 'Days',
      formula: 'Days from Diagnostic Readout to First Operational Intervention',
      calculationInputs: 'Day 14 − Day 4 = 10 days'
    }
  ],
  'kpi-trees-benchmarking': [
    {
      name: 'KPI Tree Driver Coverage',
      submenuId: 'kpi-trees-benchmarking',
      illustrativeValue: '96%',
      unit: 'Percentage (%)',
      formula: '(Board Revenue Outcomes Linked to Operational Drivers ÷ Total Outcomes) × 100',
      calculationInputs: '(24 ÷ 25) × 100 = 96%'
    },
    {
      name: 'Metric Variance Detection Lead Time',
      submenuId: 'kpi-trees-benchmarking',
      illustrativeValue: '21 days',
      unit: 'Days',
      formula: 'Quarter-End Close Day − Leading-Driver Anomaly Detection Day',
      calculationInputs: 'Day 90 − Day 69 = 21 days'
    },
    {
      name: 'Cross-Team KPI Alignment Score',
      submenuId: 'kpi-trees-benchmarking',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Departmental KPIs Mathematically Tied to Revenue Tree ÷ Total Dept KPIs) × 100',
      calculationInputs: '(36 ÷ 40) × 100 = 90%'
    }
  ],
  'predictive-revenue-intelligence': [
    {
      name: 'Predictive Forecast Error (MAPE)',
      submenuId: 'predictive-revenue-intelligence',
      illustrativeValue: '4.5%',
      unit: 'Percentage (%)',
      formula: '(|Actual Quarterly Revenue − Model Predicted Revenue| ÷ Actual Revenue) × 100',
      calculationInputs: '($225,000 ÷ $5,000,000) × 100 = 4.5%'
    },
    {
      name: 'Early Pipeline Gap Warning',
      submenuId: 'predictive-revenue-intelligence',
      illustrativeValue: '45 days',
      unit: 'Days',
      formula: 'Quarter-End Date − Date Predictive Model Flags Coverage Shortfall',
      calculationInputs: 'Day 90 − Day 45 = 45 days'
    },
    {
      name: 'Model Precision on Slippage Risk',
      submenuId: 'predictive-revenue-intelligence',
      illustrativeValue: '84%',
      unit: 'Percentage (%)',
      formula: '(True Positives Flagged as Slip Risk ÷ Total Flagged Opportunities) × 100',
      calculationInputs: '(42 ÷ 50) × 100 = 84%'
    }
  ],
  'scenario-financial-modeling': [
    {
      name: 'Capital Allocation Upside Spread',
      submenuId: 'scenario-financial-modeling',
      illustrativeValue: '$1,800,000',
      unit: 'Currency ($)',
      formula: 'Optimized Scenario Net ARR − Baseline Status-Quo Net ARR',
      calculationInputs: '$7,800,000 − $6,000,000 = $1,800,000'
    },
    {
      name: 'Downside Cash Runway Buffer',
      submenuId: 'scenario-financial-modeling',
      illustrativeValue: '18 months',
      unit: 'Months',
      formula: 'Available Cash Reserves ÷ Stress-Case Monthly Net Burn',
      calculationInputs: '$9,000,000 ÷ $500,000 = 18 months'
    },
    {
      name: 'Scenario Refresh Turnaround',
      submenuId: 'scenario-financial-modeling',
      illustrativeValue: '2 hours',
      unit: 'Hours',
      formula: 'Total Hours to Re-Run Board Financial Scenarios ÷ Model Runs',
      calculationInputs: '10 hours ÷ 5 runs = 2 hours'
    }
  ],
  'pricing-margin-unit-economics': [
    {
      name: 'Contribution Margin per Dollar ARR',
      submenuId: 'pricing-margin-unit-economics',
      illustrativeValue: '74%',
      unit: 'Percentage (%)',
      formula: '((ARR − COGS − Direct Variable Support Cost) ÷ ARR) × 100',
      calculationInputs: '(($1,000,000 − $180,000 − $80,000) ÷ $1,000,000) × 100 = 74%'
    },
    {
      name: 'Rule of 40 Score',
      submenuId: 'pricing-margin-unit-economics',
      illustrativeValue: '46%',
      unit: 'Percentage (%)',
      formula: 'Annual Revenue Growth Rate % + Free Cash Flow Margin %',
      calculationInputs: '32% + 14% = 46%'
    },
    {
      name: 'Unit Economic Payback Period',
      submenuId: 'pricing-margin-unit-economics',
      illustrativeValue: '10 months',
      unit: 'Months',
      formula: 'Blended CAC ÷ (Average Monthly ARPA × Gross Margin %)',
      calculationInputs: '$24,000 ÷ ($3,000 × 80%) = 10 months'
    }
  ],
  'customer-profitability-analytics': [
    {
      name: 'Profitable Cohort Share',
      submenuId: 'customer-profitability-analytics',
      illustrativeValue: '82%',
      unit: 'Percentage (%)',
      formula: '(Customer Accounts With Positive Net Contribution ÷ Total Active Accounts) × 100',
      calculationInputs: '(164 ÷ 200) × 100 = 82%'
    },
    {
      name: 'Cost-to-Serve Ratio',
      submenuId: 'customer-profitability-analytics',
      illustrativeValue: '12%',
      unit: 'Percentage (%)',
      formula: '(Ongoing Customer Support & CS Delivery Cost ÷ Customer ARR) × 100',
      calculationInputs: '($1,200,000 ÷ $10,000,000) × 100 = 12%'
    },
    {
      name: 'Top-Decile Profit Concentration',
      submenuId: 'customer-profitability-analytics',
      illustrativeValue: '44%',
      unit: 'Percentage (%)',
      formula: '(Gross Profit from Top 10% Accounts ÷ Total Portfolio Gross Profit) × 100',
      calculationInputs: '($3,520,000 ÷ $8,000,000) × 100 = 44%'
    }
  ],
  'growth-experimentation': [
    {
      name: 'Growth Initiative ROI',
      submenuId: 'growth-experimentation',
      illustrativeValue: '300%',
      unit: 'Percentage (%)',
      formula: '((Incremental Gross Profit Generated − Initiative Cost) ÷ Initiative Cost) × 100',
      calculationInputs: '(($600,000 − $150,000) ÷ $150,000) × 100 = 300%'
    },
    {
      name: 'Validated Hypothesis Hit Rate',
      submenuId: 'growth-experimentation',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Experiments Exceeding Statistical Significance Threshold ÷ Total Experiments) × 100',
      calculationInputs: '(12 ÷ 30) × 100 = 40%'
    },
    {
      name: 'Time-to-Scale Winning Bet',
      submenuId: 'growth-experimentation',
      illustrativeValue: '28 days',
      unit: 'Days',
      formula: 'Average Days from Experiment Validation to Full Rollout',
      calculationInputs: '140 days ÷ 5 rollouts = 28 days'
    }
  ],
  'resource-allocation-optimization': [
    {
      name: 'Incremental Return on GTM Spend',
      submenuId: 'resource-allocation-optimization',
      illustrativeValue: '1.8x',
      unit: 'Ratio',
      formula: 'Incremental Net New ARR ÷ Reallocated GTM Budget',
      calculationInputs: '$1,800,000 ÷ $1,000,000 = 1.8x'
    },
    {
      name: 'Underperforming Spend Reclaimed',
      submenuId: 'resource-allocation-optimization',
      illustrativeValue: '22%',
      unit: 'Percentage (%)',
      formula: '(Low-ROI Budget Reallocated to High-Yield Channels ÷ Total GTM Budget) × 100',
      calculationInputs: '($880,000 ÷ $4,000,000) × 100 = 22%'
    },
    {
      name: 'Headcount Productivity per AE',
      submenuId: 'resource-allocation-optimization',
      illustrativeValue: '$850,000',
      unit: 'Currency ($)',
      formula: 'Total Closed-Won New ARR ÷ Total Ramped Account Executives',
      calculationInputs: '$17,000,000 ÷ 20 AEs = $850,000'
    }
  ],
  'executive-decision-support': [
    {
      name: 'Decision Cycle Time Reduction',
      submenuId: 'executive-decision-support',
      illustrativeValue: '60%',
      unit: 'Percentage (%)',
      formula: '((Baseline Decision Days − Intelligence-Assisted Days) ÷ Baseline Days) × 100',
      calculationInputs: '((15 − 6) ÷ 15) × 100 = 60%'
    },
    {
      name: 'Executive Brief Readiness',
      submenuId: 'executive-decision-support',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Weekly Leadership Reviews Backed by Live Reconciled Data ÷ Total Reviews) × 100',
      calculationInputs: '(12 ÷ 12) × 100 = 100%'
    },
    {
      name: 'Strategic Forecast Confidence',
      submenuId: 'executive-decision-support',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Quarterly Targets Met Within ±5% Band ÷ Total Evaluated Quarters) × 100',
      calculationInputs: '(18 ÷ 20) × 100 = 90%'
    }
  ],
  'value-realization-governance': [
    {
      name: 'Initiative Value Realization Rate',
      submenuId: 'value-realization-governance',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Actual Realized Financial Impact ÷ Business Case Projected Impact) × 100',
      calculationInputs: '($2,200,000 ÷ $2,500,000) × 100 = 88%'
    },
    {
      name: 'Post-Launch Value Audit Coverage',
      submenuId: 'value-realization-governance',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Major Growth Initiatives Audited at 90 & 180 Days ÷ Total Major Initiatives) × 100',
      calculationInputs: '(19 ÷ 20) × 100 = 95%'
    },
    {
      name: 'Payback Variance Accuracy',
      submenuId: 'value-realization-governance',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '(1 − (|Actual Payback Months − Planned Payback Months| ÷ Planned Months)) × 100',
      calculationInputs: '(1 − (0.7 ÷ 10)) × 100 = 93%'
    }
  ]
};
