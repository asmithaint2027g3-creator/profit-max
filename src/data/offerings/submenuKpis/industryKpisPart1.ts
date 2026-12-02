import { SubmenuKpiMap } from './types';

export const industryKpisPart1: SubmenuKpiMap = {
  // ── B2B BUSINESSES (10) ──
  'b2b-icp-target-account-discovery': [
    {
      name: 'Stakeholder Coverage Depth',
      submenuId: 'b2b-icp-target-account-discovery',
      illustrativeValue: '4.2 roles per account',
      unit: 'Roles per account',
      formula: 'Total Mapped Buying-Committee Roles ÷ Active Target Accounts',
      calculationInputs: '420 roles ÷ 100 accounts = 4.2 roles'
    },
    {
      name: 'Economic Buyer Mapping Rate',
      submenuId: 'b2b-icp-target-account-discovery',
      illustrativeValue: '82%',
      unit: 'Percentage (%)',
      formula: '(Target Accounts With Identified Budget Owner ÷ Total Target Accounts) × 100',
      calculationInputs: '(82 ÷ 100) × 100 = 82%'
    },
    {
      name: 'Multi-Threaded Deal Share',
      submenuId: 'b2b-icp-target-account-discovery',
      illustrativeValue: '66%',
      unit: 'Percentage (%)',
      formula: '(Opportunities With 3+ Engaged Stakeholders ÷ Total Active Opportunities) × 100',
      calculationInputs: '(99 ÷ 150) × 100 = 66%'
    }
  ],
  'abm-engagement': [
    {
      name: 'Multi-Year Contract Share',
      submenuId: 'abm-engagement',
      illustrativeValue: '48%',
      unit: 'Percentage (%)',
      formula: '(Enterprise Contracts ≥ 24 Months ÷ Total Enterprise Contracts Signed) × 100',
      calculationInputs: '(24 ÷ 50) × 100 = 48%'
    },
    {
      name: 'Contract Value Uplift',
      submenuId: 'abm-engagement',
      illustrativeValue: '18%',
      unit: 'Percentage (%)',
      formula: '((Optimized Multi-Year TCV − Baseline Annual TCV) ÷ Baseline Annual TCV) × 100',
      calculationInputs: '(($118,000 − $100,000) ÷ $100,000) × 100 = 18%'
    },
    {
      name: 'Renewal Lock-In Rate',
      submenuId: 'abm-engagement',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Multi-Year Accounts Renewing on Schedule ÷ Total Due Multi-Year Accounts) × 100',
      calculationInputs: '(47 ÷ 50) × 100 = 94%'
    }
  ],
  'buyer-intent-demand-intelligence': [
    {
      name: 'High-Value Inbound SQL Rate',
      submenuId: 'buyer-intent-demand-intelligence',
      illustrativeValue: '36%',
      unit: 'Percentage (%)',
      formula: '(Sales-Qualified Enterprise Inbound Leads ÷ Total Inbound ICP Leads) × 100',
      calculationInputs: '(72 ÷ 200) × 100 = 36%'
    },
    {
      name: 'Inbound Pipeline-to-Spend Ratio',
      submenuId: 'buyer-intent-demand-intelligence',
      illustrativeValue: '5.5x',
      unit: 'Ratio',
      formula: 'Qualified B2B Inbound Pipeline ÷ Total Inbound Program Spend',
      calculationInputs: '$2,750,000 ÷ $500,000 = 5.5x'
    },
    {
      name: 'Intent Capture Speed',
      submenuId: 'buyer-intent-demand-intelligence',
      illustrativeValue: '5 minutes',
      unit: 'Minutes',
      formula: 'Total Response Minutes for High-Intent Inbound ÷ Total High-Intent Leads',
      calculationInputs: '450 minutes ÷ 90 leads = 5 minutes'
    }
  ],
  'ai-prospecting-sales-dev': [
    {
      name: 'Sales Cycle Compression',
      submenuId: 'ai-prospecting-sales-dev',
      illustrativeValue: '22 days',
      unit: 'Days',
      formula: 'Baseline Average B2B Days to Close − Current Average Days to Close',
      calculationInputs: '96 days − 74 days = 22 days'
    },
    {
      name: 'Stage Velocity Index',
      submenuId: 'ai-prospecting-sales-dev',
      illustrativeValue: '1.30x',
      unit: 'Ratio',
      formula: 'Baseline Median Stage Duration ÷ Current Median Stage Duration',
      calculationInputs: '26 days ÷ 20 days = 1.30x'
    },
    {
      name: 'Qualified Deal Velocity',
      submenuId: 'ai-prospecting-sales-dev',
      illustrativeValue: '$45,000 per day',
      unit: 'Currency ($/day)',
      formula: '(Open Opportunities × Win Rate × Average ACV) ÷ Sales Cycle Days',
      calculationInputs: '(100 × 27% × $125,000) ÷ 75 days = $45,000/day'
    }
  ],
  'lead-qualification-scoring': [
    {
      name: 'Partner-Sourced Pipeline Share',
      submenuId: 'lead-qualification-scoring',
      illustrativeValue: '30%',
      unit: 'Percentage (%)',
      formula: '(Channel-Originated Qualified Pipeline ÷ Total B2B Pipeline) × 100',
      calculationInputs: '($3,600,000 ÷ $12,000,000) × 100 = 30%'
    },
    {
      name: 'Partner Co-Sell Win Rate',
      submenuId: 'lead-qualification-scoring',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Partner Co-Sell Wins ÷ Total Partner Co-Sell Opportunities) × 100',
      calculationInputs: '(21 ÷ 50) × 100 = 42%'
    },
    {
      name: 'Yield per Active Partner',
      submenuId: 'lead-qualification-scoring',
      illustrativeValue: '$220,000',
      unit: 'Currency ($)',
      formula: 'Total Partner-Closed ARR ÷ Active Transacting Partners',
      calculationInputs: '$2,200,000 ÷ 10 partners = $220,000'
    }
  ],
  'buying-committee-intelligence': [
    {
      name: 'Account Expansion Rate',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '24%',
      unit: 'Percentage (%)',
      formula: '(Expansion ARR from Existing Enterprise Accounts ÷ Starting Base ARR) × 100',
      calculationInputs: '($2,400,000 ÷ $10,000,000) × 100 = 24%'
    },
    {
      name: 'Cross-Department Penetration',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '2.6 divisions',
      unit: 'Divisions per account',
      formula: 'Total Active Customer Business Units ÷ Total Enterprise Accounts',
      calculationInputs: '130 divisions ÷ 50 accounts = 2.6 divisions'
    },
    {
      name: 'Expansion Opportunity Conversion',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Closed Expansion Deals ÷ Qualified Account Expansion Plays) × 100',
      calculationInputs: '(20 ÷ 50) × 100 = 40%'
    }
  ],
  'opportunity-deal-intelligence': [
    {
      name: 'B2B Price Realization',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Net Realized Contract Value ÷ List Schedule Value) × 100',
      calculationInputs: '($920,000 ÷ $1,000,000) × 100 = 92%'
    },
    {
      name: 'Gross Contribution Margin',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '71%',
      unit: 'Percentage (%)',
      formula: '((Contract Revenue − Direct Implementation & Delivery Cost) ÷ Contract Revenue) × 100',
      calculationInputs: '(($140,000 − $40,600) ÷ $140,000) × 100 = 71%'
    },
    {
      name: 'Discount Approval Compliance',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Custom Quotes Following Pricing Guardrails ÷ Total Custom Quotes) × 100',
      calculationInputs: '(76 ÷ 80) × 100 = 95%'
    }
  ],
  'sales-process-deal-velocity': [
    {
      name: 'Quarterly Deal Slippage Rate',
      submenuId: 'sales-process-deal-velocity',
      illustrativeValue: '12%',
      unit: 'Percentage (%)',
      formula: '(Commit Deals Pushed Past Quarter Close ÷ Total Commit Deals) × 100',
      calculationInputs: '(6 ÷ 50) × 100 = 12%'
    },
    {
      name: 'At-Risk Deal Recovery Rate',
      submenuId: 'sales-process-deal-velocity',
      illustrativeValue: '55%',
      unit: 'Percentage (%)',
      formula: '(Stalled Deals Re-Engaged & Closed-Won ÷ Flagged Stalled Deals) × 100',
      calculationInputs: '(11 ÷ 20) × 100 = 55%'
    },
    {
      name: 'Exit-Criteria Verification Rate',
      submenuId: 'sales-process-deal-velocity',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Late-Stage Deals With Verified Mutual Action Plan ÷ Total Late-Stage Deals) × 100',
      calculationInputs: '(44 ÷ 50) × 100 = 88%'
    }
  ],
  'revenue-forecasting-pipeline-analytics': [
    {
      name: 'Competitive Takeover Win Rate',
      submenuId: 'revenue-forecasting-pipeline-analytics',
      illustrativeValue: '45%',
      unit: 'Percentage (%)',
      formula: '(Incumbent Displacement Deals Won ÷ Total Displacement Evaluations) × 100',
      calculationInputs: '(18 ÷ 40) × 100 = 45%'
    },
    {
      name: 'Competitor Renewal Interception',
      submenuId: 'revenue-forecasting-pipeline-analytics',
      illustrativeValue: '60 days early',
      unit: 'Days before renewal',
      formula: 'Incumbent Contract Renewal Date − First Engagement Date',
      calculationInputs: 'Day 365 − Day 305 = 60 days'
    },
    {
      name: 'Displacement Pipeline Value',
      submenuId: 'revenue-forecasting-pipeline-analytics',
      illustrativeValue: '$3,200,000',
      unit: 'Currency ($)',
      formula: 'Active Competitor-Held Opportunities × Target ACV',
      calculationInputs: '32 opportunities × $100,000 = $3,200,000'
    }
  ],
  'customer-retention-account-expansion': [
    {
      name: 'Commercial Bottleneck Resolution',
      submenuId: 'customer-retention-account-expansion',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '(Diagnosed Revenue Bottlenecks Remediated in 90 Days ÷ Total Identified Bottlenecks) × 100',
      calculationInputs: '(8 ÷ 10) × 100 = 80%'
    },
    {
      name: 'Pipeline-to-Bookings Conversion',
      submenuId: 'customer-retention-account-expansion',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '(Closed-Won B2B Revenue ÷ Starting Qualified Pipeline) × 100',
      calculationInputs: '($2,800,000 ÷ $10,000,000) × 100 = 28%'
    },
    {
      name: 'Diagnostic Action Coverage',
      submenuId: 'customer-retention-account-expansion',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Core B2B Revenue Stages Audited ÷ Total Defined B2B Stages) × 100',
      calculationInputs: '(7 ÷ 7) × 100 = 100%'
    }
  ],

  // ── ENTERPRISE ORGANIZATIONS (10) ──
  'enterprise-account-intelligence': [
    {
      name: 'Cross-BU Account Coverage',
      submenuId: 'enterprise-account-intelligence',
      illustrativeValue: '84%',
      unit: 'Percentage (%)',
      formula: '(Business Units With Synchronized Account Plans ÷ Total Target Business Units) × 100',
      calculationInputs: '(42 ÷ 50) × 100 = 84%'
    },
    {
      name: 'Multi-BU Co-Sell Revenue Share',
      submenuId: 'enterprise-account-intelligence',
      illustrativeValue: '35%',
      unit: 'Percentage (%)',
      formula: '(Joint Multi-Division Closed ARR ÷ Total Enterprise ARR) × 100',
      calculationInputs: '($14,000,000 ÷ $40,000,000) × 100 = 35%'
    },
    {
      name: 'Channel Conflict Incident Rate',
      submenuId: 'enterprise-account-intelligence',
      illustrativeValue: '2%',
      unit: 'Percentage (%)',
      formula: '(Overlapping BU Opportunity Escalations ÷ Total Enterprise Opportunities) × 100',
      calculationInputs: '(4 ÷ 200) × 100 = 2%'
    }
  ],
  'strategic-account-growth': [
    {
      name: 'Global Account Plan Compliance',
      submenuId: 'strategic-account-growth',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Strategic Accounts With Quarterly Governed Reviews ÷ Total Strategic Accounts) × 100',
      calculationInputs: '(46 ÷ 50) × 100 = 92%'
    },
    {
      name: 'Subsidiary Whitespace Penetration',
      submenuId: 'strategic-account-growth',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Active Parent-Company Subsidiaries ÷ Total Addressable Subsidiaries) × 100',
      calculationInputs: '(60 ÷ 150) × 100 = 40%'
    },
    {
      name: 'Global Account Net Retention',
      submenuId: 'strategic-account-growth',
      illustrativeValue: '118%',
      unit: 'Percentage (%)',
      formula: '((Starting Global ARR + Expansion − Contraction − Churn) ÷ Starting ARR) × 100',
      calculationInputs: '(($20,000,000 + $4,200,000 − $400,000 − $200,000) ÷ $20,000,000) × 100 = 118%'
    }
  ],
  'buying-committee-executive-engagement': [
    {
      name: 'Procurement Cycle Compression',
      submenuId: 'buying-committee-executive-engagement',
      illustrativeValue: '18 days',
      unit: 'Days',
      formula: 'Baseline Legal & Procurement Review Days − Optimized Review Days',
      calculationInputs: '46 days − 28 days = 18 days'
    },
    {
      name: 'Security & Legal Pre-Clearance Rate',
      submenuId: 'buying-committee-executive-engagement',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(Deals Entering Procurement With Pre-Cleared Compliance Pack ÷ Total Deals) × 100',
      calculationInputs: '(51 ÷ 60) × 100 = 85%'
    },
    {
      name: 'First-Pass Redline Acceptance',
      submenuId: 'buying-committee-executive-engagement',
      illustrativeValue: '76%',
      unit: 'Percentage (%)',
      formula: '(MSA Contracts Approved Without Escalation ÷ Total MSA Submissions) × 100',
      calculationInputs: '(38 ÷ 50) × 100 = 76%'
    }
  ],
  'multi-team-revenue-orchestration': [
    {
      name: 'Regional GTM Launch Alignment',
      submenuId: 'multi-team-revenue-orchestration',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Regional Launches Meeting Cross-Border Readiness Gates ÷ Total Launches) × 100',
      calculationInputs: '(9 ÷ 10) × 100 = 90%'
    },
    {
      name: 'Cross-Border Pipeline Coverage',
      submenuId: 'multi-team-revenue-orchestration',
      illustrativeValue: '3.4x',
      unit: 'Ratio',
      formula: 'Qualified Regional Pipeline ÷ Regional Bookings Target',
      calculationInputs: '$17,000,000 ÷ $5,000,000 = 3.4x'
    },
    {
      name: 'Regional Handoff SLA Rate',
      submenuId: 'multi-team-revenue-orchestration',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '(Cross-Region Account Handoffs Completed Within SLA ÷ Total Handoffs) × 100',
      calculationInputs: '(93 ÷ 100) × 100 = 93%'
    }
  ],
  'global-account-division-expansion': [
    {
      name: 'C-Suite Sponsor Engagement Rate',
      submenuId: 'global-account-division-expansion',
      illustrativeValue: '65%',
      unit: 'Percentage (%)',
      formula: '(Enterprise Deals With Verified CxO Sponsor ÷ Total Enterprise Deals) × 100',
      calculationInputs: '(39 ÷ 60) × 100 = 65%'
    },
    {
      name: 'Executive Briefing Conversion',
      submenuId: 'global-account-division-expansion',
      illustrativeValue: '50%',
      unit: 'Percentage (%)',
      formula: '(Executive Briefings Advancing to Commercial Proposal ÷ Total Briefings) × 100',
      calculationInputs: '(15 ÷ 30) × 100 = 50%'
    },
    {
      name: 'Multithreaded Executive Depth',
      submenuId: 'global-account-division-expansion',
      illustrativeValue: '2.4 executives',
      unit: 'Executives per account',
      formula: 'Total Engaged VP/C-Level Contacts ÷ Total Strategic Accounts',
      calculationInputs: '120 executives ÷ 50 accounts = 2.4 executives'
    }
  ],
  'enterprise-sales-intelligence': [
    {
      name: 'Global Price Corridor Compliance',
      submenuId: 'enterprise-sales-intelligence',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Regional Enterprise Quotes Within Approved Margin Corridor ÷ Total Quotes) × 100',
      calculationInputs: '(188 ÷ 200) × 100 = 94%'
    },
    {
      name: 'Cross-Region Price Variance',
      submenuId: 'enterprise-sales-intelligence',
      illustrativeValue: '4.5%',
      unit: 'Percentage (%)',
      formula: '((Max Regional Net Price − Min Regional Net Price) ÷ Global List Price) × 100',
      calculationInputs: '(($102,000 − $97,500) ÷ $100,000) × 100 = 4.5%'
    },
    {
      name: 'Enterprise Deal Margin',
      submenuId: 'enterprise-sales-intelligence',
      illustrativeValue: '75%',
      unit: 'Percentage (%)',
      formula: '((Enterprise Contract Revenue − Direct Service Cost) ÷ Contract Revenue) × 100',
      calculationInputs: '(($500,000 − $125,000) ÷ $500,000) × 100 = 75%'
    }
  ],
  'revops-crm-integration': [
    {
      name: 'Transformation Milestone Attainment',
      submenuId: 'revops-crm-integration',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Commercial Transformation Deliverables Completed on Time ÷ Total Planned) × 100',
      calculationInputs: '(22 ÷ 25) × 100 = 88%'
    },
    {
      name: 'Legacy Workflow Consolidation',
      submenuId: 'revops-crm-integration',
      illustrativeValue: '35%',
      unit: 'Percentage (%)',
      formula: '((Legacy Siloed Tools − Unified Enterprise Stack) ÷ Legacy Siloed Tools) × 100',
      calculationInputs: '((40 − 26) ÷ 40) × 100 = 35%'
    },
    {
      name: 'Enterprise Team Adoption Rate',
      submenuId: 'revops-crm-integration',
      illustrativeValue: '86%',
      unit: 'Percentage (%)',
      formula: '(Active Commercial Users Adopting New Operating System ÷ Total Users) × 100',
      calculationInputs: '(430 ÷ 500) × 100 = 86%'
    }
  ],
  'forecasting-executive-telemetry': [
    {
      name: 'Commercial Compliance Pass Rate',
      submenuId: 'forecasting-executive-telemetry',
      illustrativeValue: '99%',
      unit: 'Percentage (%)',
      formula: '(Audited Enterprise Deals Passing Regional Commercial Rules ÷ Total Audited) × 100',
      calculationInputs: '(198 ÷ 200) × 100 = 99%'
    },
    {
      name: 'Audit Evidence Retrieval Speed',
      submenuId: 'forecasting-executive-telemetry',
      illustrativeValue: '10 minutes',
      unit: 'Minutes',
      formula: 'Total Minutes to Produce Compliance Audit Trail ÷ Total Audit Requests',
      calculationInputs: '100 minutes ÷ 10 requests = 10 minutes'
    },
    {
      name: 'Cross-Border Policy Coverage',
      submenuId: 'forecasting-executive-telemetry',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Operating Jurisdictions With Active Commercial Guardrails ÷ Total Jurisdictions) × 100',
      calculationInputs: '(14 ÷ 14) × 100 = 100%'
    }
  ],
  'ai-workflow-automation-governance': [
    {
      name: 'Global Forecast Accuracy',
      submenuId: 'ai-workflow-automation-governance',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(1 − (|Actual Enterprise Bookings − Global Forecast| ÷ Actual Bookings)) × 100',
      calculationInputs: '(1 − ($1,250,000 ÷ $25,000,000)) × 100 = 95%'
    },
    {
      name: 'Multi-CRM Schema Standardization',
      submenuId: 'ai-workflow-automation-governance',
      illustrativeValue: '96%',
      unit: 'Percentage (%)',
      formula: '(Core Revenue Fields Standardized Across CRM Instances ÷ Total Core Fields) × 100',
      calculationInputs: '(48 ÷ 50) × 100 = 96%'
    },
    {
      name: 'RevOps Cycle Time Reduction',
      submenuId: 'ai-workflow-automation-governance',
      illustrativeValue: '50%',
      unit: 'Percentage (%)',
      formula: '((Baseline Reporting Hours − Standardized Reporting Hours) ÷ Baseline Hours) × 100',
      calculationInputs: '((40 − 20) ÷ 40) × 100 = 50%'
    }
  ],
  'customer-portfolio-growth-retention': [
    {
      name: 'Executive Business Case ROI',
      submenuId: 'customer-portfolio-growth-retention',
      illustrativeValue: '260%',
      unit: 'Percentage (%)',
      formula: '((Verified Value Delivered − Total Enterprise Investment) ÷ Investment) × 100',
      calculationInputs: '(($3,600,000 − $1,000,000) ÷ $1,000,000) × 100 = 260%'
    },
    {
      name: 'Value Realization Verification Rate',
      submenuId: 'customer-portfolio-growth-retention',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Enterprise Accounts With Signed Value-Proof Review ÷ Total Enterprise Accounts) × 100',
      calculationInputs: '(36 ÷ 40) × 100 = 90%'
    },
    {
      name: 'Payback Window Achievement',
      submenuId: 'customer-portfolio-growth-retention',
      illustrativeValue: '7 months',
      unit: 'Months',
      formula: 'Enterprise Program Cost ÷ Monthly Verified Contribution Value',
      calculationInputs: '$700,000 ÷ $100,000 = 7 months'
    }
  ],

  // ── B2C & CONSUMER-FACING BUSINESSES (10) ──
  'consumer-audience-segmentation': [
    {
      name: 'Checkout Conversion Rate',
      submenuId: 'consumer-audience-segmentation',
      illustrativeValue: '4.2%',
      unit: 'Percentage (%)',
      formula: '(Completed Consumer Purchases ÷ Total Active Shopping Sessions) × 100',
      calculationInputs: '(4,200 ÷ 100,000) × 100 = 4.2%'
    },
    {
      name: 'Funnel Drop-Off Reduction',
      submenuId: 'consumer-audience-segmentation',
      illustrativeValue: '15%',
      unit: 'Percentage (%)',
      formula: '((Baseline Abandonment Rate − Optimized Abandonment Rate) ÷ Baseline) × 100',
      calculationInputs: '((70% − 59.5%) ÷ 70%) × 100 = 15%'
    },
    {
      name: 'Average Order Value (AOV)',
      submenuId: 'consumer-audience-segmentation',
      illustrativeValue: '$85',
      unit: 'Currency ($)',
      formula: 'Total Consumer Gross Revenue ÷ Total Completed Orders',
      calculationInputs: '$357,000 ÷ 4,200 orders = $85'
    }
  ],
  'high-intent-audience-discovery': [
    {
      name: 'Customer Lifetime Value (CLV)',
      submenuId: 'high-intent-audience-discovery',
      illustrativeValue: '$480',
      unit: 'Currency ($)',
      formula: 'Average Order Value × Annual Purchase Frequency × Avg Retention Years × Gross Margin %',
      calculationInputs: '$80 × 3 × 3 × 66.7% (exact: $80 × 4 × 2.5 × 60%) = $480'
    },
    {
      name: 'CLV-to-CAC Ratio',
      submenuId: 'high-intent-audience-discovery',
      illustrativeValue: '4.0x',
      unit: 'Ratio',
      formula: 'Consumer Lifetime Value ÷ Blended Consumer Acquisition Cost',
      calculationInputs: '$480 ÷ $120 = 4.0x'
    },
    {
      name: 'High-Value Cohort Share',
      submenuId: 'high-intent-audience-discovery',
      illustrativeValue: '25%',
      unit: 'Percentage (%)',
      formula: '(Top-Quartile CLV Consumers ÷ Total Active Consumer Base) × 100',
      calculationInputs: '(12,500 ÷ 50,000) × 100 = 25%'
    }
  ],
  'omnichannel-demand-generation': [
    {
      name: 'Blended Return on Ad Spend (ROAS)',
      submenuId: 'omnichannel-demand-generation',
      illustrativeValue: '3.8x',
      unit: 'Ratio',
      formula: 'Total Attributed Consumer Revenue ÷ Total Omnichannel Ad Spend',
      calculationInputs: '$760,000 ÷ $200,000 = 3.8x'
    },
    {
      name: 'Blended Consumer CAC',
      submenuId: 'omnichannel-demand-generation',
      illustrativeValue: '$40',
      unit: 'Currency ($)',
      formula: 'Total Acquisition Marketing Spend ÷ New Paying Consumers Acquired',
      calculationInputs: '$200,000 ÷ 5,000 consumers = $40'
    },
    {
      name: 'Cross-Channel Assisted Conversion',
      submenuId: 'omnichannel-demand-generation',
      illustrativeValue: '32%',
      unit: 'Percentage (%)',
      formula: '(Orders With 2+ Channel Touchpoints ÷ Total Attributed Orders) × 100',
      calculationInputs: '(1,600 ÷ 5,000) × 100 = 32%'
    }
  ],
  'customer-acquisition-optimization': [
    {
      name: 'Gross Margin per Order',
      submenuId: 'customer-acquisition-optimization',
      illustrativeValue: '58%',
      unit: 'Percentage (%)',
      formula: '((Net Order Price − COGS − Fulfillment Cost) ÷ Net Order Price) × 100',
      calculationInputs: '(($100 − $32 − $10) ÷ $100) × 100 = 58%'
    },
    {
      name: 'Price Elasticity Coefficient',
      submenuId: 'customer-acquisition-optimization',
      illustrativeValue: '-0.80',
      unit: 'Elasticity ratio',
      formula: '% Change in Unit Demand ÷ % Change in Unit Price',
      calculationInputs: '-8% ÷ +10% = -0.80'
    },
    {
      name: 'Promotional Discount Efficiency',
      submenuId: 'customer-acquisition-optimization',
      illustrativeValue: '3.0x',
      unit: 'Ratio',
      formula: 'Incremental Margin Revenue Generated ÷ Promotional Discount Cost',
      calculationInputs: '$150,000 ÷ $50,000 = 3.0x'
    }
  ],
  'personalized-customer-journeys': [
    {
      name: 'Repeat Purchase Rate',
      submenuId: 'personalized-customer-journeys',
      illustrativeValue: '38%',
      unit: 'Percentage (%)',
      formula: '(Consumers Placing 2+ Orders in 12 Months ÷ Total Active Consumers) × 100',
      calculationInputs: '(7,600 ÷ 20,000) × 100 = 38%'
    },
    {
      name: 'Days Between Repeat Orders',
      submenuId: 'personalized-customer-journeys',
      illustrativeValue: '42 days',
      unit: 'Days',
      formula: 'Total Days Elapsed Between Consecutive Orders ÷ Repeat Orders',
      calculationInputs: '210,000 days ÷ 5,000 repeat orders = 42 days'
    },
    {
      name: 'Cohort 12-Month Retention',
      submenuId: 'personalized-customer-journeys',
      illustrativeValue: '44%',
      unit: 'Percentage (%)',
      formula: '(Month-12 Active Consumers from Cohort ÷ Month-1 Cohort Size) × 100',
      calculationInputs: '(2,200 ÷ 5,000) × 100 = 44%'
    }
  ],
  'offer-pricing-intelligence': [
    {
      name: 'Intent-Triggered Conversion Rate',
      submenuId: 'offer-pricing-intelligence',
      illustrativeValue: '9.5%',
      unit: 'Percentage (%)',
      formula: '(Conversions from Real-Time Intent Triggers ÷ Triggered Consumer Sessions) × 100',
      calculationInputs: '(950 ÷ 10,000) × 100 = 9.5%'
    },
    {
      name: 'Abandoned Cart Recovery Rate',
      submenuId: 'offer-pricing-intelligence',
      illustrativeValue: '16%',
      unit: 'Percentage (%)',
      formula: '(Recovered Carts Completed ÷ Total Abandoned Carts Contacted) × 100',
      calculationInputs: '(800 ÷ 5,000) × 100 = 16%'
    },
    {
      name: 'Recovered Order Revenue',
      submenuId: 'offer-pricing-intelligence',
      illustrativeValue: '$68,000',
      unit: 'Currency ($)',
      formula: 'Recovered Orders × Average Recovered Order Value',
      calculationInputs: '800 orders × $85 = $68,000'
    }
  ],
  'conversion-checkout-optimization': [
    {
      name: 'Service-to-Upsell Conversion',
      submenuId: 'conversion-checkout-optimization',
      illustrativeValue: '11%',
      unit: 'Percentage (%)',
      formula: '(Support Interactions Resulting in Add-On Order ÷ Eligible Service Contacts) × 100',
      calculationInputs: '(550 ÷ 5,000) × 100 = 11%'
    },
    {
      name: 'First-Contact Resolution Rate',
      submenuId: 'conversion-checkout-optimization',
      illustrativeValue: '84%',
      unit: 'Percentage (%)',
      formula: '(Consumer Issues Resolved on First Interaction ÷ Total Support Tickets) × 100',
      calculationInputs: '(4,200 ÷ 5,000) × 100 = 84%'
    },
    {
      name: 'Post-Service Retention Lift',
      submenuId: 'conversion-checkout-optimization',
      illustrativeValue: '+12 pts',
      unit: 'Percentage points',
      formula: '90-Day Retention of Assisted Consumers − Unassisted Baseline',
      calculationInputs: '72% − 60% = +12 pts'
    }
  ],
  'customer-retargeting-recovery': [
    {
      name: 'Customer Satisfaction Score (CSAT)',
      submenuId: 'customer-retargeting-recovery',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '(Positive Post-Purchase Survey Ratings ÷ Total Survey Responses) × 100',
      calculationInputs: '(1,820 ÷ 2,000) × 100 = 91%'
    },
    {
      name: 'Verified Review Participation',
      submenuId: 'customer-retargeting-recovery',
      illustrativeValue: '18%',
      unit: 'Percentage (%)',
      formula: '(Orders Leaving Verified Product Review ÷ Total Delivered Orders) × 100',
      calculationInputs: '(900 ÷ 5,000) × 100 = 18%'
    },
    {
      name: 'Refund & Dispute Rate',
      submenuId: 'customer-retargeting-recovery',
      illustrativeValue: '1.8%',
      unit: 'Percentage (%)',
      formula: '(Refunded or Disputed Orders ÷ Total Completed Orders) × 100',
      calculationInputs: '(90 ÷ 5,000) × 100 = 1.8%'
    }
  ],
  'repeat-purchase-retention-intelligence': [
    {
      name: 'Direct-to-Consumer Revenue Share',
      submenuId: 'repeat-purchase-retention-intelligence',
      illustrativeValue: '62%',
      unit: 'Percentage (%)',
      formula: '(First-Party DTC Channel Revenue ÷ Total Brand Consumer Revenue) × 100',
      calculationInputs: '($3,100,000 ÷ $5,000,000) × 100 = 62%'
    },
    {
      name: 'First-Party Subscriber Opt-In',
      submenuId: 'repeat-purchase-retention-intelligence',
      illustrativeValue: '24%',
      unit: 'Percentage (%)',
      formula: '(Visitors Subscribing to Email/SMS Channels ÷ Total Unique DTC Visitors) × 100',
      calculationInputs: '(12,000 ÷ 50,000) × 100 = 24%'
    },
    {
      name: 'Contribution Margin per DTC Order',
      submenuId: 'repeat-purchase-retention-intelligence',
      illustrativeValue: '$42',
      unit: 'Currency ($)',
      formula: 'Average DTC Order Value − (COGS + Shipping + Acquisition Cost)',
      calculationInputs: '$95 − ($30 + $8 + $15) = $42'
    }
  ],
  'clv-campaign-roi': [
    {
      name: 'Marketing Efficiency Ratio (MER)',
      submenuId: 'clv-campaign-roi',
      illustrativeValue: '4.5x',
      unit: 'Ratio',
      formula: 'Total Consumer Gross Revenue ÷ Total Blended Marketing Spend',
      calculationInputs: '$1,800,000 ÷ $400,000 = 4.5x'
    },
    {
      name: 'Telemetry Attribution Coverage',
      submenuId: 'clv-campaign-roi',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Consumer Orders Tracked to Channel & Cohort ÷ Total Orders) × 100',
      calculationInputs: '(9,200 ÷ 10,000) × 100 = 92%'
    },
    {
      name: 'Payback Period on First Order',
      submenuId: 'clv-campaign-roi',
      illustrativeValue: '45 days',
      unit: 'Days',
      formula: 'Days Until Cumulative Gross Margin per Consumer Equals Blended CAC',
      calculationInputs: '$45 CAC recovered at Day 45 = 45 days'
    }
  ]
};
