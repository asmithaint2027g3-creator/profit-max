import { SubmenuKpiMap } from './types';

export const industryKpisPart2: SubmenuKpiMap = {
  // ── MID-MARKET & SCALING BUSINESSES (10) ──
  'growth-opportunity-icp-discovery': [
    {
      name: 'GTM Burn Multiple',
      submenuId: 'growth-opportunity-icp-discovery',
      illustrativeValue: '1.1x',
      unit: 'Ratio',
      formula: 'Net Operating Cash Burned ÷ Net New ARR Added',
      calculationInputs: '$2,200,000 ÷ $2,000,000 = 1.1x'
    },
    {
      name: 'Capital-Efficient CAC Payback',
      submenuId: 'growth-opportunity-icp-discovery',
      illustrativeValue: '10 months',
      unit: 'Months',
      formula: 'Blended CAC ÷ (Monthly Recurring Revenue per Account × Gross Margin %)',
      calculationInputs: '$16,000 ÷ ($2,000 × 80%) = 10 months'
    },
    {
      name: 'Magic Number',
      submenuId: 'growth-opportunity-icp-discovery',
      illustrativeValue: '1.20',
      unit: 'Ratio',
      formula: '(Current Quarter Net New ARR × 4) ÷ Prior Quarter Sales & Marketing Spend',
      calculationInputs: '($600,000 × 4) ÷ $2,000,000 = 1.20'
    }
  ],
  'market-expansion-planning': [
    {
      name: 'Ramped Rep Quota Attainment',
      submenuId: 'market-expansion-planning',
      illustrativeValue: '75%',
      unit: 'Percentage (%)',
      formula: '(Mid-Market Reps Achieving ≥ 100% Quota ÷ Total Ramped Reps) × 100',
      calculationInputs: '(15 ÷ 20) × 100 = 75%'
    },
    {
      name: 'New-Rep Ramp Time',
      submenuId: 'market-expansion-planning',
      illustrativeValue: '4 months',
      unit: 'Months',
      formula: 'Total Months to Full Quota Productivity ÷ Newly Hired Reps',
      calculationInputs: '40 months ÷ 10 reps = 4 months'
    },
    {
      name: 'Playbook Adherence Rate',
      submenuId: 'market-expansion-planning',
      illustrativeValue: '86%',
      unit: 'Percentage (%)',
      formula: '(Active Opportunities Following Stage Exit Criteria ÷ Total Open Opportunities) × 100',
      calculationInputs: '(86 ÷ 100) × 100 = 86%'
    }
  ],
  'target-account-coverage': [
    {
      name: 'Pipeline Coverage Multiple',
      submenuId: 'target-account-coverage',
      illustrativeValue: '3.6x',
      unit: 'Ratio',
      formula: 'Qualified Open Pipeline ÷ Quarterly Bookings Quota',
      calculationInputs: '$5,400,000 ÷ $1,500,000 = 3.6x'
    },
    {
      name: 'Cost per Qualified Opportunity',
      submenuId: 'target-account-coverage',
      illustrativeValue: '$1,800',
      unit: 'Currency ($)',
      formula: 'Total Demand Program Spend ÷ Sales-Qualified Opportunities Created',
      calculationInputs: '$180,000 ÷ 100 opportunities = $1,800'
    },
    {
      name: 'MQL-to-SQL Velocity',
      submenuId: 'target-account-coverage',
      illustrativeValue: '35%',
      unit: 'Percentage (%)',
      formula: '(Sales-Accepted Opportunities ÷ Total Marketing-Qualified Leads) × 100',
      calculationInputs: '(105 ÷ 300) × 100 = 35%'
    }
  ],
  'repeatable-demand-generation': [
    {
      name: 'Average Deal Size (ACV) Lift',
      submenuId: 'repeatable-demand-generation',
      illustrativeValue: '22%',
      unit: 'Percentage (%)',
      formula: '((Modernized Tier ACV − Legacy ACV) ÷ Legacy ACV) × 100',
      calculationInputs: '(($36,600 − $30,000) ÷ $30,000) × 100 = 22%'
    },
    {
      name: 'Price Realization Rate',
      submenuId: 'repeatable-demand-generation',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '(Actual Net Contract Value ÷ Standard List Price) × 100',
      calculationInputs: '($910,000 ÷ $1,000,000) × 100 = 91%'
    },
    {
      name: 'Gross Margin Expansion',
      submenuId: 'repeatable-demand-generation',
      illustrativeValue: '+5 pts',
      unit: 'Percentage points',
      formula: 'Current Gross Margin % − Pre-Modernization Gross Margin %',
      calculationInputs: '77% − 72% = +5 pts'
    }
  ],
  'ai-assisted-sales-productivity': [
    {
      name: 'Annual Logo Retention Rate',
      submenuId: 'ai-assisted-sales-productivity',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '((Starting Customer Logos − Churned Logos) ÷ Starting Customer Logos) × 100',
      calculationInputs: '((200 − 18) ÷ 200) × 100 = 91%'
    },
    {
      name: 'Early Risk Save Rate',
      submenuId: 'ai-assisted-sales-productivity',
      illustrativeValue: '64%',
      unit: 'Percentage (%)',
      formula: '(Flagged At-Risk Mid-Market Accounts Retained ÷ Total Flagged Accounts) × 100',
      calculationInputs: '(16 ÷ 25) × 100 = 64%'
    },
    {
      name: 'Time to Value (TTV)',
      submenuId: 'ai-assisted-sales-productivity',
      illustrativeValue: '21 days',
      unit: 'Days',
      formula: 'Total Days from Contract Sign to Core Activation ÷ New Customers',
      calculationInputs: '840 days ÷ 40 customers = 21 days'
    }
  ],
  'crm-workflow-automation': [
    {
      name: 'RevOps Automation Coverage',
      submenuId: 'crm-workflow-automation',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '(Automated Core Quote-to-Cash & Lead Flows ÷ Total Core Flows) × 100',
      calculationInputs: '(16 ÷ 20) × 100 = 80%'
    },
    {
      name: 'Admin Hours Reclaimed per Rep',
      submenuId: 'crm-workflow-automation',
      illustrativeValue: '5 hours per week',
      unit: 'Hours per week',
      formula: 'Pre-Automation Weekly Admin Hours − Post-Automation Admin Hours',
      calculationInputs: '9 hours − 4 hours = 5 hours'
    },
    {
      name: 'CRM Data Hygiene Score',
      submenuId: 'crm-workflow-automation',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '(Complete & Verified Active CRM Records ÷ Total Active Records) × 100',
      calculationInputs: '(2,790 ÷ 3,000) × 100 = 93%'
    }
  ],
  'pipeline-forecast-visibility': [
    {
      name: 'Competitive Win Rate',
      submenuId: 'pipeline-forecast-visibility',
      illustrativeValue: '46%',
      unit: 'Percentage (%)',
      formula: '(Competitive Evaluations Won ÷ Total Competitive Deals) × 100',
      calculationInputs: '(23 ÷ 50) × 100 = 46%'
    },
    {
      name: 'Differentiation Retention Impact',
      submenuId: 'pipeline-forecast-visibility',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Multi-Feature Adopted Customers Renewing ÷ Total Multi-Feature Customers) × 100',
      calculationInputs: '(94 ÷ 100) × 100 = 94%'
    },
    {
      name: 'No-Discount Close Share',
      submenuId: 'pipeline-forecast-visibility',
      illustrativeValue: '58%',
      unit: 'Percentage (%)',
      formula: '(Deals Closed at Full Target Price ÷ Total Closed-Won Deals) × 100',
      calculationInputs: '(29 ÷ 50) × 100 = 58%'
    }
  ],
  'sales-capacity-process-optimization': [
    {
      name: 'Enterprise Deal Mix Share',
      submenuId: 'sales-capacity-process-optimization',
      illustrativeValue: '36%',
      unit: 'Percentage (%)',
      formula: '(Upmarket Enterprise ARR Closed ÷ Total New ARR Closed) × 100',
      calculationInputs: '($1,800,000 ÷ $5,000,000) × 100 = 36%'
    },
    {
      name: 'Upmarket ACV Multiple',
      submenuId: 'sales-capacity-process-optimization',
      illustrativeValue: '2.5x',
      unit: 'Ratio',
      formula: 'Upmarket Enterprise Average ACV ÷ Core Mid-Market Average ACV',
      calculationInputs: '$90,000 ÷ $36,000 = 2.5x'
    },
    {
      name: 'Upmarket Win Rate',
      submenuId: 'sales-capacity-process-optimization',
      illustrativeValue: '24%',
      unit: 'Percentage (%)',
      formula: '(Upmarket Deals Closed-Won ÷ Qualified Upmarket Opportunities) × 100',
      calculationInputs: '(12 ÷ 50) × 100 = 24%'
    }
  ],
  'customer-retention-expansion': [
    {
      name: 'Team Quota Attainment',
      submenuId: 'customer-retention-expansion',
      illustrativeValue: '104%',
      unit: 'Percentage (%)',
      formula: '(Actual Quarterly Team Bookings ÷ Quarterly Team Quota) × 100',
      calculationInputs: '($2,080,000 ÷ $2,000,000) × 100 = 104%'
    },
    {
      name: 'Rep Attainment Consistency',
      submenuId: 'customer-retention-expansion',
      illustrativeValue: '78%',
      unit: 'Percentage (%)',
      formula: '(Reps Achieving ≥ 85% of Individual Quota ÷ Total Quota-Carrying Reps) × 100',
      calculationInputs: '(14 ÷ 18) × 100 = 77.8% (rounded: 14 ÷ 18 -> 78%)'
    },
    {
      name: 'Forecast Accuracy',
      submenuId: 'customer-retention-expansion',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(1 − (|Actual Bookings − Committed Forecast| ÷ Actual Bookings)) × 100',
      calculationInputs: '(1 − ($160,000 ÷ $2,000,000)) × 100 = 92%'
    }
  ],
  'growth-performance-profitability-analytics': [
    {
      name: 'Net Revenue Retention (NRR)',
      submenuId: 'growth-performance-profitability-analytics',
      illustrativeValue: '112%',
      unit: 'Percentage (%)',
      formula: '((Starting ARR + Expansion − Contraction − Churn) ÷ Starting ARR) × 100',
      calculationInputs: '(($10,000,000 + $1,800,000 − $200,000 − $400,000) ÷ $10,000,000) × 100 = 112%'
    },
    {
      name: 'Rule of 40 Performance',
      submenuId: 'growth-performance-profitability-analytics',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: 'Annual Revenue Growth Rate % + EBITDA / FCF Margin %',
      calculationInputs: '30% + 12% = 42%'
    },
    {
      name: 'Recurring Revenue Share',
      submenuId: 'growth-performance-profitability-analytics',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Contracted Recurring ARR ÷ Total Company Revenue) × 100',
      calculationInputs: '($13,200,000 ÷ $15,000,000) × 100 = 88%'
    }
  ],

  // ── STARTUPS & SCALEUPS (10) ──
  'icp-market-validation': [
    {
      name: 'First-Cohort ICP Hit Rate',
      submenuId: 'icp-market-validation',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Design-Partner Conversations Advancing to Paid Pilot ÷ Total Discovery Calls) × 100',
      calculationInputs: '(12 ÷ 30) × 100 = 40%'
    },
    {
      name: 'Time to First Commercial Sale',
      submenuId: 'icp-market-validation',
      illustrativeValue: '38 days',
      unit: 'Days',
      formula: 'Days from Outbound/Inbound Launch to First Signed Paid Agreement',
      calculationInputs: 'Day 45 − Day 7 = 38 days'
    },
    {
      name: 'Pilot-to-Annual Conversion',
      submenuId: 'icp-market-validation',
      illustrativeValue: '75%',
      unit: 'Percentage (%)',
      formula: '(Paid Pilots Converting to Annual Contract ÷ Completed Paid Pilots) × 100',
      calculationInputs: '(9 ÷ 12) × 100 = 75%'
    }
  ],
  'pmf-signal-discovery': [
    {
      name: 'Seed-to-Series-A Pipeline Multiple',
      submenuId: 'pmf-signal-discovery',
      illustrativeValue: '4.0x',
      unit: 'Ratio',
      formula: 'Qualified Active Pipeline ÷ Next-12-Month ARR Target',
      calculationInputs: '$4,000,000 ÷ $1,000,000 = 4.0x'
    },
    {
      name: 'Outbound-to-Meeting Rate',
      submenuId: 'pmf-signal-discovery',
      illustrativeValue: '10%',
      unit: 'Percentage (%)',
      formula: '(Qualified Discovery Meetings Booked ÷ Targeted ICP Accounts Contacted) × 100',
      calculationInputs: '(25 ÷ 250) × 100 = 10%'
    },
    {
      name: 'Sales-Qualified Conversion',
      submenuId: 'pmf-signal-discovery',
      illustrativeValue: '32%',
      unit: 'Percentage (%)',
      formula: '(Opportunities Advancing Past Discovery ÷ Total Initial Meetings) × 100',
      calculationInputs: '(16 ÷ 50) × 100 = 32%'
    }
  ],
  'first-customer-acquisition': [
    {
      name: 'Non-Founder Closed Revenue Share',
      submenuId: 'first-customer-acquisition',
      illustrativeValue: '65%',
      unit: 'Percentage (%)',
      formula: '(ARR Closed Independently by First AEs ÷ Total New Quarter ARR) × 100',
      calculationInputs: '($390,000 ÷ $600,000) × 100 = 65%'
    },
    {
      name: 'First-AE Ramp Velocity',
      submenuId: 'first-customer-acquisition',
      illustrativeValue: '3.5 months',
      unit: 'Months',
      formula: 'Months from AE Start Date to First Full-Quota Month',
      calculationInputs: '7 months ÷ 2 AEs = 3.5 months'
    },
    {
      name: 'Playbook Repeatability Score',
      submenuId: 'first-customer-acquisition',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '(Deals Using Standardized Discovery & Demo Script ÷ Total AE Deals) × 100',
      calculationInputs: '(24 ÷ 30) × 100 = 80%'
    }
  ],
  'founder-led-sales-automation': [
    {
      name: 'Price-Tier Willingness-to-Pay',
      submenuId: 'founder-led-sales-automation',
      illustrativeValue: '$24,000 ACV',
      unit: 'Currency ($)',
      formula: 'Total Closed Early-Stage ARR ÷ Total Paying Customers',
      calculationInputs: '$360,000 ÷ 15 customers = $24,000'
    },
    {
      name: 'Pricing Test Conversion Lift',
      submenuId: 'founder-led-sales-automation',
      illustrativeValue: '+8 pts',
      unit: 'Percentage points',
      formula: 'New Packaging Win Rate % − Baseline Packaging Win Rate %',
      calculationInputs: '28% − 20% = +8 pts'
    },
    {
      name: 'Gross Margin at Scale Tier',
      submenuId: 'founder-led-sales-automation',
      illustrativeValue: '78%',
      unit: 'Percentage (%)',
      formula: '((Annual Contract Price − Hosting & Onboarding Cost) ÷ Contract Price) × 100',
      calculationInputs: '(($24,000 − $5,280) ÷ $24,000) × 100 = 78%'
    }
  ],
  'lean-demand-generation': [
    {
      name: '6-Month Cohort Retention',
      submenuId: 'lean-demand-generation',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Early Customers Active at Month 6 ÷ Total Initial Paid Cohort) × 100',
      calculationInputs: '(18 ÷ 20) × 100 = 90%'
    },
    {
      name: 'Product-Market Fit Survey Score',
      submenuId: 'lean-demand-generation',
      illustrativeValue: '50%',
      unit: 'Percentage (%)',
      formula: '(Users Selecting "Very Disappointed" Without Product ÷ Total Surveyed) × 100',
      calculationInputs: '(25 ÷ 50) × 100 = 50%'
    },
    {
      name: 'Early Onboarding Activation',
      submenuId: 'lean-demand-generation',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(New Accounts Reaching Core Workflow Within 14 Days ÷ Total New Accounts) × 100',
      calculationInputs: '(17 ÷ 20) × 100 = 85%'
    }
  ],
  'ai-assisted-prospecting': [
    {
      name: 'CRM Hygiene & Tracking Readiness',
      submenuId: 'ai-assisted-prospecting',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Active Opportunities With Complete Source & Stage Data ÷ Total Opportunities) × 100',
      calculationInputs: '(95 ÷ 100) × 100 = 95%'
    },
    {
      name: 'Founder Weekly Admin Saved',
      submenuId: 'ai-assisted-prospecting',
      illustrativeValue: '6 hours per week',
      unit: 'Hours per week',
      formula: 'Manual Pipeline Tracking Hours − Automated RevOps Hours',
      calculationInputs: '8 hours − 2 hours = 6 hours'
    },
    {
      name: 'Lead Response Time',
      submenuId: 'ai-assisted-prospecting',
      illustrativeValue: '8 minutes',
      unit: 'Minutes',
      formula: 'Total Minutes from Inbound Request to Automated Routing ÷ Inbound Leads',
      calculationInputs: '400 minutes ÷ 50 leads = 8 minutes'
    }
  ],
  'lead-qualification-conversion': [
    {
      name: 'Category Share of Search Intent',
      submenuId: 'lead-qualification-conversion',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '(Inbound Organic & Direct Category Inquiries ÷ Total Qualified Inquiries) × 100',
      calculationInputs: '(56 ÷ 200) × 100 = 28%'
    },
    {
      name: 'Uncontested Deal Win Rate',
      submenuId: 'lead-qualification-conversion',
      illustrativeValue: '45%',
      unit: 'Percentage (%)',
      formula: '(Deals Won Without Legacy RFP Competition ÷ Total Qualified Deals) × 100',
      calculationInputs: '(18 ÷ 40) × 100 = 45%'
    },
    {
      name: 'Analyst & Peer Mention Growth',
      submenuId: 'lead-qualification-conversion',
      illustrativeValue: '2.5x',
      unit: 'Ratio',
      formula: 'Current Quarter Verified Market Mentions ÷ Baseline Quarter Mentions',
      calculationInputs: '50 ÷ 20 = 2.5x'
    }
  ],
  'pricing-monetization-validation': [
    {
      name: 'CAC Payback Period',
      submenuId: 'pricing-monetization-validation',
      illustrativeValue: '9 months',
      unit: 'Months',
      formula: 'Fully Loaded Startup CAC ÷ (Monthly Recurring Revenue × Gross Margin %)',
      calculationInputs: '$14,400 ÷ ($2,000 × 80%) = 9 months'
    },
    {
      name: 'Net New ARR Growth Rate',
      submenuId: 'pricing-monetization-validation',
      illustrativeValue: '150%',
      unit: 'Percentage (%)',
      formula: '((Current Year ARR − Prior Year ARR) ÷ Prior Year ARR) × 100',
      calculationInputs: '(($2,500,000 − $1,000,000) ÷ $1,000,000) × 100 = 150%'
    },
    {
      name: 'LTV-to-CAC Multiple',
      submenuId: 'pricing-monetization-validation',
      illustrativeValue: '4.5x',
      unit: 'Ratio',
      formula: 'Customer Lifetime Value ÷ Fully Loaded Acquisition Cost',
      calculationInputs: '$64,800 ÷ $14,400 = 4.5x'
    }
  ],
  'cac-ltv-runway-analytics': [
    {
      name: 'Wedge-to-Enterprise Expansion',
      submenuId: 'cac-ltv-runway-analytics',
      illustrativeValue: '3.0x',
      unit: 'Ratio',
      formula: 'Year-2 Expanded Account ACV ÷ Initial Wedge Entry ACV',
      calculationInputs: '$45,000 ÷ $15,000 = 3.0x'
    },
    {
      name: 'Competitive Wedge Win Rate',
      submenuId: 'cac-ltv-runway-analytics',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Wedge Evaluations Won Against Incumbents ÷ Total Wedge Evaluations) × 100',
      calculationInputs: '(21 ÷ 50) × 100 = 42%'
    },
    {
      name: 'Wedge Time-to-Deploy',
      submenuId: 'cac-ltv-runway-analytics',
      illustrativeValue: '14 days',
      unit: 'Days',
      formula: 'Average Days from Contract Sign to Live Wedge Value',
      calculationInputs: '280 days ÷ 20 deployments = 14 days'
    }
  ],
  'repeatable-revenue-engine-design': [
    {
      name: 'Audit Remediation Velocity',
      submenuId: 'repeatable-revenue-engine-design',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(High-Priority Funnel Gaps Resolved in 60 Days ÷ Total Identified Gaps) × 100',
      calculationInputs: '(17 ÷ 20) × 100 = 85%'
    },
    {
      name: 'Runway Extension via Efficiency',
      submenuId: 'repeatable-revenue-engine-design',
      illustrativeValue: '4 months',
      unit: 'Months',
      formula: 'Post-Optimization Cash Runway − Pre-Optimization Cash Runway',
      calculationInputs: '20 months − 16 months = 4 months'
    },
    {
      name: 'Funnel Conversion Readiness',
      submenuId: 'repeatable-revenue-engine-design',
      illustrativeValue: '30%',
      unit: 'Percentage (%)',
      formula: '(Closed-Won Startup Deals ÷ Qualified Discovery Opportunities) × 100',
      calculationInputs: '(15 ÷ 50) × 100 = 30%'
    }
  ],

  // ── SAAS & RECURRING-REVENUE BUSINESSES (10) ──
  'saas-icp-prioritization': [
    {
      name: 'Net New ARR Compounding Rate',
      submenuId: 'saas-icp-prioritization',
      illustrativeValue: '45%',
      unit: 'Percentage (%)',
      formula: '((Ending ARR − Beginning ARR) ÷ Beginning ARR) × 100',
      calculationInputs: '(($14,500,000 − $10,000,000) ÷ $10,000,000) × 100 = 45%'
    },
    {
      name: 'SaaS Quick Ratio',
      submenuId: 'saas-icp-prioritization',
      illustrativeValue: '4.2',
      unit: 'Ratio',
      formula: '(New ARR + Expansion ARR) ÷ (Churned ARR + Contraction ARR)',
      calculationInputs: '($3,200,000 + $1,840,000) ÷ ($800,000 + $400,000) = 4.2'
    },
    {
      name: 'Cohort ARR Expansion',
      submenuId: 'saas-icp-prioritization',
      illustrativeValue: '125%',
      unit: 'Percentage (%)',
      formula: '(Year-2 Cohort ARR ÷ Year-1 Initial Cohort ARR) × 100',
      calculationInputs: '($2,500,000 ÷ $2,000,000) × 100 = 125%'
    }
  ],
  'plg-slg-alignment': [
    {
      name: 'Net Revenue Retention (NRR)',
      submenuId: 'plg-slg-alignment',
      illustrativeValue: '116%',
      unit: 'Percentage (%)',
      formula: '((Starting ARR + Expansion ARR − Contraction − Churn) ÷ Starting ARR) × 100',
      calculationInputs: '(($10,000,000 + $2,300,000 − $300,000 − $400,000) ÷ $10,000,000) × 100 = 116%'
    },
    {
      name: 'Gross Revenue Retention (GRR)',
      submenuId: 'plg-slg-alignment',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '((Starting ARR − Contraction ARR − Churned ARR) ÷ Starting ARR) × 100',
      calculationInputs: '(($10,000,000 − $300,000 − $400,000) ÷ $10,000,000) × 100 = 93%'
    },
    {
      name: 'Expansion Share of New ARR',
      submenuId: 'plg-slg-alignment',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Expansion ARR Added ÷ Total New + Expansion ARR Added) × 100',
      calculationInputs: '($2,100,000 ÷ $5,000,000) × 100 = 42%'
    }
  ],
  'subscription-demand-generation': [
    {
      name: 'Product-Qualified Lead (PQL) Rate',
      submenuId: 'subscription-demand-generation',
      illustrativeValue: '22%',
      unit: 'Percentage (%)',
      formula: '(Self-Serve Signups Reaching PQL Threshold ÷ Total Free/Trial Signups) × 100',
      calculationInputs: '(440 ÷ 2,000) × 100 = 22%'
    },
    {
      name: 'PQL-to-Paid Conversion Rate',
      submenuId: 'subscription-demand-generation',
      illustrativeValue: '30%',
      unit: 'Percentage (%)',
      formula: '(PQL Accounts Upgrading to Paid Plan ÷ Total PQL Accounts) × 100',
      calculationInputs: '(132 ÷ 440) × 100 = 30%'
    },
    {
      name: 'Viral Team Seat Expansion',
      submenuId: 'subscription-demand-generation',
      illustrativeValue: '1.8x',
      unit: 'Ratio',
      formula: 'Month-6 Active Seats per Workspace ÷ Day-1 Initial Seats',
      calculationInputs: '9 seats ÷ 5 seats = 1.8x'
    }
  ],
  'trial-to-paid-conversion-intelligence': [
    {
      name: 'Tier Upgrade Rate',
      submenuId: 'trial-to-paid-conversion-intelligence',
      illustrativeValue: '26%',
      unit: 'Percentage (%)',
      formula: '(Accounts Upgrading to Enterprise/Pro Tier ÷ Total Renewal Accounts) × 100',
      calculationInputs: '(52 ÷ 200) × 100 = 26%'
    },
    {
      name: 'ARPA Expansion Lift',
      submenuId: 'trial-to-paid-conversion-intelligence',
      illustrativeValue: '20%',
      unit: 'Percentage (%)',
      formula: '((Re-Packaged ARPA − Legacy ARPA) ÷ Legacy ARPA) × 100',
      calculationInputs: '(($1,800 − $1,500) ÷ $1,500) × 100 = 20%'
    },
    {
      name: 'Multi-Module Attach Rate',
      submenuId: 'trial-to-paid-conversion-intelligence',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Customers Licensing 2+ SaaS Modules ÷ Total Paying Customers) × 100',
      calculationInputs: '(120 ÷ 300) × 100 = 40%'
    }
  ],
  'sales-assisted-conversion-optimization': [
    {
      name: 'Early Churn Prediction Accuracy',
      submenuId: 'sales-assisted-conversion-optimization',
      illustrativeValue: '86%',
      unit: 'Percentage (%)',
      formula: '(Churned Accounts Flagged ≥ 60 Days Before Renewal ÷ Total Churned Accounts) × 100',
      calculationInputs: '(43 ÷ 50) × 100 = 86%'
    },
    {
      name: 'At-Risk Renewal Save Rate',
      submenuId: 'sales-assisted-conversion-optimization',
      illustrativeValue: '62%',
      unit: 'Percentage (%)',
      formula: '(Flagged At-Risk SaaS Accounts Retained ÷ Total Flagged Accounts) × 100',
      calculationInputs: '(31 ÷ 50) × 100 = 62%'
    },
    {
      name: 'Annual Logo Churn Rate',
      submenuId: 'sales-assisted-conversion-optimization',
      illustrativeValue: '6%',
      unit: 'Percentage (%)',
      formula: '(Churned Customer Logos ÷ Starting Customer Logos) × 100',
      calculationInputs: '(18 ÷ 300) × 100 = 6%'
    }
  ],
  'onboarding-time-to-value': [
    {
      name: 'Telemetry Event Coverage',
      submenuId: 'onboarding-time-to-value',
      illustrativeValue: '98%',
      unit: 'Percentage (%)',
      formula: '(Customer Accounts With Live Product + Billing + CRM Sync ÷ Total Accounts) × 100',
      calculationInputs: '(294 ÷ 300) × 100 = 98%'
    },
    {
      name: 'Time to Value (TTV)',
      submenuId: 'onboarding-time-to-value',
      illustrativeValue: '12 days',
      unit: 'Days',
      formula: 'Average Days from Signup/Contract to First Core Product Milestone',
      calculationInputs: '600 days ÷ 50 accounts = 12 days'
    },
    {
      name: 'Data Latency Across Systems',
      submenuId: 'onboarding-time-to-value',
      illustrativeValue: '15 minutes',
      unit: 'Minutes',
      formula: 'Mean Minutes Between Product Usage Event and CRM Health Update',
      calculationInputs: '150 minutes ÷ 10 sync windows = 15 minutes'
    }
  ],
  'product-adoption-customer-health': [
    {
      name: 'Enterprise ACV Share of ARR',
      submenuId: 'product-adoption-customer-health',
      illustrativeValue: '48%',
      unit: 'Percentage (%)',
      formula: '(Enterprise Tier ARR ÷ Total SaaS ARR) × 100',
      calculationInputs: '($9,600,000 ÷ $20,000,000) × 100 = 48%'
    },
    {
      name: 'Self-Serve-to-Enterprise Graduation',
      submenuId: 'product-adoption-customer-health',
      illustrativeValue: '15%',
      unit: 'Percentage (%)',
      formula: '(Mid-Tier Workspaces Converting to Enterprise MSA ÷ Eligible Workspaces) × 100',
      calculationInputs: '(15 ÷ 100) × 100 = 15%'
    },
    {
      name: 'Enterprise Sales Win Rate',
      submenuId: 'product-adoption-customer-health',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '(Enterprise SaaS Opportunities Closed-Won ÷ Total Enterprise Opportunities) × 100',
      calculationInputs: '(14 ÷ 50) × 100 = 28%'
    }
  ],
  'churn-prevention-renewal-intelligence': [
    {
      name: 'CAC Payback Period',
      submenuId: 'churn-prevention-renewal-intelligence',
      illustrativeValue: '10 months',
      unit: 'Months',
      formula: 'Fully Loaded SaaS CAC ÷ (Average Monthly ARPA × Gross Margin %)',
      calculationInputs: '$16,000 ÷ ($2,000 × 80%) = 10 months'
    },
    {
      name: 'LTV-to-CAC Ratio',
      submenuId: 'churn-prevention-renewal-intelligence',
      illustrativeValue: '5.0x',
      unit: 'Ratio',
      formula: 'SaaS Customer Lifetime Value ÷ Fully Loaded CAC',
      calculationInputs: '$80,000 ÷ $16,000 = 5.0x'
    },
    {
      name: 'Sales & Marketing Efficiency',
      submenuId: 'churn-prevention-renewal-intelligence',
      illustrativeValue: '1.25',
      unit: 'Ratio',
      formula: '(Quarter Net New ARR × 4) ÷ Prior Quarter Sales & Marketing Spend',
      calculationInputs: '($1,250,000 × 4) ÷ $4,000,000 = 1.25'
    }
  ],
  'expansion-upsell-cross-sell': [
    {
      name: 'Competitive Displacement Win Rate',
      submenuId: 'expansion-upsell-cross-sell',
      illustrativeValue: '44%',
      unit: 'Percentage (%)',
      formula: '(Competitor Migration Deals Won ÷ Total Displacement Evaluations) × 100',
      calculationInputs: '(22 ÷ 50) × 100 = 44%'
    },
    {
      name: 'Migration Onboarding Speed',
      submenuId: 'expansion-upsell-cross-sell',
      illustrativeValue: '14 days',
      unit: 'Days',
      formula: 'Average Days to Migrate Historical Data from Legacy SaaS Competitor',
      calculationInputs: '280 days ÷ 20 migrations = 14 days'
    },
    {
      name: 'Switch-Cohort 12-Month Retention',
      submenuId: 'expansion-upsell-cross-sell',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Displaced Accounts Renewing at Month 12 ÷ Total Displaced Accounts) × 100',
      calculationInputs: '(19 ÷ 20) × 100 = 95%'
    }
  ],
  'arr-mrr-retention-analytics': [
    {
      name: 'Rule of 40 Score',
      submenuId: 'arr-mrr-retention-analytics',
      illustrativeValue: '46%',
      unit: 'Percentage (%)',
      formula: 'Annual ARR Growth Rate % + Free Cash Flow Margin %',
      calculationInputs: '34% + 12% = 46%'
    },
    {
      name: 'Free Cash Flow Margin',
      submenuId: 'arr-mrr-retention-analytics',
      illustrativeValue: '12%',
      unit: 'Percentage (%)',
      formula: '(Operating Cash Flow − Capital Expenditures) ÷ Total Revenue × 100',
      calculationInputs: '($2,400,000 ÷ $20,000,000) × 100 = 12%'
    },
    {
      name: 'SaaS Gross Margin',
      submenuId: 'arr-mrr-retention-analytics',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '((Subscription Revenue − Hosting & Support COGS) ÷ Subscription Revenue) × 100',
      calculationInputs: '(($20,000,000 − $4,000,000) ÷ $20,000,000) × 100 = 80%'
    }
  ]
};
