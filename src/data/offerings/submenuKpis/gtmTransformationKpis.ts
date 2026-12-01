import { SubmenuKpiMap } from './types';

export const gtmTransformationKpis: SubmenuKpiMap = {
  'gtm-strategy-market-entry': [
    {
      name: 'Strategic Initiative Execution Rate',
      submenuId: 'gtm-strategy-market-entry',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(Completed GTM Strategic Milestones ÷ Total Planned Milestones) × 100',
      calculationInputs: '(34 ÷ 40) × 100 = 85%'
    },
    {
      name: 'New-Market Pipeline Velocity',
      submenuId: 'gtm-strategy-market-entry',
      illustrativeValue: '$1,500,000 per quarter',
      unit: 'Currency ($/quarter)',
      formula: 'Qualified New-Market Opportunities × Average Target ACV',
      calculationInputs: '30 opportunities × $50,000 = $1,500,000'
    },
    {
      name: 'Market-Entry Break-Even Window',
      submenuId: 'gtm-strategy-market-entry',
      illustrativeValue: '8 months',
      unit: 'Months',
      formula: 'Initial Entry Investment ÷ Monthly Net Contribution from New Segment',
      calculationInputs: '$400,000 ÷ $50,000 = 8 months'
    }
  ],
  'icp-segment-prioritization': [
    {
      name: 'Resource Alignment to Tier-1 ICP',
      submenuId: 'icp-segment-prioritization',
      illustrativeValue: '76%',
      unit: 'Percentage (%)',
      formula: '(GTM Budget & Headcount Deployed on Tier-1 ICP ÷ Total GTM Resources) × 100',
      calculationInputs: '($3,800,000 ÷ $5,000,000) × 100 = 76%'
    },
    {
      name: 'Priority Segment Win-Rate Premium',
      submenuId: 'icp-segment-prioritization',
      illustrativeValue: '+14 pts',
      unit: 'Percentage points',
      formula: 'Priority ICP Win Rate − Non-Priority Segment Win Rate',
      calculationInputs: '32% − 18% = +14 pts'
    },
    {
      name: 'Segment Contribution Margin',
      submenuId: 'icp-segment-prioritization',
      illustrativeValue: '64%',
      unit: 'Percentage (%)',
      formula: '((Segment Revenue − Segment Delivery & CAC Costs) ÷ Segment Revenue) × 100',
      calculationInputs: '(($5,000,000 − $1,800,000) ÷ $5,000,000) × 100 = 64%'
    }
  ],
  'positioning-value-proposition': [
    {
      name: 'Value-Led Deal Win Rate',
      submenuId: 'positioning-value-proposition',
      illustrativeValue: '34%',
      unit: 'Percentage (%)',
      formula: '(Deals Closed Without Price Discounting > 10% ÷ Total Qualified Deals) × 100',
      calculationInputs: '(34 ÷ 100) × 100 = 34%'
    },
    {
      name: 'Buyer Message Resonance Score',
      submenuId: 'positioning-value-proposition',
      illustrativeValue: '82%',
      unit: 'Percentage (%)',
      formula: '(Target Buyers Rating Value Proposition Relevant ÷ Total Buyers Tested) × 100',
      calculationInputs: '(82 ÷ 100) × 100 = 82%'
    },
    {
      name: 'Average Selling Price (ASP) Lift',
      submenuId: 'positioning-value-proposition',
      illustrativeValue: '20%',
      unit: 'Percentage (%)',
      formula: '((Repositioned ASP − Legacy ASP) ÷ Legacy ASP) × 100',
      calculationInputs: '(($60,000 − $50,000) ÷ $50,000) × 100 = 20%'
    }
  ],
  'messaging-architecture': [
    {
      name: 'Persona Playbook Adoption Rate',
      submenuId: 'messaging-architecture',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Active GTM Teams Using Standardized Persona Messaging ÷ Total GTM Teams) × 100',
      calculationInputs: '(22 ÷ 25) × 100 = 88%'
    },
    {
      name: 'Discovery-to-Demo Conversion',
      submenuId: 'messaging-architecture',
      illustrativeValue: '60%',
      unit: 'Percentage (%)',
      formula: '(Qualified Demos Completed ÷ Initial Discovery Calls) × 100',
      calculationInputs: '(120 ÷ 200) × 100 = 60%'
    },
    {
      name: 'Outbound Message Reply Lift',
      submenuId: 'messaging-architecture',
      illustrativeValue: '2.0x',
      unit: 'Ratio',
      formula: 'Role-Specific Messaging Reply Rate ÷ Generic Messaging Reply Rate',
      calculationInputs: '10% ÷ 5% = 2.0x'
    }
  ],
  'channel-partner-strategy': [
    {
      name: 'Partner-Sourced Revenue Share',
      submenuId: 'channel-partner-strategy',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '(Partner-Originated Closed ARR ÷ Total New ARR) × 100',
      calculationInputs: '($1,400,000 ÷ $5,000,000) × 100 = 28%'
    },
    {
      name: 'Active Partner Productivity',
      submenuId: 'channel-partner-strategy',
      illustrativeValue: '$175,000 per partner',
      unit: 'Currency ($)',
      formula: 'Total Partner-Sourced ARR ÷ Total Transacting Partners',
      calculationInputs: '$1,400,000 ÷ 8 partners = $175,000'
    },
    {
      name: 'Co-Sell Win Rate',
      submenuId: 'channel-partner-strategy',
      illustrativeValue: '40%',
      unit: 'Percentage (%)',
      formula: '(Partner Co-Sell Deals Won ÷ Total Partner Co-Sell Opportunities) × 100',
      calculationInputs: '(16 ÷ 40) × 100 = 40%'
    }
  ],
  'pricing-commercial-strategy': [
    {
      name: 'Gross Margin Improvement',
      submenuId: 'pricing-commercial-strategy',
      illustrativeValue: '+6 pts',
      unit: 'Percentage points',
      formula: 'Repriced Portfolio Gross Margin % − Legacy Gross Margin %',
      calculationInputs: '78% − 72% = +6 pts'
    },
    {
      name: 'Package Tier Upgrade Rate',
      submenuId: 'pricing-commercial-strategy',
      illustrativeValue: '24%',
      unit: 'Percentage (%)',
      formula: '(Customers Upgrading to Higher Commercial Tier ÷ Total Renewal Base) × 100',
      calculationInputs: '(24 ÷ 100) × 100 = 24%'
    },
    {
      name: 'Realized ACV Expansion',
      submenuId: 'pricing-commercial-strategy',
      illustrativeValue: '$12,000 per deal',
      unit: 'Currency ($)',
      formula: 'New Packaging Average ACV − Legacy Packaging Average ACV',
      calculationInputs: '$62,000 − $50,000 = $12,000'
    }
  ],
  'product-offer-launch-readiness': [
    {
      name: 'Launch Readiness Gate Score',
      submenuId: 'product-offer-launch-readiness',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Completed Cross-Functional Launch Criteria ÷ Total Readiness Criteria) × 100',
      calculationInputs: '(38 ÷ 40) × 100 = 95%'
    },
    {
      name: '90-Day Post-Launch Pipeline',
      submenuId: 'product-offer-launch-readiness',
      illustrativeValue: '$2,400,000',
      unit: 'Currency ($)',
      formula: 'Qualified New-Offer Opportunities in 90 Days × Target Offer ACV',
      calculationInputs: '48 opportunities × $50,000 = $2,400,000'
    },
    {
      name: 'Sales Team Certification Rate',
      submenuId: 'product-offer-launch-readiness',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Reps Certified on New Offer Pitch at Launch ÷ Total Quota-Carrying Reps) × 100',
      calculationInputs: '(46 ÷ 50) × 100 = 92%'
    }
  ],
  'gtm-workflow-orchestration': [
    {
      name: 'Cross-Team Workflow Cycle Time',
      submenuId: 'gtm-workflow-orchestration',
      illustrativeValue: '3 days',
      unit: 'Days',
      formula: 'Total Days from Campaign Launch to Sales Follow-Up Completion ÷ Launches',
      calculationInputs: '36 days ÷ 12 launches = 3 days'
    },
    {
      name: 'GTM System Sync Reliability',
      submenuId: 'gtm-workflow-orchestration',
      illustrativeValue: '99.5%',
      unit: 'Percentage (%)',
      formula: '(Successful Cross-Platform Data Syncs ÷ Total Scheduled Syncs) × 100',
      calculationInputs: '(1,990 ÷ 2,000) × 100 = 99.5%'
    },
    {
      name: 'Operational Handoff Friction Rate',
      submenuId: 'gtm-workflow-orchestration',
      illustrativeValue: '4%',
      unit: 'Percentage (%)',
      formula: '(Handoffs Requiring Manual Escalation ÷ Total GTM Handoffs) × 100',
      calculationInputs: '(20 ÷ 500) × 100 = 4%'
    }
  ],
  'international-expansion-planning': [
    {
      name: 'Regional CAC-to-ACV Ratio',
      submenuId: 'international-expansion-planning',
      illustrativeValue: '0.80',
      unit: 'Ratio',
      formula: 'New-Region Blended CAC ÷ New-Region Average ACV',
      calculationInputs: '$40,000 ÷ $50,000 = 0.80'
    },
    {
      name: 'Localized Pipeline Coverage',
      submenuId: 'international-expansion-planning',
      illustrativeValue: '3.0x',
      unit: 'Ratio',
      formula: 'Localized Regional Pipeline ÷ Regional Bookings Quota',
      calculationInputs: '$4,500,000 ÷ $1,500,000 = 3.0x'
    },
    {
      name: 'Compliance & Localization Readiness',
      submenuId: 'international-expansion-planning',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Completed Regional Legal, Tax & Language Checks ÷ Required Checks) × 100',
      calculationInputs: '(18 ÷ 18) × 100 = 100%'
    }
  ],
  'gtm-performance-governance': [
    {
      name: 'GTM Plan-to-Actual Attainment',
      submenuId: 'gtm-performance-governance',
      illustrativeValue: '104%',
      unit: 'Percentage (%)',
      formula: '(Actual Quarterly New ARR ÷ Operating Plan ARR Target) × 100',
      calculationInputs: '($5,200,000 ÷ $5,000,000) × 100 = 104%'
    },
    {
      name: 'GTM Burn Multiple',
      submenuId: 'gtm-performance-governance',
      illustrativeValue: '1.2x',
      unit: 'Ratio',
      formula: 'Net Cash Burned ÷ Net New ARR Added',
      calculationInputs: '$3,000,000 ÷ $2,500,000 = 1.2x'
    },
    {
      name: 'Quarterly Action Item Closure',
      submenuId: 'gtm-performance-governance',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Executive Review Actions Closed on Time ÷ Total Assigned Actions) × 100',
      calculationInputs: '(27 ÷ 30) × 100 = 90%'
    }
  ]
};
