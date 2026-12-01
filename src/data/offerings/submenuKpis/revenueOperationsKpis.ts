import { SubmenuKpiMap } from './types';

export const revenueOperationsKpis: SubmenuKpiMap = {
  'revenue-architecture-operating-model': [
    {
      name: 'Cross-Functional SLA Adherence',
      submenuId: 'revenue-architecture-operating-model',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '(Handoffs Meeting GTM Operating SLA ÷ Total Cross-Team Handoffs) × 100',
      calculationInputs: '(455 ÷ 500) × 100 = 91%'
    },
    {
      name: 'Revenue System Consolidation Ratio',
      submenuId: 'revenue-architecture-operating-model',
      illustrativeValue: '28%',
      unit: 'Percentage (%)',
      formula: '((Legacy Point Tools − Unified Stack Tools) ÷ Legacy Point Tools) × 100',
      calculationInputs: '((25 − 18) ÷ 25) × 100 = 28%'
    },
    {
      name: 'RevOps Ticket Resolution Time',
      submenuId: 'revenue-architecture-operating-model',
      illustrativeValue: '6 hours',
      unit: 'Hours',
      formula: 'Total Resolution Hours ÷ Total Revenue Operations Requests',
      calculationInputs: '360 hours ÷ 60 requests = 6 hours'
    }
  ],
  'crm-optimization-data-quality': [
    {
      name: 'CRM Record Completeness Rate',
      submenuId: 'crm-optimization-data-quality',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Records With All Required Fields Populated ÷ Total Active CRM Records) × 100',
      calculationInputs: '(4,700 ÷ 5,000) × 100 = 94%'
    },
    {
      name: 'Duplicate Account Rate',
      submenuId: 'crm-optimization-data-quality',
      illustrativeValue: '1.5%',
      unit: 'Percentage (%)',
      formula: '(Identified Duplicate Account Records ÷ Total CRM Account Records) × 100',
      calculationInputs: '(75 ÷ 5,000) × 100 = 1.5%'
    },
    {
      name: 'Data Decay Monthly Drift',
      submenuId: 'crm-optimization-data-quality',
      illustrativeValue: '2.2%',
      unit: 'Percentage (%)',
      formula: '(Records With Outdated Contact/Role Data ÷ Total Monitored Records) × 100',
      calculationInputs: '(110 ÷ 5,000) × 100 = 2.2%'
    }
  ],
  'revenue-workflow-automation': [
    {
      name: 'Automated Workflow Coverage',
      submenuId: 'revenue-workflow-automation',
      illustrativeValue: '75%',
      unit: 'Percentage (%)',
      formula: '(Core Revenue Workflows Automated ÷ Total Defined Revenue Workflows) × 100',
      calculationInputs: '(18 ÷ 24) × 100 = 75%'
    },
    {
      name: 'Manual Data-Entry Hours Saved',
      submenuId: 'revenue-workflow-automation',
      illustrativeValue: '160 hours per month',
      unit: 'Hours per month',
      formula: 'Automated Transactions × Minutes Saved per Transaction ÷ 60',
      calculationInputs: '(1,920 × 5 min) ÷ 60 = 160 hours'
    },
    {
      name: 'Workflow Error Rate',
      submenuId: 'revenue-workflow-automation',
      illustrativeValue: '0.4%',
      unit: 'Percentage (%)',
      formula: '(Failed Automated Syncs ÷ Total Automated Workflow Runs) × 100',
      calculationInputs: '(20 ÷ 5,000) × 100 = 0.4%'
    }
  ],
  'marketing-sales-handoff': [
    {
      name: 'Lead-to-Opportunity Acceptance Rate',
      submenuId: 'marketing-sales-handoff',
      illustrativeValue: '78%',
      unit: 'Percentage (%)',
      formula: '(Sales-Accepted Leads ÷ Total Marketing-Qualified Leads) × 100',
      calculationInputs: '(156 ÷ 200) × 100 = 78%'
    },
    {
      name: 'Handoff Follow-Up Compliance',
      submenuId: 'marketing-sales-handoff',
      illustrativeValue: '92%',
      unit: 'Percentage (%)',
      formula: '(Leads Contacted Within 24 Hours ÷ Total Routed Leads) × 100',
      calculationInputs: '(184 ÷ 200) × 100 = 92%'
    },
    {
      name: 'Pipeline Leakage at Handoff',
      submenuId: 'marketing-sales-handoff',
      illustrativeValue: '5%',
      unit: 'Percentage (%)',
      formula: '(Qualified Leads Unworked After 5 Business Days ÷ Total Qualified Leads) × 100',
      calculationInputs: '(10 ÷ 200) × 100 = 5%'
    }
  ],
  'pipeline-forecast-management': [
    {
      name: 'Forecast Accuracy Rate',
      submenuId: 'pipeline-forecast-management',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(1 − (|Actual Bookings − Committed Forecast| ÷ Actual Bookings)) × 100',
      calculationInputs: '(1 − ($150,000 ÷ $2,500,000)) × 100 = 94%'
    },
    {
      name: 'Pipeline Hygiene Compliance',
      submenuId: 'pipeline-forecast-management',
      illustrativeValue: '89%',
      unit: 'Percentage (%)',
      formula: '(Open Deals With Current Close Dates & Next Steps ÷ Total Open Deals) × 100',
      calculationInputs: '(178 ÷ 200) × 100 = 89%'
    },
    {
      name: 'Commit-to-Close Conversion',
      submenuId: 'pipeline-forecast-management',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '(Closed-Won Commit Revenue ÷ Quarter-Start Commit Revenue) × 100',
      calculationInputs: '($2,125,000 ÷ $2,500,000) × 100 = 85%'
    }
  ],
  'revenue-analytics-attribution': [
    {
      name: 'Revenue Attribution Traceability',
      submenuId: 'revenue-analytics-attribution',
      illustrativeValue: '90%',
      unit: 'Percentage (%)',
      formula: '(Closed-Won ARR Linked to Source & Touchpoints ÷ Total Closed-Won ARR) × 100',
      calculationInputs: '($3,600,000 ÷ $4,000,000) × 100 = 90%'
    },
    {
      name: 'CAC Payback Efficiency',
      submenuId: 'revenue-analytics-attribution',
      illustrativeValue: '11 months',
      unit: 'Months',
      formula: 'Fully Loaded CAC ÷ (Monthly Recurring Revenue × Gross Margin %)',
      calculationInputs: '$33,000 ÷ ($3,750 × 80%) = 11 months'
    },
    {
      name: 'Magic Number (GTM Efficiency)',
      submenuId: 'revenue-analytics-attribution',
      illustrativeValue: '1.15',
      unit: 'Ratio',
      formula: '(Current Quarter Net New ARR × 4) ÷ Prior Quarter Sales & Marketing Spend',
      calculationInputs: '($575,000 × 4) ÷ $2,000,000 = 1.15'
    }
  ],
  'territory-quota-planning': [
    {
      name: 'Territory Potential Balance',
      submenuId: 'territory-quota-planning',
      illustrativeValue: '0.92',
      unit: 'Ratio (1.00 = Ideal)',
      formula: '1 − (Standard Deviation of Territory TAM ÷ Mean Territory TAM)',
      calculationInputs: '1 − ($400,000 ÷ $5,000,000) = 0.92'
    },
    {
      name: 'Quota-to-OTE Coverage',
      submenuId: 'territory-quota-planning',
      illustrativeValue: '4.5x',
      unit: 'Ratio',
      formula: 'Annual Rep Quota ÷ Rep On-Target Earnings (OTE)',
      calculationInputs: '$1,125,000 ÷ $250,000 = 4.5x'
    },
    {
      name: 'Quota Attainment Balance',
      submenuId: 'territory-quota-planning',
      illustrativeValue: '72%',
      unit: 'Percentage (%)',
      formula: '(Reps Achieving 80%–120% of Quota ÷ Total Ramped Reps) × 100',
      calculationInputs: '(18 ÷ 25) × 100 = 72%'
    }
  ],
  'sales-capacity-resource-planning': [
    {
      name: 'Ramped Rep Capacity Coverage',
      submenuId: 'sales-capacity-resource-planning',
      illustrativeValue: '112%',
      unit: 'Percentage (%)',
      formula: '(Total Ramped Quota Capacity ÷ Company Bookings Target) × 100',
      calculationInputs: '($11,200,000 ÷ $10,000,000) × 100 = 112%'
    },
    {
      name: 'SDR-to-AE Coverage Ratio',
      submenuId: 'sales-capacity-resource-planning',
      illustrativeValue: '0.50',
      unit: 'Ratio (1 SDR : 2 AEs)',
      formula: 'Total Ramped SDRs ÷ Total Ramped AEs',
      calculationInputs: '12 ÷ 24 = 0.50'
    },
    {
      name: 'Effective Ramp Utilization',
      submenuId: 'sales-capacity-resource-planning',
      illustrativeValue: '83%',
      unit: 'Percentage (%)',
      formula: '(Actual Ramped Selling Months ÷ Planned Selling Months) × 100',
      calculationInputs: '(249 ÷ 300) × 100 = 83%'
    }
  ],
  'contract-to-cash-leakage': [
    {
      name: 'Revenue Leakage Rate',
      submenuId: 'contract-to-cash-leakage',
      illustrativeValue: '0.8%',
      unit: 'Percentage (%)',
      formula: '(Unbilled or Mispriced Contract Value ÷ Total Contracted Value) × 100',
      calculationInputs: '($80,000 ÷ $10,000,000) × 100 = 0.8%'
    },
    {
      name: 'Quote-to-Invoice Cycle Time',
      submenuId: 'contract-to-cash-leakage',
      illustrativeValue: '1.5 days',
      unit: 'Days',
      formula: 'Total Days from Contract Signature to Invoice Issued ÷ Total Contracts',
      calculationInputs: '90 days ÷ 60 contracts = 1.5 days'
    },
    {
      name: 'Billing Accuracy Rate',
      submenuId: 'contract-to-cash-leakage',
      illustrativeValue: '99.2%',
      unit: 'Percentage (%)',
      formula: '(Error-Free Customer Invoices ÷ Total Invoices Issued) × 100',
      calculationInputs: '(496 ÷ 500) × 100 = 99.2%'
    }
  ],
  'executive-revenue-dashboards': [
    {
      name: 'Executive Reporting Latency',
      submenuId: 'executive-revenue-dashboards',
      illustrativeValue: '1 hour',
      unit: 'Hours',
      formula: 'Average Data Refresh Interval Across Core Revenue Systems',
      calculationInputs: '60 minutes ÷ 60 = 1 hour'
    },
    {
      name: 'Metric Definition Consistency',
      submenuId: 'executive-revenue-dashboards',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(KPIs Governed by Single Source-of-Truth Logic ÷ Total Board KPIs) × 100',
      calculationInputs: '(15 ÷ 15) × 100 = 100%'
    },
    {
      name: 'Board Prep Time Reduction',
      submenuId: 'executive-revenue-dashboards',
      illustrativeValue: '75%',
      unit: 'Percentage (%)',
      formula: '((Manual Reconciliation Hours − Automated Prep Hours) ÷ Manual Hours) × 100',
      calculationInputs: '((24 − 6) ÷ 24) × 100 = 75%'
    }
  ]
};
