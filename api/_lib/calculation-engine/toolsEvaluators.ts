import type { CalculationOutputKpi, ValidationIssue } from './types.js';

export interface ToolEvaluationOutput {
  toolId: string;
  toolCode: string;
  toolName: string;
  version: string;
  normalizedInputs: Record<string, number>;
  primaryLabel: string;
  primaryValue: string;
  primaryNumericValue: number;
  supportingKpis: CalculationOutputKpi[];
  methodology: string;
  interpretation: string;
  assumptionsAndLimitations: string[];
}

function fmtUsd(n: number): string {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`;
}

function num(
  raw: Record<string, unknown>,
  key: string,
  opts: { min?: number; max?: number; label: string },
  issues: ValidationIssue[]
): number {
  const val = raw[key];
  if (val === undefined || val === null || val === '') {
    issues.push({ field: key, message: `${opts.label} is required.` });
    return 0;
  }
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) {
    issues.push({ field: key, message: `${opts.label} must be a valid finite number.` });
    return 0;
  }
  if (opts.min !== undefined && n < opts.min) {
    issues.push({ field: key, message: `${opts.label} must be >= ${opts.min}.` });
  }
  if (opts.max !== undefined && n > opts.max) {
    issues.push({ field: key, message: `${opts.label} must be <= ${opts.max}.` });
  }
  return n;
}

function avgPillars(
  raw: Record<string, unknown>,
  keys: Array<{ key: string; label: string }>,
  issues: ValidationIssue[]
): { normalized: Record<string, number>; avg: number; pct: number } {
  const normalized: Record<string, number> = {};
  let sum = 0;
  for (const item of keys) {
    const v = num(raw, item.key, { min: 1, max: 10, label: item.label }, issues);
    normalized[item.key] = v;
    sum += v;
  }
  const avg = keys.length > 0 ? sum / keys.length : 0;
  return { normalized, avg, pct: Math.round(avg * 10) };
}

export function validateAndEvaluateTool(
  toolId: string,
  rawInputs: Record<string, unknown>
): { issues: ValidationIssue[]; output?: ToolEvaluationOutput } {
  const issues: ValidationIssue[] = [];

  switch (toolId) {
    case 'tool-01': {
      const opportunities = num(rawInputs, 'opportunities', { min: 0, label: 'Monthly Qualified Opportunities' }, issues);
      const winRate = num(rawInputs, 'winRate', { min: 0, max: 100, label: 'Win Rate (%)' }, issues);
      const acv = num(rawInputs, 'acv', { min: 0, label: 'Average Contract Value ($)' }, issues);
      if (issues.length) return { issues };

      const wonDeals = (opportunities * winRate) / 100;
      const monthlyRev = wonDeals * acv;
      const annualRev = monthlyRev * 12;
      const pipelineVal = opportunities * acv;

      return {
        issues,
        output: {
          toolId: 'tool-01',
          toolCode: 'TOOL 01',
          toolName: 'Revenue Calculator',
          version: '1.0.0',
          normalizedInputs: { opportunities, winRate, acv },
          primaryLabel: 'Projected Annualized Revenue',
          primaryValue: fmtUsd(annualRev),
          primaryNumericValue: Number(annualRev.toFixed(2)),
          supportingKpis: [
            { key: 'monthly_new_arr', label: 'Monthly New ARR', value: fmtUsd(monthlyRev), numericValue: Number(monthlyRev.toFixed(2)), unit: 'USD/mo' },
            { key: 'expected_monthly_wins', label: 'Expected Monthly Wins', value: wonDeals.toFixed(1), numericValue: Number(wonDeals.toFixed(2)), unit: 'deals' },
            { key: 'pipeline_value', label: 'Pipeline Value', value: fmtUsd(pipelineVal), numericValue: Number(pipelineVal.toFixed(2)), unit: 'USD' },
          ],
          methodology: 'Monthly Revenue = Opportunities × (Win Rate / 100) × ACV; Annualized Revenue = Monthly Revenue × 12.',
          interpretation: `At ${winRate}% win rate across ${opportunities} monthly opportunities, projected annualized new revenue is ${fmtUsd(annualRev)}.`,
          assumptionsAndLimitations: ['Assumes constant win rate and ACV across the 12-month horizon; excludes customer churn.'],
        },
      };
    }

    case 'tool-02': {
      const opportunities = num(rawInputs, 'opportunities', { min: 0, label: 'Active Qualified Opportunities' }, issues);
      const winRate = num(rawInputs, 'winRate', { min: 0, max: 100, label: 'Win Rate (%)' }, issues);
      const acv = num(rawInputs, 'acv', { min: 0, label: 'Average Selling Price ($)' }, issues);
      const cycleDays = num(rawInputs, 'cycleDays', { min: 1, label: 'Sales Cycle Length (Days)' }, issues);
      if (issues.length) return { issues };

      const dailyVelocity = (opportunities * (winRate / 100) * acv) / cycleDays;
      const monthlyVelocity = dailyVelocity * 30;
      const quarterlyVelocity = dailyVelocity * 90;

      return {
        issues,
        output: {
          toolId: 'tool-02',
          toolCode: 'TOOL 02',
          toolName: 'Sales Velocity Calculator',
          version: '1.0.0',
          normalizedInputs: { opportunities, winRate, acv, cycleDays },
          primaryLabel: 'Daily Sales Velocity',
          primaryValue: `${fmtUsd(dailyVelocity)} / day`,
          primaryNumericValue: Number(dailyVelocity.toFixed(2)),
          supportingKpis: [
            { key: 'monthly_velocity', label: 'Monthly Velocity (30d)', value: fmtUsd(monthlyVelocity), numericValue: Number(monthlyVelocity.toFixed(2)), unit: 'USD/30d' },
            { key: 'quarterly_velocity', label: 'Quarterly Velocity (90d)', value: fmtUsd(quarterlyVelocity), numericValue: Number(quarterlyVelocity.toFixed(2)), unit: 'USD/90d' },
            { key: 'cycle_duration', label: 'Cycle Duration', value: `${cycleDays} days`, numericValue: cycleDays, unit: 'days' },
          ],
          methodology: 'Daily Sales Velocity = (Opportunities × (Win Rate / 100) × ACV) / Sales Cycle Days.',
          interpretation: `Pipeline converts at ${fmtUsd(dailyVelocity)} per day (${fmtUsd(quarterlyVelocity)} per 90-day quarter).`,
          assumptionsAndLimitations: ['Assumes uniform deal velocity over the specified sales cycle length.'],
        },
      };
    }

    case 'tool-03': {
      const salesMarketingSpend = num(rawInputs, 'salesMarketingSpend', { min: 0, label: 'Quarterly S&M Spend ($)' }, issues);
      const newCustomers = num(rawInputs, 'newCustomers', { min: 1, label: 'New Customers Acquired' }, issues);
      const arpaMonthly = num(rawInputs, 'arpaMonthly', { min: 0, label: 'Monthly ARPA ($)' }, issues);
      const grossMargin = num(rawInputs, 'grossMargin', { min: 1, max: 100, label: 'Gross Margin (%)' }, issues);
      const monthlyChurn = num(rawInputs, 'monthlyChurn', { min: 0.01, max: 100, label: 'Monthly Logo Churn (%)' }, issues);
      if (issues.length) return { issues };

      const cac = salesMarketingSpend / newCustomers;
      const gmMonthly = arpaMonthly * (grossMargin / 100);
      if (gmMonthly <= 0) {
        issues.push({ field: 'arpaMonthly', message: 'Monthly ARPA × Gross Margin must be > 0 to compute CAC payback.' });
        return { issues };
      }
      const ltv = gmMonthly / (monthlyChurn / 100);
      const ratio = cac > 0 ? ltv / cac : 0;
      const paybackMonths = cac / gmMonthly;

      return {
        issues,
        output: {
          toolId: 'tool-03',
          toolCode: 'TOOL 03',
          toolName: 'CAC / LTV Calculator',
          version: '1.0.0',
          normalizedInputs: { salesMarketingSpend, newCustomers, arpaMonthly, grossMargin, monthlyChurn },
          primaryLabel: 'LTV : CAC Ratio',
          primaryValue: `${ratio.toFixed(2)}x`,
          primaryNumericValue: Number(ratio.toFixed(2)),
          supportingKpis: [
            { key: 'cac', label: 'Customer Acquisition Cost', value: fmtUsd(cac), numericValue: Number(cac.toFixed(2)), unit: 'USD' },
            { key: 'ltv', label: 'Customer Lifetime Value', value: fmtUsd(ltv), numericValue: Number(ltv.toFixed(2)), unit: 'USD' },
            { key: 'cac_payback', label: 'CAC Payback Period', value: `${paybackMonths.toFixed(1)} months`, numericValue: Number(paybackMonths.toFixed(2)), unit: 'months' },
          ],
          methodology: 'CAC = S&M Spend / New Customers; LTV = (ARPA × Gross Margin %) / Monthly Churn %; Payback = CAC / (ARPA × Gross Margin %).',
          interpretation: ratio >= 3
            ? `Healthy unit economics (${ratio.toFixed(2)}x LTV:CAC) with ${paybackMonths.toFixed(1)}-month payback.`
            : `LTV:CAC of ${ratio.toFixed(2)}x is below the 3.0x benchmark; focus on churn reduction or CAC efficiency.`,
          assumptionsAndLimitations: ['Assumes constant monthly logo churn without expansion offsets; uses un-discounted lifetime value.'],
        },
      };
    }

    case 'tool-04': {
      const investment = num(rawInputs, 'investment', { min: 1, label: 'Total Program Investment ($)' }, issues);
      const annualGain = num(rawInputs, 'annualGain', { min: 0, label: 'Expected Annual Gain ($)' }, issues);
      if (issues.length) return { issues };

      const net = annualGain - investment;
      const roiPct = (net / investment) * 100;
      const paybackMonths = annualGain > 0 ? investment / (annualGain / 12) : 0;

      return {
        issues,
        output: {
          toolId: 'tool-04',
          toolCode: 'TOOL 04',
          toolName: 'ROI Calculator',
          version: '1.0.0',
          normalizedInputs: { investment, annualGain },
          primaryLabel: 'Annual Net ROI',
          primaryValue: `${roiPct.toFixed(1)}%`,
          primaryNumericValue: Number(roiPct.toFixed(2)),
          supportingKpis: [
            { key: 'net_annual_benefit', label: 'Net Annual Benefit', value: fmtUsd(net), numericValue: Number(net.toFixed(2)), unit: 'USD' },
            { key: 'return_multiple', label: 'Total Return Multiple', value: `${(annualGain / investment).toFixed(2)}x`, numericValue: Number((annualGain / investment).toFixed(2)), unit: 'x' },
            { key: 'estimated_payback', label: 'Estimated Payback', value: paybackMonths > 0 ? `${paybackMonths.toFixed(1)} months` : 'N/A', numericValue: Number(paybackMonths.toFixed(2)), unit: 'months' },
          ],
          methodology: 'Net Benefit = Annual Gain − Investment; ROI (%) = (Net Benefit / Investment) × 100; Payback = Investment / (Annual Gain / 12).',
          interpretation: net >= 0
            ? `Initiative yields ${fmtUsd(net)} net annual benefit (${roiPct.toFixed(1)}% ROI) with ${paybackMonths.toFixed(1)}-month payback.`
            : `Projected annual gain does not recover the ${fmtUsd(investment)} investment within 12 months.`,
          assumptionsAndLimitations: ['12-month linear realization assumption; does not apply time-value discounting.'],
        },
      };
    }

    case 'tool-05': {
      const dims = [
        { key: 'dataHygiene', label: 'CRM Data Hygiene' },
        { key: 'workflowDocs', label: 'Workflow Documentation' },
        { key: 'telemetry', label: 'Pipeline Telemetry' },
        { key: 'governance', label: 'AI Governance & Compliance' },
        { key: 'enablement', label: 'Team Enablement' },
        { key: 'execSponsorship', label: 'Executive Sponsorship' },
      ];
      const { normalized, avg, pct } = avgPillars(rawInputs, dims, issues);
      if (issues.length) return { issues };
      const tier = pct >= 75 ? 'AI-Ready' : pct >= 50 ? 'Developing' : 'Foundational';
      return {
        issues,
        output: {
          toolId: 'tool-05',
          toolCode: 'TOOL 05',
          toolName: 'AI Readiness Assessment',
          version: '1.0.0',
          normalizedInputs: normalized,
          primaryLabel: 'AI Readiness Index',
          primaryValue: `${pct} / 100`,
          primaryNumericValue: pct,
          supportingKpis: [
            { key: 'maturity_tier', label: 'Maturity Tier', value: tier },
            { key: 'avg_pillar_score', label: 'Average Pillar Score', value: `${avg.toFixed(1)} / 10`, numericValue: Number(avg.toFixed(2)), unit: '/10' },
          ],
          methodology: 'Equal-weighted mean across 6 AI readiness dimensions (1–10 scale) normalized to 0–100.',
          interpretation: `Organization scores ${pct}/100 (${tier} tier) across data hygiene, governance, telemetry, and enablement.`,
          assumptionsAndLimitations: ['Self-assessed 1–10 pillar ratings; scores reflect respondent inputs.'],
        },
      };
    }

    case 'tool-06': {
      const dims = [
        { key: 'leadCapture', label: 'Lead Capture Automation' },
        { key: 'routing', label: 'Territory & Lead Routing' },
        { key: 'enrichment', label: 'Account Enrichment' },
        { key: 'handoff', label: 'Marketing-to-Sales Handoff' },
        { key: 'crmSync', label: 'CRM Bi-Directional Sync' },
        { key: 'alerts', label: 'Deal Risk Alerts' },
        { key: 'reporting', label: 'Automated Reporting' },
      ];
      const { normalized, pct } = avgPillars(rawInputs, dims, issues);
      if (issues.length) return { issues };
      const band = pct >= 75 ? 'High Automation' : pct >= 50 ? 'Moderate' : 'Manual Heavy';
      return {
        issues,
        output: {
          toolId: 'tool-06',
          toolCode: 'TOOL 06',
          toolName: 'Automation Readiness Assessment',
          version: '1.0.0',
          normalizedInputs: normalized,
          primaryLabel: 'Automation Readiness Score',
          primaryValue: `${pct} / 100`,
          primaryNumericValue: pct,
          supportingKpis: [
            { key: 'readiness_band', label: 'Readiness Band', value: band },
            { key: 'dimensions_audited', label: 'Dimensions Audited', value: '7', numericValue: 7 },
          ],
          methodology: 'Equal-weighted mean across 7 commercial workflow automation dimensions normalized to 0–100.',
          interpretation: `Automation coverage scores ${pct}/100 (${band}).`,
          assumptionsAndLimitations: ['Self-assessed 1–10 ratings across 7 RevOps automation dimensions.'],
        },
      };
    }

    case 'tool-07': {
      const reps = num(rawInputs, 'reps', { min: 1, label: 'Active Sales Reps' }, issues);
      const adminHoursPerWeek = num(rawInputs, 'adminHoursPerWeek', { min: 0, max: 60, label: 'Weekly Non-Selling Admin Hours / Rep' }, issues);
      const hourlyLoadedCost = num(rawInputs, 'hourlyLoadedCost', { min: 1, label: 'Loaded Hourly Cost ($)' }, issues);
      if (issues.length) return { issues };

      const annualWasteHours = reps * adminHoursPerWeek * 50;
      const annualWasteCost = annualWasteHours * hourlyLoadedCost;
      const fteLost = annualWasteHours / 2000;

      return {
        issues,
        output: {
          toolId: 'tool-07',
          toolCode: 'TOOL 07',
          toolName: 'Lean Waste Assessment',
          version: '1.0.0',
          normalizedInputs: { reps, adminHoursPerWeek, hourlyLoadedCost },
          primaryLabel: 'Annualized Selling Waste Cost',
          primaryValue: fmtUsd(annualWasteCost),
          primaryNumericValue: Number(annualWasteCost.toFixed(2)),
          supportingKpis: [
            { key: 'annual_waste_hours', label: 'Annual Non-Selling Hours', value: annualWasteHours.toLocaleString('en-US'), numericValue: annualWasteHours, unit: 'hrs' },
            { key: 'fte_lost', label: 'Equivalent FTE Capacity Lost', value: `${fteLost.toFixed(1)} FTE`, numericValue: Number(fteLost.toFixed(2)), unit: 'FTE' },
          ],
          methodology: 'Annual Waste Hours = Reps × Admin Hours/Week × 50 weeks; Waste Cost = Hours × Loaded Hourly Cost; FTE = Hours / 2000.',
          interpretation: `${reps} reps spending ${adminHoursPerWeek} hrs/wk on admin drag costs ${fmtUsd(annualWasteCost)}/yr (${fteLost.toFixed(1)} FTE).`,
          assumptionsAndLimitations: ['Uses 50 working weeks/year and 2,000 hours/FTE standard benchmark.'],
        },
      };
    }

    case 'tool-08': {
      const dims = [
        { key: 'prospecting', label: 'Prospecting' },
        { key: 'qualification', label: 'Qualification' },
        { key: 'discovery', label: 'Discovery Notes & Sync' },
        { key: 'proposals', label: 'Proposal / CPQ' },
        { key: 'approvals', label: 'Deal Desk Approvals' },
        { key: 'forecasting', label: 'Forecast Rollup' },
        { key: 'onboarding', label: 'Customer Handoff' },
        { key: 'renewals', label: 'Renewal Tracking' },
      ];
      const { normalized, pct } = avgPillars(rawInputs, dims, issues);
      if (issues.length) return { issues };
      const tier = pct >= 75 ? 'Automated' : pct >= 50 ? 'Hybrid' : 'Ad-Hoc';
      return {
        issues,
        output: {
          toolId: 'tool-08',
          toolCode: 'TOOL 08',
          toolName: 'Sales Process Automation Assessment',
          version: '1.0.0',
          normalizedInputs: normalized,
          primaryLabel: 'Process Automation Coverage',
          primaryValue: `${pct}%`,
          primaryNumericValue: pct,
          supportingKpis: [
            { key: 'stages_audited', label: 'Stages Audited', value: '8', numericValue: 8 },
            { key: 'execution_tier', label: 'Execution Tier', value: tier },
          ],
          methodology: 'Mean automation maturity across 8 pipeline stages normalized to percentage.',
          interpretation: `End-to-end pipeline automation coverage is ${pct}% (${tier}).`,
          assumptionsAndLimitations: ['Self-assessed 1–10 stage automation scores.'],
        },
      };
    }

    case 'tool-09': {
      const dims = [
        { key: 'icp', label: 'ICP Definition' },
        { key: 'positioning', label: 'Market Positioning' },
        { key: 'demandGen', label: 'Demand Generation' },
        { key: 'pipelineMgmt', label: 'Pipeline Governance' },
        { key: 'salesPlaybooks', label: 'Sales Playbooks' },
        { key: 'pricing', label: 'Pricing & Packaging' },
        { key: 'revops', label: 'RevOps & Telemetry' },
        { key: 'enablement', label: 'Enablement' },
        { key: 'retention', label: 'NRR & Expansion' },
        { key: 'leadership', label: 'GTM Alignment' },
      ];
      const { normalized, pct } = avgPillars(rawInputs, dims, issues);
      if (issues.length) return { issues };
      const stage = pct >= 75 ? 'Scale-Ready' : pct >= 55 ? 'Growth Stage' : 'Early Stage';
      return {
        issues,
        output: {
          toolId: 'tool-09',
          toolCode: 'TOOL 09',
          toolName: 'GTM Maturity Assessment',
          version: '1.0.0',
          normalizedInputs: normalized,
          primaryLabel: 'GTM Maturity Index',
          primaryValue: `${pct} / 100`,
          primaryNumericValue: pct,
          supportingKpis: [
            { key: 'maturity_stage', label: 'Maturity Stage', value: stage },
            { key: 'dimensions_evaluated', label: 'Dimensions Evaluated', value: '10', numericValue: 10 },
          ],
          methodology: 'Equal-weighted mean across 10 Go-To-Market maturity dimensions normalized to 0–100.',
          interpretation: `GTM maturity benchmarks at ${pct}/100 (${stage}).`,
          assumptionsAndLimitations: ['Self-assessed 1–10 GTM dimension scores.'],
        },
      };
    }

    default:
      issues.push({ field: 'toolId', message: `Unknown tool identifier: ${toolId}` });
      return { issues };
  }
}
