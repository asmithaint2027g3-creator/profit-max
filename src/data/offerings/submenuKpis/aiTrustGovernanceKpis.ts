import { SubmenuKpiMap } from './types';

export const aiTrustGovernanceKpis: SubmenuKpiMap = {
  'ai-strategy-governance-framework': [
    {
      name: 'AI Policy Coverage Rate',
      submenuId: 'ai-strategy-governance-framework',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Production AI Workflows Covered by Approved Governance Policy ÷ Total Workflows) × 100',
      calculationInputs: '(16 ÷ 16) × 100 = 100%'
    },
    {
      name: 'Shadow AI Reduction Rate',
      submenuId: 'ai-strategy-governance-framework',
      illustrativeValue: '85%',
      unit: 'Percentage (%)',
      formula: '((Baseline Unapproved AI Tools − Current Unapproved Tools) ÷ Baseline) × 100',
      calculationInputs: '((20 − 3) ÷ 20) × 100 = 85%'
    },
    {
      name: 'Governance Review SLA',
      submenuId: 'ai-strategy-governance-framework',
      illustrativeValue: '4 business days',
      unit: 'Days',
      formula: 'Total Review Days for New AI Requests ÷ Total AI Governance Reviews',
      calculationInputs: '48 days ÷ 12 reviews = 4 days'
    }
  ],
  'ai-use-case-prioritization': [
    {
      name: 'Risk-Adjusted Use-Case Approval',
      submenuId: 'ai-use-case-prioritization',
      illustrativeValue: '70%',
      unit: 'Percentage (%)',
      formula: '(Use Cases Passing ROI & Risk Gate ÷ Total Proposed AI Use Cases) × 100',
      calculationInputs: '(14 ÷ 20) × 100 = 70%'
    },
    {
      name: 'High-Risk Use-Case Mitigation Rate',
      submenuId: 'ai-use-case-prioritization',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(High-Risk Proposals With Required Safeguards Before Launch ÷ High-Risk Proposals) × 100',
      calculationInputs: '(6 ÷ 6) × 100 = 100%'
    },
    {
      name: 'Time to Production Approval',
      submenuId: 'ai-use-case-prioritization',
      illustrativeValue: '12 days',
      unit: 'Days',
      formula: 'Total Days from Use-Case Intake to Risk Sign-Off ÷ Approved Use Cases',
      calculationInputs: '168 days ÷ 14 cases = 12 days'
    }
  ],
  'ai-risk-compliance-management': [
    {
      name: 'Regulatory Compliance Readiness',
      submenuId: 'ai-risk-compliance-management',
      illustrativeValue: '98%',
      unit: 'Percentage (%)',
      formula: '(Passed AI Compliance Controls ÷ Total Applicable Regulatory Controls) × 100',
      calculationInputs: '(49 ÷ 50) × 100 = 98%'
    },
    {
      name: 'Audit Evidence Completeness',
      submenuId: 'ai-risk-compliance-management',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(AI Systems With Complete Model Cards & Risk Logs ÷ Total AI Systems) × 100',
      calculationInputs: '(12 ÷ 12) × 100 = 100%'
    },
    {
      name: 'Critical Compliance Findings',
      submenuId: 'ai-risk-compliance-management',
      illustrativeValue: '0 findings',
      unit: 'Count',
      formula: 'Total Unresolved High-Severity Audit Exceptions',
      calculationInputs: '0 open critical exceptions = 0 findings'
    }
  ],
  'ai-security-data-protection': [
    {
      name: 'PII Redaction & Masking Rate',
      submenuId: 'ai-security-data-protection',
      illustrativeValue: '99.8%',
      unit: 'Percentage (%)',
      formula: '(Sensitive Fields Masked Before Model Inference ÷ Total Detected PII Fields) × 100',
      calculationInputs: '(4,990 ÷ 5,000) × 100 = 99.8%'
    },
    {
      name: 'Zero-Data-Retention Enforcement',
      submenuId: 'ai-security-data-protection',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(External LLM Calls Under Zero-Training Agreements ÷ Total External LLM Calls) × 100',
      calculationInputs: '(25,000 ÷ 25,000) × 100 = 100%'
    },
    {
      name: 'Data Leakage Incident Rate',
      submenuId: 'ai-security-data-protection',
      illustrativeValue: '0%',
      unit: 'Percentage (%)',
      formula: '(Confirmed Unauthorized Data Exfiltration Events ÷ Total AI Sessions) × 100',
      calculationInputs: '(0 ÷ 10,000) × 100 = 0%'
    }
  ],
  'model-evaluation-reliability': [
    {
      name: 'Grounded Output Accuracy',
      submenuId: 'model-evaluation-reliability',
      illustrativeValue: '96%',
      unit: 'Percentage (%)',
      formula: '(Verified Factually Grounded Responses ÷ Total Evaluated AI Responses) × 100',
      calculationInputs: '(480 ÷ 500) × 100 = 96%'
    },
    {
      name: 'Hallucination Incident Rate',
      submenuId: 'model-evaluation-reliability',
      illustrativeValue: '1.2%',
      unit: 'Percentage (%)',
      formula: '(Outputs Containing Unverified Claims ÷ Total Audited Outputs) × 100',
      calculationInputs: '(6 ÷ 500) × 100 = 1.2%'
    },
    {
      name: 'Citation Traceability Rate',
      submenuId: 'model-evaluation-reliability',
      illustrativeValue: '94%',
      unit: 'Percentage (%)',
      formula: '(Analytical Claims Linked to Verified Source Records ÷ Total Claims) × 100',
      calculationInputs: '(940 ÷ 1,000) × 100 = 94%'
    }
  ],
  'responsible-ai-human-oversight': [
    {
      name: 'Human-in-the-Loop Review Rate',
      submenuId: 'responsible-ai-human-oversight',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(High-Impact AI Actions Approved by Human Reviewer ÷ Total High-Impact Actions) × 100',
      calculationInputs: '(320 ÷ 320) × 100 = 100%'
    },
    {
      name: 'Escalation Override Accuracy',
      submenuId: 'responsible-ai-human-oversight',
      illustrativeValue: '91%',
      unit: 'Percentage (%)',
      formula: '(Correctly Escalated Edge-Case Decisions ÷ Total Flagged Edge Cases) × 100',
      calculationInputs: '(91 ÷ 100) × 100 = 91%'
    },
    {
      name: 'Human Approval Turnaround',
      submenuId: 'responsible-ai-human-oversight',
      illustrativeValue: '15 minutes',
      unit: 'Minutes',
      formula: 'Total Reviewer Queue Minutes ÷ Total Escalated AI Approvals',
      calculationInputs: '1,200 minutes ÷ 80 approvals = 15 minutes'
    }
  ],
  'ai-observability-monitoring': [
    {
      name: 'Model Drift Detection Speed',
      submenuId: 'ai-observability-monitoring',
      illustrativeValue: '2 hours',
      unit: 'Hours',
      formula: 'Mean Hours from Accuracy Threshold Breach to Automated Alert',
      calculationInputs: '12 hours ÷ 6 alerts = 2 hours'
    },
    {
      name: 'AI Workflow Uptime',
      submenuId: 'ai-observability-monitoring',
      illustrativeValue: '99.9%',
      unit: 'Percentage (%)',
      formula: '((Scheduled Minutes − Unplanned Downtime Minutes) ÷ Scheduled Minutes) × 100',
      calculationInputs: '((43,200 − 43.2) ÷ 43,200) × 100 = 99.9%'
    },
    {
      name: 'Cost per 1,000 Verified Tasks',
      submenuId: 'ai-observability-monitoring',
      illustrativeValue: '$14.00',
      unit: 'Currency ($)',
      formula: '(Total Monthly Inference & Guardrail Spend ÷ Total Completed Tasks) × 1,000',
      calculationInputs: '($2,800 ÷ 200,000) × 1,000 = $14.00'
    }
  ],
  'ai-agent-permissions-access': [
    {
      name: 'Least-Privilege Scope Compliance',
      submenuId: 'ai-agent-permissions-access',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(AI Agents Operating With Role-Scoped Permissions ÷ Total Deployed Agents) × 100',
      calculationInputs: '(14 ÷ 14) × 100 = 100%'
    },
    {
      name: 'Unauthorized Action Block Rate',
      submenuId: 'ai-agent-permissions-access',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Out-of-Scope Tool Calls Blocked by Policy Engine ÷ Total Out-of-Scope Attempts) × 100',
      calculationInputs: '(25 ÷ 25) × 100 = 100%'
    },
    {
      name: 'Permission Audit Frequency',
      submenuId: 'ai-agent-permissions-access',
      illustrativeValue: '30 days',
      unit: 'Days',
      formula: 'Days Between Mandatory Agent Access & Token Reviews',
      calculationInputs: '360 days ÷ 12 annual reviews = 30 days'
    }
  ],
  'ai-workflow-audit-trails': [
    {
      name: 'Immutable Traceability Coverage',
      submenuId: 'ai-workflow-audit-trails',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(AI Decisions Logged With Prompt, Context & Timestamp ÷ Total Decisions) × 100',
      calculationInputs: '(15,000 ÷ 15,000) × 100 = 100%'
    },
    {
      name: 'Audit Retrieval Time',
      submenuId: 'ai-workflow-audit-trails',
      illustrativeValue: '5 minutes',
      unit: 'Minutes',
      formula: 'Average Minutes to Export Full Decision Lineage for Compliance Review',
      calculationInputs: '50 minutes ÷ 10 audit requests = 5 minutes'
    },
    {
      name: 'Policy Exception Trace Rate',
      submenuId: 'ai-workflow-audit-trails',
      illustrativeValue: '100%',
      unit: 'Percentage (%)',
      formula: '(Flagged Exceptions With Full Root-Cause Lineage ÷ Total Flagged Exceptions) × 100',
      calculationInputs: '(18 ÷ 18) × 100 = 100%'
    }
  ],
  'ai-lifecycle-change-management': [
    {
      name: 'Pre-Deployment Regression Pass Rate',
      submenuId: 'ai-lifecycle-change-management',
      illustrativeValue: '96.7%',
      unit: 'Percentage (%)',
      formula: '(Prompt/Model Releases Passing Benchmark Suite ÷ Total Candidate Releases) × 100',
      calculationInputs: '(29 ÷ 30) × 100 = 96.7%'
    },
    {
      name: 'Rollback Readiness Time',
      submenuId: 'ai-lifecycle-change-management',
      illustrativeValue: '3 minutes',
      unit: 'Minutes',
      formula: 'Average Minutes to Revert Model/Prompt Version on Degradation',
      calculationInputs: '15 minutes ÷ 5 drills = 3 minutes'
    },
    {
      name: 'Governed AI ROI Realization',
      submenuId: 'ai-lifecycle-change-management',
      illustrativeValue: '210%',
      unit: 'Percentage (%)',
      formula: '((Verified Operational Savings − AI Governance & Run Cost) ÷ Total Cost) × 100',
      calculationInputs: '(($620,000 − $200,000) ÷ $200,000) × 100 = 210%'
    }
  ]
};
