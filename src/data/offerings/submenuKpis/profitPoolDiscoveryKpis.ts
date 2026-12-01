import { SubmenuKpiMap } from './types';

export const profitPoolDiscoveryKpis: SubmenuKpiMap = {
  'market-opportunity-mapping': [
    {
      name: 'Addressable Account Density',
      submenuId: 'market-opportunity-mapping',
      illustrativeValue: '72%',
      unit: 'Percentage (%)',
      formula: '(ICP-Qualified Accounts ÷ Total Accounts in Territory) × 100',
      calculationInputs: '(360 ÷ 500) × 100 = 72%'
    },
    {
      name: 'Segment Expected Value (SEV)',
      submenuId: 'market-opportunity-mapping',
      illustrativeValue: '$10,000 per qualified account',
      unit: 'Currency ($)',
      formula: 'Target Segment ACV × Historical Win Probability',
      calculationInputs: '$50,000 × 20% = $10,000'
    },
    {
      name: 'Accessibility Coefficient',
      submenuId: 'market-opportunity-mapping',
      illustrativeValue: '0.84',
      unit: 'Ratio (0.00–1.00)',
      formula: 'Accessible ICP Accounts ÷ Total ICP Accounts',
      calculationInputs: '302 ÷ 360 = 0.84'
    }
  ],
  'market-whitespace': [
    {
      name: 'Addressable Whitespace Value',
      submenuId: 'market-whitespace',
      illustrativeValue: '$4,200,000',
      unit: 'Currency ($)',
      formula: 'Σ (Qualified Whitespace Accounts × Target ACV)',
      calculationInputs: '120 accounts × $35,000 = $4,200,000'
    },
    {
      name: 'Whitespace Demand Ratio',
      submenuId: 'market-whitespace',
      illustrativeValue: '3.2x',
      unit: 'Ratio',
      formula: 'Unmet Buyer Inquiries ÷ Active Incumbent Solutions',
      calculationInputs: '640 ÷ 200 = 3.2x'
    },
    {
      name: 'Positioning Differentiation Index',
      submenuId: 'market-whitespace',
      illustrativeValue: '65%',
      unit: 'Percentage (%)',
      formula: '(Unique Value Attributes ÷ Total Category Attributes) × 100',
      calculationInputs: '(13 ÷ 20) × 100 = 65%'
    }
  ],
  'customer-segmentation': [
    {
      name: 'Segment LTV-to-CAC Ratio',
      submenuId: 'customer-segmentation',
      illustrativeValue: '4.5x',
      unit: 'Ratio',
      formula: 'Segment Customer Lifetime Value ÷ Segment Acquisition Cost',
      calculationInputs: '$135,000 ÷ $30,000 = 4.5x'
    },
    {
      name: 'Target Segment Win Rate',
      submenuId: 'customer-segmentation',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '(Segment Closed-Won Deals ÷ Segment Qualified Opportunities) × 100',
      calculationInputs: '(42 ÷ 150) × 100 = 28%'
    },
    {
      name: 'Segment Revenue Concentration',
      submenuId: 'customer-segmentation',
      illustrativeValue: '58%',
      unit: 'Percentage (%)',
      formula: '(Priority Segment ARR ÷ Total Company ARR) × 100',
      calculationInputs: '($8,700,000 ÷ $15,000,000) × 100 = 58%'
    }
  ],
  'profit-pool-mapping': [
    {
      name: 'Gross Contribution Margin',
      submenuId: 'profit-pool-mapping',
      illustrativeValue: '68%',
      unit: 'Percentage (%)',
      formula: '((Contract Revenue − Direct Variable Costs) ÷ Contract Revenue) × 100',
      calculationInputs: '(($125,000 − $40,000) ÷ $125,000) × 100 = 68%'
    },
    {
      name: 'Net Profit Pool Capture',
      submenuId: 'profit-pool-mapping',
      illustrativeValue: '16%',
      unit: 'Percentage (%)',
      formula: '(Captured Segment Profit ÷ Total Segment Profit Pool) × 100',
      calculationInputs: '($3,200,000 ÷ $20,000,000) × 100 = 16%'
    },
    {
      name: 'Profitability Spread Index',
      submenuId: 'profit-pool-mapping',
      illustrativeValue: '1.8x',
      unit: 'Ratio',
      formula: 'Top-Quartile Segment Margin ÷ Portfolio Median Margin',
      calculationInputs: '72% ÷ 40% = 1.8x'
    }
  ],
  'buyer-intent-intelligence': [
    {
      name: 'Active In-Market Account Rate',
      submenuId: 'buyer-intent-intelligence',
      illustrativeValue: '18%',
      unit: 'Percentage (%)',
      formula: '(Accounts Showing Verified Intent Signals ÷ Total Monitored ICP Accounts) × 100',
      calculationInputs: '(144 ÷ 800) × 100 = 18%'
    },
    {
      name: 'Intent-to-Meeting Conversion',
      submenuId: 'buyer-intent-intelligence',
      illustrativeValue: '25%',
      unit: 'Percentage (%)',
      formula: '(Meetings Booked from Intent Accounts ÷ Outreach Intent Accounts) × 100',
      calculationInputs: '(30 ÷ 120) × 100 = 25%'
    },
    {
      name: 'Signal Lead Time Advantage',
      submenuId: 'buyer-intent-intelligence',
      illustrativeValue: '24 days',
      unit: 'Days',
      formula: 'Average Competitor Engagement Day − First Intent Detection Day',
      calculationInputs: 'Day 38 − Day 14 = 24 days'
    }
  ],
  'demand-forecasting': [
    {
      name: 'Demand Forecast Accuracy',
      submenuId: 'demand-forecasting',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '(1 − (|Actual Demand − Forecasted Demand| ÷ Actual Demand)) × 100',
      calculationInputs: '(1 − ($180,000 ÷ $2,000,000)) × 100 = 91%'
    },
    {
      name: 'Pipeline Coverage Multiple',
      submenuId: 'demand-forecasting',
      illustrativeValue: '3.5x',
      unit: 'Ratio',
      formula: 'Forecasted Qualified Pipeline ÷ Quarterly Bookings Target',
      calculationInputs: '$7,000,000 ÷ $2,000,000 = 3.5x'
    },
    {
      name: 'Seasonal Demand Variance',
      submenuId: 'demand-forecasting',
      illustrativeValue: '15%',
      unit: 'Percentage (%)',
      formula: '((Peak Quarter Demand − Baseline Quarter Demand) ÷ Baseline Quarter Demand) × 100',
      calculationInputs: '(($2,300,000 − $2,000,000) ÷ $2,000,000) × 100 = 15%'
    }
  ],
  'icp-discovery': [
    {
      name: 'ICP Fit Win-Rate Lift',
      submenuId: 'icp-discovery',
      illustrativeValue: '2.2x',
      unit: 'Ratio',
      formula: 'Tier-1 ICP Win Rate ÷ Non-ICP Win Rate',
      calculationInputs: '33% ÷ 15% = 2.2x'
    },
    {
      name: 'ICP Pipeline Purity',
      submenuId: 'icp-discovery',
      illustrativeValue: '78%',
      unit: 'Percentage (%)',
      formula: '(ICP-Verified Pipeline Value ÷ Total Active Pipeline Value) × 100',
      calculationInputs: '($5,460,000 ÷ $7,000,000) × 100 = 78%'
    },
    {
      name: 'ICP Payback Period',
      submenuId: 'icp-discovery',
      illustrativeValue: '9 months',
      unit: 'Months',
      formula: 'Fully Loaded CAC ÷ (Monthly Recurring Revenue × Gross Margin %)',
      calculationInputs: '$27,000 ÷ ($3,750 × 80%) = 9 months'
    }
  ],
  'buying-committee-intelligence': [
    {
      name: 'Buying Committee Coverage Rate',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '80%',
      unit: 'Percentage (%)',
      formula: '(Engaged Decision Roles ÷ Total Required Committee Roles) × 100',
      calculationInputs: '(4 ÷ 5) × 100 = 80%'
    },
    {
      name: 'Multi-Threaded Deal Share',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '64%',
      unit: 'Percentage (%)',
      formula: '(Opportunities with 3+ Active Stakeholders ÷ Total Open Opportunities) × 100',
      calculationInputs: '(96 ÷ 150) × 100 = 64%'
    },
    {
      name: 'Executive Sponsor Engagement Rate',
      submenuId: 'buying-committee-intelligence',
      illustrativeValue: '55%',
      unit: 'Percentage (%)',
      formula: '(Deals with Confirmed C-Level/VP Sponsor ÷ Total Enterprise Deals) × 100',
      calculationInputs: '(33 ÷ 60) × 100 = 55%'
    }
  ],
  'value-pool-roi-modeling': [
    {
      name: 'Projected Net ROI',
      submenuId: 'value-pool-roi-modeling',
      illustrativeValue: '240%',
      unit: 'Percentage (%)',
      formula: '((Projected Net Gain − Program Investment) ÷ Program Investment) × 100',
      calculationInputs: '(($1,020,000 − $300,000) ÷ $300,000) × 100 = 240%'
    },
    {
      name: 'Capital Break-Even Horizon',
      submenuId: 'value-pool-roi-modeling',
      illustrativeValue: '5 months',
      unit: 'Months',
      formula: 'Total Market-Entry Investment ÷ Monthly Net Contribution Margin',
      calculationInputs: '$250,000 ÷ $50,000 = 5 months'
    },
    {
      name: 'Risk-Adjusted Value Pool',
      submenuId: 'value-pool-roi-modeling',
      illustrativeValue: '$2,640,000',
      unit: 'Currency ($)',
      formula: 'Gross Opportunity Value × Execution Probability',
      calculationInputs: '$4,000,000 × 66% = $2,640,000'
    }
  ],
  'competitive-intelligence-pmf': [
    {
      name: 'Competitive Win Rate',
      submenuId: 'competitive-intelligence-pmf',
      illustrativeValue: '44%',
      unit: 'Percentage (%)',
      formula: '(Head-to-Head Wins ÷ Total Competitive Evaluations) × 100',
      calculationInputs: '(22 ÷ 50) × 100 = 44%'
    },
    {
      name: 'Product-Market Fit Score',
      submenuId: 'competitive-intelligence-pmf',
      illustrativeValue: '52%',
      unit: 'Percentage (%)',
      formula: '(Respondents Selecting "Very Disappointed" Without Product ÷ Total Surveyed) × 100',
      calculationInputs: '(104 ÷ 200) × 100 = 52%'
    },
    {
      name: 'Competitive Displacement Rate',
      submenuId: 'competitive-intelligence-pmf',
      illustrativeValue: '22%',
      unit: 'Percentage (%)',
      formula: '(Accounts Displacing Incumbents ÷ Target Incumbent-Held Accounts) × 100',
      calculationInputs: '(11 ÷ 50) × 100 = 22%'
    }
  ]
};
