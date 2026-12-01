import { SubmenuKpiMap } from './types';

export const customerGrowthKpis: SubmenuKpiMap = {
  'customer-onboarding-activation': [
    {
      name: 'Customer Activation Rate',
      submenuId: 'customer-onboarding-activation',
      illustrativeValue: '86%',
      unit: 'Percentage (%)',
      formula: '(Accounts Completing Core Onboarding Milestones ÷ Total New Accounts) × 100',
      calculationInputs: '(43 ÷ 50) × 100 = 86%'
    },
    {
      name: 'Onboarding Milestone Adherence',
      submenuId: 'customer-onboarding-activation',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Milestones Completed On Schedule ÷ Total Planned Onboarding Milestones) × 100',
      calculationInputs: '(180 ÷ 200) × 100 = 90%'
    },
    {
      name: '30-Day Active Feature Adoption',
      submenuId: 'customer-onboarding-activation',
      illustrativeValue: '74%',
      unit: 'Percentage (%)',
      formula: '(Licensed Users Active in Core Workflows at Day 30 ÷ Total Provisioned Users) × 100',
      calculationInputs: '(370 ÷ 500) × 100 = 74%'
    }
  ],
  'time-to-value-optimization': [
    {
      name: 'Time to First Value (TTFV)',
      submenuId: 'time-to-value-optimization',
      illustrativeValue: '18 days',
      unit: 'Days',
      formula: 'Sum of Days from Contract Sign to First Measurable Outcome ÷ New Customers',
      calculationInputs: '720 days ÷ 40 customers = 18 days'
    },
    {
      name: 'Onboarding Cycle Compression',
      submenuId: 'time-to-value-optimization',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '((Baseline Onboarding Days − Optimized Onboarding Days) ÷ Baseline Days) × 100',
      calculationInputs: '((30 − 18) ÷ 30) × 100 = 40%'
    },
    {
      name: 'Implementation Cost per Account',
      submenuId: 'time-to-value-optimization',
      illustrativeValue: '$3,200',
      unit: 'Currency ($)',
      formula: 'Total Onboarding Delivery Hours × Blended Hourly Delivery Cost ÷ Accounts',
      calculationInputs: '(1,600 hours × $100) ÷ 50 accounts = $3,200'
    }
  ],
  'customer-health-intelligence': [
    {
      name: 'Healthy Account Portfolio Share',
      submenuId: 'customer-health-intelligence',
      illustrativeValue: '78%',
      unit: 'Percentage (%)',
      formula: '(Accounts With Green Health Score ≥ 75 ÷ Total Active Accounts) × 100',
      calculationInputs: '(156 ÷ 200) × 100 = 78%'
    },
    {
      name: 'Product Usage Engagement Index',
      submenuId: 'customer-health-intelligence',
      illustrativeValue: '68%',
      unit: 'Percentage (%)',
      formula: '(Weekly Active Licensed Seats ÷ Total Contracted Seats) × 100',
      calculationInputs: '(3,400 ÷ 5,000) × 100 = 68%'
    },
    {
      name: 'Executive Business Review Coverage',
      submenuId: 'customer-health-intelligence',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Enterprise Accounts With Completed Quarterly EBR ÷ Total Enterprise Accounts) × 100',
      calculationInputs: '(46 ÷ 50) × 100 = 92%'
    }
  ],
  'churn-risk-detection': [
    {
      name: 'Early Churn Signal Detection Rate',
      submenuId: 'churn-risk-detection',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(Churned/Contracted Accounts Flagged ≥ 60 Days Early ÷ Total Churned Accounts) × 100',
      calculationInputs: '(17 ÷ 20) × 100 = 85%'
    },
    {
      name: 'At-Risk Account Save Rate',
      submenuId: 'churn-risk-detection',
      illustrativeValue: '60%',
      unit: 'Percentage (%)',
      formula: '(Red-Flagged Accounts Successfully Retained ÷ Total Red-Flagged Accounts) × 100',
      calculationInputs: '(18 ÷ 30) × 100 = 60%'
    },
    {
      name: 'ARR Saved via Early Intervention',
      submenuId: 'churn-risk-detection',
      illustrativeValue: '$1,080,000',
      unit: 'Currency ($)',
      formula: 'Saved At-Risk Accounts × Average Account ARR',
      calculationInputs: '18 accounts × $60,000 = $1,080,000'
    }
  ],
  'retention-renewal-management': [
    {
      name: 'Gross Revenue Retention (GRR)',
      submenuId: 'retention-renewal-management',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '((Starting ARR − Contraction ARR − Churned ARR) ÷ Starting ARR) × 100',
      calculationInputs: '(($10,000,000 − $300,000 − $400,000) ÷ $10,000,000) × 100 = 93%'
    },
    {
      name: 'On-Time Renewal Rate',
      submenuId: 'retention-renewal-management',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Contracts Renewed On or Before Expiration Date ÷ Total Due Renewals) × 100',
      calculationInputs: '(88 ÷ 100) × 100 = 88%'
    },
    {
      name: 'Multi-Year Renewal Share',
      submenuId: 'retention-renewal-management',
      illustrativeValue: '45%',
      unit: 'Percentage (%)',
      formula: '(Renewals Signed for ≥ 24 Months ÷ Total Renewed Contracts) × 100',
      calculationInputs: '(45 ÷ 100) × 100 = 45%'
    }
  ],
  'expansion-opportunity-intelligence': [
    {
      name: 'Net Revenue Retention (NRR)',
      submenuId: 'expansion-opportunity-intelligence',
      illustrativeValue: '115%',
      unit: 'Percentage (%)',
      formula: '((Starting ARR + Expansion ARR − Contraction − Churn) ÷ Starting ARR) × 100',
      calculationInputs: '(($10,000,000 + $2,200,000 − $300,000 − $400,000) ÷ $10,000,000) × 100 = 115%'
    },
    {
      name: 'Expansion Qualified Pipeline (EQP)',
      submenuId: 'expansion-opportunity-intelligence',
      illustrativeValue: '$3,600,000',
      unit: 'Currency ($)',
      formula: 'Accounts Triggering Expansion Threshold × Expected Expansion ACV',
      calculationInputs: '90 accounts × $40,000 = $3,600,000'
    },
    {
      name: 'Expansion Signal Conversion Rate',
      submenuId: 'expansion-opportunity-intelligence',
      illustrativeValue: '38%',
      unit: 'Percentage (%)',
      formula: '(Expansion Deals Closed-Won ÷ Qualified Expansion Signals) × 100',
      calculationInputs: '(38 ÷ 100) × 100 = 38%'
    }
  ],
  'cross-sell-upsell-orchestration': [
    {
      name: 'Multi-Product Attach Rate',
      submenuId: 'cross-sell-upsell-orchestration',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Customers Adopting 2+ Product Modules ÷ Total Active Customers) × 100',
      calculationInputs: '(84 ÷ 200) × 100 = 42%'
    },
    {
      name: 'Average Expansion Deal Size',
      submenuId: 'cross-sell-upsell-orchestration',
      illustrativeValue: '$32,000',
      unit: 'Currency ($)',
      formula: 'Total Closed Expansion ARR ÷ Total Expansion Transactions',
      calculationInputs: '$1,280,000 ÷ 40 deals = $32,000'
    },
    {
      name: 'Seat Utilization Expansion Rate',
      submenuId: 'cross-sell-upsell-orchestration',
      illustrativeValue: '24%',
      unit: 'Percentage (%)',
      formula: '((Current Contracted Seats − Initial Contracted Seats) ÷ Initial Seats) × 100',
      calculationInputs: '((6,200 − 5,000) ÷ 5,000) × 100 = 24%'
    }
  ],
  'customer-journey-analytics': [
    {
      name: 'Milestone Drop-Off Rate',
      submenuId: 'customer-journey-analytics',
      illustrativeValue: '9%',
      unit: 'Percentage (%)',
      formula: '(Accounts Stalling at Critical Adoption Gate ÷ Accounts Entering Gate) × 100',
      calculationInputs: '(18 ÷ 200) × 100 = 9%'
    },
    {
      name: 'Journey Touchpoint Efficiency',
      submenuId: 'customer-journey-analytics',
      illustrativeValue: '4.2 interactions',
      unit: 'Interactions per milestone',
      formula: 'Total CSM Support Touches ÷ Total Completed Value Milestones',
      calculationInputs: '840 ÷ 200 = 4.2 interactions'
    },
    {
      name: 'Self-Service Resolution Share',
      submenuId: 'customer-journey-analytics',
      illustrativeValue: '64%',
      unit: 'Percentage (%)',
      formula: '(Issues Resolved via Guided Playbooks ÷ Total Customer Inquiries) × 100',
      calculationInputs: '(320 ÷ 500) × 100 = 64%'
    }
  ],
  'voice-of-customer-advocacy': [
    {
      name: 'Net Promoter Score (NPS)',
      submenuId: 'voice-of-customer-advocacy',
      illustrativeValue: '+48',
      unit: 'Score (−100 to +100)',
      formula: '% Promoters (9–10) − % Detractors (0–6)',
      calculationInputs: '60% − 12% = +48'
    },
    {
      name: 'Customer Referral Conversion',
      submenuId: 'voice-of-customer-advocacy',
      illustrativeValue: '25%',
      unit: 'Percentage (%)',
      formula: '(Referred Accounts Closed-Won ÷ Total Customer-Referred Opportunities) × 100',
      calculationInputs: '(10 ÷ 40) × 100 = 25%'
    },
    {
      name: 'Referenceable Advocate Pool',
      submenuId: 'voice-of-customer-advocacy',
      illustrativeValue: '30%',
      unit: 'Percentage (%)',
      formula: '(Active Case-Study/Reference Accounts ÷ Total Enterprise Accounts) × 100',
      calculationInputs: '(24 ÷ 80) × 100 = 30%'
    }
  ],
  'recurring-revenue-ltv-analytics': [
    {
      name: 'Customer Lifetime Value (LTV)',
      submenuId: 'recurring-revenue-ltv-analytics',
      illustrativeValue: '$240,000',
      unit: 'Currency ($)',
      formula: '(Average Account ARR × Gross Margin %) ÷ Annual Revenue Churn Rate',
      calculationInputs: '($60,000 × 80%) ÷ 20% = $240,000'
    },
    {
      name: 'LTV-to-CAC Ratio',
      submenuId: 'recurring-revenue-ltv-analytics',
      illustrativeValue: '4.8x',
      unit: 'Ratio',
      formula: 'Customer Lifetime Value ÷ Fully Loaded Customer Acquisition Cost',
      calculationInputs: '$240,000 ÷ $50,000 = 4.8x'
    },
    {
      name: 'Cohort Revenue Compounding',
      submenuId: 'recurring-revenue-ltv-analytics',
      illustrativeValue: '128%',
      unit: 'Percentage (%)',
      formula: '(Year-3 Cohort ARR ÷ Year-1 Initial Cohort ARR) × 100',
      calculationInputs: '($3,200,000 ÷ $2,500,000) × 100 = 128%'
    }
  ]
};
