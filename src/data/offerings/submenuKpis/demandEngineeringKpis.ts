import { SubmenuKpiMap } from './types';

export const demandEngineeringKpis: SubmenuKpiMap = {
  'icp-target-account-engineering': [
    {
      name: 'Target Account List Precision',
      submenuId: 'icp-target-account-engineering',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(Sales-Accepted Target Accounts ÷ Total Engineered Target Accounts) × 100',
      calculationInputs: '(340 ÷ 400) × 100 = 85%'
    },
    {
      name: 'Contact Data Reachability',
      submenuId: 'icp-target-account-engineering',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Verified Deliverable Decision-Maker Contacts ÷ Total Enriched Contacts) × 100',
      calculationInputs: '(1,104 ÷ 1,200) × 100 = 92%'
    },
    {
      name: 'Account Coverage Ratio',
      submenuId: 'icp-target-account-engineering',
      illustrativeValue: '3.6 contacts',
      unit: 'Contacts per account',
      formula: 'Verified Buying-Committee Contacts ÷ Total Target Accounts',
      calculationInputs: '1,440 ÷ 400 = 3.6 contacts'
    }
  ],
  'account-based-marketing': [
    {
      name: 'Target Account Engagement Rate',
      submenuId: 'account-based-marketing',
      illustrativeValue: '46%',
      unit: 'Percentage (%)',
      formula: '(ABM Accounts with Multi-Touch Engagement ÷ Total ABM Target Accounts) × 100',
      calculationInputs: '(115 ÷ 250) × 100 = 46%'
    },
    {
      name: 'ABM Pipeline Yield per Account',
      submenuId: 'account-based-marketing',
      illustrativeValue: '$18,000 per account',
      unit: 'Currency ($)',
      formula: 'Total ABM-Sourced Pipeline ÷ Total ABM Target Accounts',
      calculationInputs: '$4,500,000 ÷ 250 = $18,000'
    },
    {
      name: 'ABM Deal Size Multiplier',
      submenuId: 'account-based-marketing',
      illustrativeValue: '1.6x',
      unit: 'Ratio',
      formula: 'Average ABM Deal ACV ÷ Average Non-ABM Deal ACV',
      calculationInputs: '$64,000 ÷ $40,000 = 1.6x'
    }
  ],
  'demand-generation-architecture': [
    {
      name: 'Pipeline-to-Spend Ratio',
      submenuId: 'demand-generation-architecture',
      illustrativeValue: '6.0x',
      unit: 'Ratio',
      formula: 'Qualified Pipeline Generated ÷ Total Demand Program Spend',
      calculationInputs: '$3,000,000 ÷ $500,000 = 6.0x'
    },
    {
      name: 'Cost per Qualified Opportunity',
      submenuId: 'demand-generation-architecture',
      illustrativeValue: '$2,500',
      unit: 'Currency ($)',
      formula: 'Total Demand Program Spend ÷ Sales-Qualified Opportunities Created',
      calculationInputs: '$500,000 ÷ 200 = $2,500'
    },
    {
      name: 'Marketing-Sourced Pipeline Share',
      submenuId: 'demand-generation-architecture',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Marketing-Originated Pipeline ÷ Total New Pipeline) × 100',
      calculationInputs: '($4,200,000 ÷ $10,000,000) × 100 = 42%'
    }
  ],
  'campaign-content-journey-design': [
    {
      name: 'Stage-to-Stage Content Progression',
      submenuId: 'campaign-content-journey-design',
      illustrativeValue: '34%',
      unit: 'Percentage (%)',
      formula: '(Accounts Advancing to Next Buying Stage ÷ Accounts Entering Stage) × 100',
      calculationInputs: '(102 ÷ 300) × 100 = 34%'
    },
    {
      name: 'Campaign Asset Engagement Depth',
      submenuId: 'campaign-content-journey-design',
      illustrativeValue: '2.8 assets',
      unit: 'Assets per account',
      formula: 'Total Verified Content Interactions ÷ Engaged Accounts',
      calculationInputs: '840 ÷ 300 = 2.8 assets'
    },
    {
      name: 'Journey Conversion Rate',
      submenuId: 'campaign-content-journey-design',
      illustrativeValue: '14%',
      unit: 'Percentage (%)',
      formula: '(Accounts Requesting Commercial Evaluation ÷ Total Campaign Accounts) × 100',
      calculationInputs: '(42 ÷ 300) × 100 = 14%'
    }
  ],
  'ai-prospect-research': [
    {
      name: 'Research Time Saved per Account',
      submenuId: 'ai-prospect-research',
      illustrativeValue: '0.75 hours',
      unit: 'Hours',
      formula: 'Manual Research Time per Account − AI-Assisted Research Time',
      calculationInputs: '0.90 hours − 0.15 hours = 0.75 hours'
    },
    {
      name: 'Account Enrichment Completeness',
      submenuId: 'ai-prospect-research',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Populated Required Account Attributes ÷ Total Required Attributes) × 100',
      calculationInputs: '(1,880 ÷ 2,000) × 100 = 94%'
    },
    {
      name: 'Personalized Outbound Reply Rate',
      submenuId: 'ai-prospect-research',
      illustrativeValue: '12%',
      unit: 'Percentage (%)',
      formula: '(Positive Prospect Replies ÷ Researched Accounts Contacted) × 100',
      calculationInputs: '(48 ÷ 400) × 100 = 12%'
    }
  ],
  'buyer-intent-lead-scoring': [
    {
      name: 'High-Score Lead Acceptance Rate',
      submenuId: 'buyer-intent-lead-scoring',
      illustrativeValue: '76%',
      unit: 'Percentage (%)',
      formula: '(Sales-Accepted High-Intent Leads ÷ Total High-Score Leads Routed) × 100',
      calculationInputs: '(152 ÷ 200) × 100 = 76%'
    },
    {
      name: 'Scoring Lift Factor',
      submenuId: 'buyer-intent-lead-scoring',
      illustrativeValue: '2.5x',
      unit: 'Ratio',
      formula: 'Top-Tier Scored Lead Conversion Rate ÷ Unscored Lead Conversion Rate',
      calculationInputs: '25% ÷ 10% = 2.5x'
    },
    {
      name: 'False-Positive Lead Rate',
      submenuId: 'buyer-intent-lead-scoring',
      illustrativeValue: '11%',
      unit: 'Percentage (%)',
      formula: '(Disqualified High-Score Leads ÷ Total High-Score Leads) × 100',
      calculationInputs: '(22 ÷ 200) × 100 = 11%'
    }
  ],
  'lead-qualification-routing': [
    {
      name: 'Speed-to-Lead Response Time',
      submenuId: 'lead-qualification-routing',
      illustrativeValue: '4 minutes',
      unit: 'Minutes',
      formula: 'Total Lead Response Minutes ÷ Total Inbound Qualified Leads',
      calculationInputs: '600 minutes ÷ 150 leads = 4 minutes'
    },
    {
      name: 'Routing SLA Compliance',
      submenuId: 'lead-qualification-routing',
      illustrativeValue: '96%',
      unit: 'Percentage (%)',
      formula: '(Leads Routed Within SLA Target ÷ Total Qualified Leads) × 100',
      calculationInputs: '(240 ÷ 250) × 100 = 96%'
    },
    {
      name: 'MQL-to-SQL Conversion Rate',
      submenuId: 'lead-qualification-routing',
      illustrativeValue: '32%',
      unit: 'Percentage (%)',
      formula: '(Sales-Qualified Leads ÷ Marketing-Qualified Leads) × 100',
      calculationInputs: '(80 ÷ 250) × 100 = 32%'
    }
  ],
  'lead-nurture-orchestration': [
    {
      name: 'Recycled Lead Reactivation Rate',
      submenuId: 'lead-nurture-orchestration',
      illustrativeValue: '15%',
      unit: 'Percentage (%)',
      formula: '(Nurtured Leads Re-Entering Sales Pipeline ÷ Total Nurtured Leads) × 100',
      calculationInputs: '(60 ÷ 400) × 100 = 15%'
    },
    {
      name: 'Nurture Sequence Engagement Rate',
      submenuId: 'lead-nurture-orchestration',
      illustrativeValue: '29%',
      unit: 'Percentage (%)',
      formula: '(Leads Clicking or Replying in Nurture ÷ Active Nurture Leads) × 100',
      calculationInputs: '(116 ÷ 400) × 100 = 29%'
    },
    {
      name: 'Pipeline Recovery Value',
      submenuId: 'lead-nurture-orchestration',
      illustrativeValue: '$900,000',
      unit: 'Currency ($)',
      formula: 'Reactivated Opportunities × Average Opportunity Value',
      calculationInputs: '20 opportunities × $45,000 = $900,000'
    }
  ],
  'demand-experimentation': [
    {
      name: 'Experiment Win Rate',
      submenuId: 'demand-experimentation',
      illustrativeValue: '35%',
      unit: 'Percentage (%)',
      formula: '(Statistically Validated Winning Tests ÷ Total Completed Experiments) × 100',
      calculationInputs: '(7 ÷ 20) × 100 = 35%'
    },
    {
      name: 'Incremental CAC Reduction',
      submenuId: 'demand-experimentation',
      illustrativeValue: '18%',
      unit: 'Percentage (%)',
      formula: '((Baseline Channel CAC − Optimized Channel CAC) ÷ Baseline Channel CAC) × 100',
      calculationInputs: '(($2,200 − $1,804) ÷ $2,200) × 100 = 18%'
    },
    {
      name: 'Testing Velocity',
      submenuId: 'demand-experimentation',
      illustrativeValue: '5 experiments',
      unit: 'Experiments per month',
      formula: 'Total Completed Demand Experiments ÷ Observation Months',
      calculationInputs: '15 ÷ 3 = 5 experiments'
    }
  ],
  'pipeline-attribution-analytics': [
    {
      name: 'Multi-Touch Attribution Coverage',
      submenuId: 'pipeline-attribution-analytics',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Pipeline Dollars Linked to Tracked Touchpoints ÷ Total Pipeline) × 100',
      calculationInputs: '($4,400,000 ÷ $5,000,000) × 100 = 88%'
    },
    {
      name: 'Channel Return on Ad Spend (ROAS)',
      submenuId: 'pipeline-attribution-analytics',
      illustrativeValue: '4.2x',
      unit: 'Ratio',
      formula: 'Attributed Closed-Won Revenue ÷ Channel Media Spend',
      calculationInputs: '$840,000 ÷ $200,000 = 4.2x'
    },
    {
      name: 'Marketing-Influenced Win Rate',
      submenuId: 'pipeline-attribution-analytics',
      illustrativeValue: '30%',
      unit: 'Percentage (%)',
      formula: '(Influenced Closed-Won Deals ÷ Total Influenced Opportunities) × 100',
      calculationInputs: '(36 ÷ 120) × 100 = 30%'
    }
  ]
};
