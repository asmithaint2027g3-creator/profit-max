import assert from 'node:assert/strict';
import { executeCalculation } from '../api/_lib/calculation-engine/index.js';

function run() {
  console.log('=== COMMON CALCULATION ENGINE TEST SUITE ===');

  // TOOL 01: Revenue Calculator
  const t01 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-01',
    inputData: { opportunities: 40, winRate: 25, acv: 20000 },
  });
  assert.equal(t01.executionStatus, 'COMPLETED');
  assert.equal(t01.calculationResult?.primaryNumericValue, 2400000); // 40 * 0.25 * 20000 * 12
  console.log('  ✓ TOOL 01: Revenue Calculator');

  // TOOL 02: Sales Velocity Calculator
  const t02 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-02',
    inputData: { opportunities: 60, winRate: 25, acv: 40000, cycleDays: 50 },
  });
  assert.equal(t02.executionStatus, 'COMPLETED');
  assert.equal(t02.calculationResult?.primaryNumericValue, 12000); // (60 * 0.25 * 40000)/50
  console.log('  ✓ TOOL 02: Sales Velocity Calculator');

  // TOOL 03: CAC / LTV Calculator
  const t03 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-03',
    inputData: {
      salesMarketingSpend: 100000,
      newCustomers: 20,
      arpaMonthly: 1000,
      grossMargin: 80,
      monthlyChurn: 2,
    },
  });
  // CAC = 5000, GM/mo = 800, LTV = 800/0.02 = 40000, LTV:CAC = 8.0, Payback = 6.25 mo
  assert.equal(t03.executionStatus, 'COMPLETED');
  assert.equal(t03.calculationResult?.primaryNumericValue, 8);
  assert.equal(t03.calculationResult?.supportingKpis[0].numericValue, 5000);
  assert.equal(t03.calculationResult?.supportingKpis[1].numericValue, 40000);
  assert.equal(t03.calculationResult?.supportingKpis[2].numericValue, 6.25);
  console.log('  ✓ TOOL 03: CAC / LTV Calculator');

  // TOOL 04: ROI Calculator
  const t04 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-04',
    inputData: { investment: 50000, annualGain: 200000 },
  });
  assert.equal(t04.executionStatus, 'COMPLETED');
  assert.equal(t04.calculationResult?.primaryNumericValue, 300); // (150k/50k)*100
  console.log('  ✓ TOOL 04: ROI Calculator');

  // TOOL 05..09: Readiness & Maturity Diagnostics
  const t05 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-05',
    inputData: { dataHygiene: 8, workflowDocs: 8, telemetry: 8, governance: 8, enablement: 8, execSponsorship: 8 },
  });
  assert.equal(t05.calculationResult?.primaryNumericValue, 80);

  const t06 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-06',
    inputData: { leadCapture: 5, routing: 5, enrichment: 5, handoff: 5, crmSync: 5, alerts: 5, reporting: 5 },
  });
  assert.equal(t06.calculationResult?.primaryNumericValue, 50);

  const t07 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-07',
    inputData: { reps: 10, adminHoursPerWeek: 10, hourlyLoadedCost: 50 },
  });
  assert.equal(t07.calculationResult?.primaryNumericValue, 250000); // 10*10*50*50

  const t08 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-08',
    inputData: { prospecting: 7, qualification: 7, discovery: 7, proposals: 7, approvals: 7, forecasting: 7, onboarding: 7, renewals: 7 },
  });
  assert.equal(t08.calculationResult?.primaryNumericValue, 70);

  const t09 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-09',
    inputData: {
      icp: 6, positioning: 6, demandGen: 6, pipelineMgmt: 6, salesPlaybooks: 6,
      pricing: 6, revops: 6, enablement: 6, retention: 6, leadership: 6,
    },
  });
  assert.equal(t09.calculationResult?.primaryNumericValue, 60);
  console.log('  ✓ TOOLS 05–09: All Diagnostic Assessments');

  // Revenue Intelligence: Marketing Debt -> Revenue Gap
  const md = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'revenue_intelligence',
    toolOrModelId: 'rev-debt-01',
    inputSource: 'scenario_assumption',
    inputData: {
      potentialRevenue: 10000000,
      contributionMarginPct: 45,
      gapAwareness: 15,
      gapUtility: 10,
      gapBrand: 8,
      gapReputation: 7,
      gapPipeline: 12,
    },
  });
  // Mean of (15,10,8,7,12) = 52/5 = 10.4% -> Ra = 8,960,000, Gap = 1,040,000, Recoverable Profit = 468,000
  assert.equal(md.executionStatus, 'COMPLETED');
  assert.equal(md.dataClassification, 'USER_ASSUMPTIONS');
  assert.equal(md.calculationResult?.primaryNumericValue, 10.4);
  assert.equal(md.calculationResult?.extra?.realizedRevenue, 8960000);
  assert.equal(md.calculationResult?.extra?.revenueGap, 1040000);
  assert.equal(md.calculationResult?.extra?.recoverableProfit, 468000);
  assert.equal(md.calculationResult?.charts.length, 4);
  console.log('  ✓ REV-DEBT-01: Marketing Debt -> Revenue Gap');

  // Analytical Model via Common Engine (Enabled vs Disabled)
  const m01 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'model',
    toolOrModelId: '01',
    inputData: { qualifiedOpportunities: 100, winRatePct: 25, avgContractValue: 40000, salesCycleDays: 50 },
  });
  assert.equal(m01.executionStatus, 'COMPLETED');
  assert.equal(m01.dataClassification, 'MODEL_ESTIMATE');

  const m12 = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'model',
    toolOrModelId: '12',
    inputData: {},
  });
  assert.equal(m12.executionStatus, 'DISABLED_SPEC_REVIEW');
  assert.equal(m12.calculationResult, null);
  console.log('  ✓ Common Engine Model Routing & Disabled Spec-Review Guard');

  // Validation & Division-by-zero Guards
  const invalidZeroCycle = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-02',
    inputData: { opportunities: 10, winRate: 20, acv: 10000, cycleDays: 0 },
  });
  assert.equal(invalidZeroCycle.executionStatus, 'VALIDATION_ERROR');
  assert.equal(invalidZeroCycle.calculationResult, null);

  const missingField = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'tool',
    toolOrModelId: 'tool-01',
    inputData: { opportunities: 10, winRate: 20 },
  });
  assert.equal(missingField.executionStatus, 'VALIDATION_ERROR');

  const invalidZeroWeights = executeCalculation({
    tenantId: 'tenant-test',
    engineKind: 'revenue_intelligence',
    toolOrModelId: 'rev-debt-01',
    inputData: {
      potentialRevenue: 1000000,
      contributionMarginPct: 40,
      gapAwareness: 10,
      gapUtility: 10,
      gapBrand: 10,
      gapReputation: 10,
      gapPipeline: 10,
      weightA: 0, weightU: 0, weightB: 0, weightR: 0, weightP: 0,
    },
  });
  assert.equal(invalidZeroWeights.executionStatus, 'VALIDATION_ERROR');
  console.log('  ✓ Input Validation & Division-by-Zero Guards');

  console.log('=== ALL COMMON CALCULATION ENGINE TESTS PASSED ===');
}

run();
