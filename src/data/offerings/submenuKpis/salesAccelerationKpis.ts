import { SubmenuKpiMap } from './types';

export const salesAccelerationKpis: SubmenuKpiMap = {
  'sales-process-engineering': [
    {
      name: 'Stage-to-Stage Conversion Consistency',
      submenuId: 'sales-process-engineering',
      illustrativeValue: '62%',
      unit: 'Percentage (%)',
      formula: '(Deals Advancing With Verified Exit Criteria ÷ Total Stage-Advancing Deals) × 100',
      calculationInputs: '(124 ÷ 200) × 100 = 62%'
    },
    {
      name: 'Sales Cycle Compression',
      submenuId: 'sales-process-engineering',
      illustrativeValue: '16 days',
      unit: 'Days',
      formula: 'Baseline Average Days to Close − Current Average Days to Close',
      calculationInputs: '74 days − 58 days = 16 days'
    },
    {
      name: 'Playbook Adoption Rate',
      submenuId: 'sales-process-engineering',
      illustrativeValue: '84%',
      unit: 'Percentage (%)',
      formula: '(Active Reps Following Standard Stage Playbooks ÷ Total Active Reps) × 100',
      calculationInputs: '(42 ÷ 50) × 100 = 84%'
    }
  ],
  'opportunity-deal-intelligence': [
    {
      name: 'Late-Stage Slippage Rate',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '14%',
      unit: 'Percentage (%)',
      formula: '(Committed Deals Pushed Past Quarter-End ÷ Total Committed Deals) × 100',
      calculationInputs: '(7 ÷ 50) × 100 = 14%'
    },
    {
      name: 'Deal Health Score Accuracy',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '86%',
      unit: 'Percentage (%)',
      formula: '(Correctly Predicted Deal Outcomes ÷ Total Scored Closed Deals) × 100',
      calculationInputs: '(86 ÷ 100) × 100 = 86%'
    },
    {
      name: 'No-Decision Loss Rate',
      submenuId: 'opportunity-deal-intelligence',
      illustrativeValue: '19%',
      unit: 'Percentage (%)',
      formula: '(Deals Closed-Lost to Status Quo ÷ Total Closed Opportunities) × 100',
      calculationInputs: '(19 ÷ 100) × 100 = 19%'
    }
  ],
  'ai-sales-copilots-agents': [
    {
      name: 'Selling Time Reclaimed per Rep',
      submenuId: 'ai-sales-copilots-agents',
      illustrativeValue: '6 hours per week',
      unit: 'Hours per week',
      formula: 'Baseline Weekly Admin Hours − Current Weekly Admin Hours',
      calculationInputs: '11 hours − 5 hours = 6 hours'
    },
    {
      name: 'CRM Auto-Logging Completeness',
      submenuId: 'ai-sales-copilots-agents',
      illustrativeValue: '95%',
      unit: 'Percentage (%)',
      formula: '(Meetings & Emails Automatically Captured ÷ Total Customer Touchpoints) × 100',
      calculationInputs: '(950 ÷ 1,000) × 100 = 95%'
    },
    {
      name: 'Follow-Up Execution Speed',
      submenuId: 'ai-sales-copilots-agents',
      illustrativeValue: '2 hours',
      unit: 'Hours',
      formula: 'Total Hours from Call End to Recap Sent ÷ Total Discovery Calls',
      calculationInputs: '240 hours ÷ 120 calls = 2 hours'
    }
  ],
  'account-meeting-intelligence': [
    {
      name: 'Pre-Call Prep Time Saved',
      submenuId: 'account-meeting-intelligence',
      illustrativeValue: '35 minutes per call',
      unit: 'Minutes',
      formula: 'Manual Account Prep Minutes − AI-Briefing Prep Minutes',
      calculationInputs: '45 minutes − 10 minutes = 35 minutes'
    },
    {
      name: 'Discovery-to-Next-Step Rate',
      submenuId: 'account-meeting-intelligence',
      illustrativeValue: '71%',
      unit: 'Percentage (%)',
      formula: '(Discovery Calls Ending With Scheduled Next Step ÷ Total Discovery Calls) × 100',
      calculationInputs: '(142 ÷ 200) × 100 = 71%'
    },
    {
      name: 'Talk-to-Listen Balance Score',
      submenuId: 'account-meeting-intelligence',
      illustrativeValue: '42%',
      unit: 'Percentage (%)',
      formula: '(Rep Speaking Minutes ÷ Total Meeting Minutes) × 100',
      calculationInputs: '(18.9 ÷ 45) × 100 = 42%'
    }
  ],
  'buying-committee-stakeholder-mapping': [
    {
      name: 'Stakeholder Multi-Threading Depth',
      submenuId: 'buying-committee-stakeholder-mapping',
      illustrativeValue: '4.1 stakeholders',
      unit: 'Contacts per deal',
      formula: 'Total Engaged Buyer Contacts ÷ Total Active Enterprise Deals',
      calculationInputs: '246 ÷ 60 = 4.1 stakeholders'
    },
    {
      name: 'Economic Buyer Access Rate',
      submenuId: 'buying-committee-stakeholder-mapping',
      illustrativeValue: '68%',
      unit: 'Percentage (%)',
      formula: '(Deals With Verified Budget Owner Engagement ÷ Total Qualified Deals) × 100',
      calculationInputs: '(68 ÷ 100) × 100 = 68%'
    },
    {
      name: 'Single-Threaded Deal Risk Share',
      submenuId: 'buying-committee-stakeholder-mapping',
      illustrativeValue: '15%',
      unit: 'Percentage (%)',
      formula: '(Late-Stage Deals With Only 1 Active Contact ÷ Total Late-Stage Deals) × 100',
      calculationInputs: '(9 ÷ 60) × 100 = 15%'
    }
  ],
  'competitive-deal-strategy': [
    {
      name: 'Head-to-Head Competitive Win Rate',
      submenuId: 'competitive-deal-strategy',
      illustrativeValue: '48%',
      unit: 'Percentage (%)',
      formula: '(Competitive Deals Won ÷ Total Competitive Deals Decided) × 100',
      calculationInputs: '(24 ÷ 50) × 100 = 48%'
    },
    {
      name: 'Battlecard Utilization Rate',
      submenuId: 'competitive-deal-strategy',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '(Competitive Deals Using Live Battlecard Guidance ÷ Total Competitive Deals) × 100',
      calculationInputs: '(48 ÷ 60) × 100 = 80%'
    },
    {
      name: 'Objection Resolution Rate',
      submenuId: 'competitive-deal-strategy',
      illustrativeValue: '65%',
      unit: 'Percentage (%)',
      formula: '(Deals Advancing After Competitor Objection ÷ Deals With Competitor Objection) × 100',
      calculationInputs: '(26 ÷ 40) × 100 = 65%'
    }
  ],
  'proposal-document-automation': [
    {
      name: 'Proposal Turnaround Time',
      submenuId: 'proposal-document-automation',
      illustrativeValue: '4 hours',
      unit: 'Hours',
      formula: 'Total Hours from Request to Sent Proposal ÷ Total Proposals Issued',
      calculationInputs: '320 hours ÷ 80 proposals = 4 hours'
    },
    {
      name: 'Deal Room Buyer Engagement Rate',
      submenuId: 'proposal-document-automation',
      illustrativeValue: '82%',
      unit: 'Percentage (%)',
      formula: '(Shared Deal Rooms Viewed by 2+ Stakeholders ÷ Total Shared Deal Rooms) × 100',
      calculationInputs: '(82 ÷ 100) × 100 = 82%'
    },
    {
      name: 'Proposal-to-Close Conversion',
      submenuId: 'proposal-document-automation',
      illustrativeValue: '54%',
      unit: 'Percentage (%)',
      formula: '(Signed Agreements ÷ Formal Proposals Delivered) × 100',
      calculationInputs: '(54 ÷ 100) × 100 = 54%'
    }
  ],
  'pricing-negotiation-intelligence': [
    {
      name: 'Price Realization Rate',
      submenuId: 'pricing-negotiation-intelligence',
      illustrativeValue: '93%',
      unit: 'Percentage (%)',
      formula: '(Actual Net Contract Price ÷ Standard List Price) × 100',
      calculationInputs: '($93,000 ÷ $100,000) × 100 = 93%'
    },
    {
      name: 'Average Discretionary Discount',
      submenuId: 'pricing-negotiation-intelligence',
      illustrativeValue: '7%',
      unit: 'Percentage (%)',
      formula: '((List Price − Negotiated Net Price) ÷ List Price) × 100',
      calculationInputs: '(($100,000 − $93,000) ÷ $100,000) × 100 = 7%'
    },
    {
      name: 'Give-Get Concession Compliance',
      submenuId: 'pricing-negotiation-intelligence',
      illustrativeValue: '88%',
      unit: 'Percentage (%)',
      formula: '(Discounted Deals With Documented Reciprocal Term ÷ Total Discounted Deals) × 100',
      calculationInputs: '(44 ÷ 50) × 100 = 88%'
    }
  ],
  'sales-productivity-enablement': [
    {
      name: 'New-Hire Time to Full Quota',
      submenuId: 'sales-productivity-enablement',
      illustrativeValue: '4.5 months',
      unit: 'Months',
      formula: 'Total Months to First 100% Quota Quarter ÷ Ramped New-Hire Reps',
      calculationInputs: '54 months ÷ 12 reps = 4.5 months'
    },
    {
      name: 'Quota Attainment Distribution',
      submenuId: 'sales-productivity-enablement',
      illustrativeValue: '70%',
      unit: 'Percentage (%)',
      formula: '(Reps Achieving ≥ 100% Quota ÷ Total Quota-Carrying Reps) × 100',
      calculationInputs: '(28 ÷ 40) × 100 = 70%'
    },
    {
      name: 'Coaching-to-Conversion Lift',
      submenuId: 'sales-productivity-enablement',
      illustrativeValue: '1.35x',
      unit: 'Ratio',
      formula: 'Coached Rep Win Rate ÷ Uncoached Baseline Win Rate',
      calculationInputs: '27% ÷ 20% = 1.35x'
    }
  ],
  'win-rate-deal-velocity-analytics': [
    {
      name: 'Sales Velocity',
      submenuId: 'win-rate-deal-velocity-analytics',
      illustrativeValue: '$36,000 per day',
      unit: 'Currency ($/day)',
      formula: '(Open Opportunities × Win Rate × Average Deal Size) ÷ Sales Cycle Days',
      calculationInputs: '(80 × 25% × $90,000) ÷ 50 days = $36,000/day'
    },
    {
      name: 'Overall Qualified Win Rate',
      submenuId: 'win-rate-deal-velocity-analytics',
      illustrativeValue: '25%',
      unit: 'Percentage (%)',
      formula: '(Closed-Won Opportunities ÷ Total Closed Opportunities) × 100',
      calculationInputs: '(35 ÷ 140) × 100 = 25%'
    },
    {
      name: 'Average Deal Cycle Duration',
      submenuId: 'win-rate-deal-velocity-analytics',
      illustrativeValue: '50 days',
      unit: 'Days',
      formula: 'Sum of Days from Stage 1 to Closed-Won ÷ Total Won Deals',
      calculationInputs: '1,750 days ÷ 35 deals = 50 days'
    }
  ]
};
