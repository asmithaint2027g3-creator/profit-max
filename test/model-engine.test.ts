import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evaluateAnalyticalModel } from '../api/_lib/model-engine/evaluators.js';
import { DISABLED_SPEC_REVIEW_MODELS } from '../api/_lib/model-engine/types.js';

function run() {
  console.log('=== PROFITMACHINES 25 ANALYTICAL MODELS TEST SUITE ===');

  // 01 Revenue Velocity Equation
  const m01 = evaluateAnalyticalModel('01', {
    qualifiedOpportunities: 100,
    winRatePct: 25,
    avgContractValue: 40000,
    salesCycleDays: 50,
  });
  assert.equal(Math.round(m01.supportingKpis[0].numericValue!), 20000); // daily
  assert.equal(Math.round(m01.primaryResult.numericValue!), 600000); // monthly (30d)
  console.log('  ✓ Model 01: Revenue Velocity Equation');

  // 02 Funnel Entropy Model
  const m02 = evaluateAnalyticalModel('02', {
    stages: [
      { name: 'Discovery', count: 50 },
      { name: 'Proposal', count: 50 },
    ],
  });
  assert.equal(Number(m02.primaryResult.numericValue!.toFixed(3)), 1.0);
  console.log('  ✓ Model 02: Funnel Entropy Model');

  // 03 Bayesian Win Probability
  const m03 = evaluateAnalyticalModel('03', {
    priorWinPct: 20,
    signalInWonPct: 80,
    overallSignalPct: 40,
  });
  assert.equal(Number(m03.primaryResult.numericValue!.toFixed(1)), 40.0);
  console.log('  ✓ Model 03: Bayesian Win Probability');

  // 04 Markov Sales Funnel Model
  const m04 = evaluateAnalyticalModel('04', {
    steps: 1,
    stages: [
      { name: 'Lead', count: 100, transitionsPct: [50, 50] },
      { name: 'Won', count: 20, transitionsPct: [0, 100] },
    ],
  });
  assert.equal(Number(m04.primaryResult.numericValue!.toFixed(1)), 70.0);
  console.log('  ✓ Model 04: Markov Sales Funnel Model');

  // 05 Pipeline Leakage Function
  const m05 = evaluateAnalyticalModel('05', {
    stages: [{ name: 'Discovery', active: 60, entered: 40, lost: 25 }],
  });
  assert.equal(Number(m05.primaryResult.numericValue!.toFixed(1)), 25.0);
  console.log('  ✓ Model 05: Pipeline Leakage Function');

  // 06 Stage Conversion Elasticity
  const m06 = evaluateAnalyticalModel('06', {
    pctDeltaRevenue: 15,
    pctDeltaConversion: 10,
  });
  assert.equal(Number(m06.primaryResult.numericValue!.toFixed(2)), 1.5);
  console.log('  ✓ Model 06: Stage Conversion Elasticity');

  // 07 Pipeline Coverage Confidence
  const m07 = evaluateAnalyticalModel('07', {
    quotaTarget: 100000,
    deals: [{ name: 'Deal A', value: 200000, winProbabilityPct: 60 }],
  });
  assert.equal(Number(m07.primaryResult.numericValue!.toFixed(2)), 1.2);
  console.log('  ✓ Model 07: Pipeline Coverage Confidence');

  // 08 Sales Cycle Variance
  const m08 = evaluateAnalyticalModel('08', {
    cycleDays: [10, 20, 30],
  });
  assert.equal(Number(m08.supportingKpis[0].numericValue!.toFixed(1)), 20.0);
  assert.equal(Number(m08.supportingKpis[1].numericValue!.toFixed(2)), 66.67);
  console.log('  ✓ Model 08: Sales Cycle Variance');

  // 09 Revenue Forecast Confidence Interval
  const m09 = evaluateAnalyticalModel('09', {
    expectedForecast: 1000000,
    confidenceLevel: '95',
    forecastStdError: 100000,
    sampleSize: 25,
  });
  assert.equal(Math.round(m09.supportingKpis[3].numericValue!), 39200); // 1.96 * (100000 / 5)
  console.log('  ✓ Model 09: Revenue Forecast Confidence Interval');

  // 10 Monte Carlo Revenue Simulation
  const m10 = evaluateAnalyticalModel('10', {
    iterations: 200,
    deals: [{ name: 'Deal 1', value: 100000, winProbabilityPct: 100 }],
  });
  assert.equal(Math.round(m10.primaryResult.numericValue!), 100000);
  console.log('  ✓ Model 10: Monte Carlo Revenue Simulation');

  // 11 Expected Revenue Value
  const m11 = evaluateAnalyticalModel('11', {
    deals: [{ name: 'Opp 1', acv: 150000, winProbabilityPct: 40 }],
  });
  assert.equal(Math.round(m11.primaryResult.numericValue!), 60000);
  console.log('  ✓ Model 11: Expected Revenue Value (ERV)');

  // 13 Lead Decay Function
  const m13 = evaluateAnalyticalModel('13', {
    initialValue: 100,
    decayRate: 0,
    elapsedTime: 5,
  });
  assert.equal(Number(m13.primaryResult.numericValue!.toFixed(2)), 100.0);
  console.log('  ✓ Model 13: Lead Decay Function');

  // 14 CRM Data Decay Index
  const m14 = evaluateAnalyticalModel('14', {
    totalRecords: 1000,
    invalidRecords: 100,
    departedContacts: 50,
    staleRecords: 50,
  });
  assert.equal(Number(m14.primaryResult.numericValue!.toFixed(1)), 20.0);
  console.log('  ✓ Model 14: CRM Data Decay Index');

  // 15 Customer Lifetime Value (Probabilistic)
  const m15 = evaluateAnalyticalModel('15', {
    discountRatePct: 0,
    periods: [
      { revenue: 10000, grossMarginPct: 80, survivalRatePct: 100 },
      { revenue: 10000, grossMarginPct: 80, survivalRatePct: 50 },
    ],
  });
  assert.equal(Math.round(m15.primaryResult.numericValue!), 12000);
  console.log('  ✓ Model 15: Customer Lifetime Value (Probabilistic)');

  // 16 Marketing Attribution Model (Shapley Value)
  const m16 = evaluateAnalyticalModel('16', {
    channels: ['A', 'B'],
    coalitions: { A: 100, B: 100, 'A+B': 300 },
  });
  assert.equal(Math.round(m16.primaryResult.numericValue!), 300);
  assert.equal(Math.round(m16.supportingKpis[0].numericValue!), 150);
  console.log('  ✓ Model 16: Marketing Attribution Model (Shapley Value)');

  // 17 Customer Acquisition Efficiency
  const m17 = evaluateAnalyticalModel('17', { clv: 90000, cac: 30000 });
  assert.equal(Number(m17.primaryResult.numericValue!.toFixed(2)), 3.0);
  console.log('  ✓ Model 17: Customer Acquisition Efficiency');

  // 18 Virality Coefficient
  const m18 = evaluateAnalyticalModel('18', {
    invitesPerCustomer: 4,
    inviteConversionPct: 25,
    initialCustomers: 100,
  });
  assert.equal(Number(m18.primaryResult.numericValue!.toFixed(2)), 1.0);
  console.log('  ✓ Model 18: Virality Coefficient');

  // 23 Next Best Action Score
  const m23 = evaluateAnalyticalModel('23', {
    actions: [{ name: 'Briefing', successProbabilityPct: 50, valueImpact: 100000, executionCost: 5000 }],
  });
  assert.equal(Math.round(m23.primaryResult.numericValue!), 45000);
  console.log('  ✓ Model 23: Next Best Action Score');

  // 7 Disabled Models must reject calculation
  for (const code of DISABLED_SPEC_REVIEW_MODELS) {
    assert.throws(
      () => evaluateAnalyticalModel(code, {}),
      /Specification Review Required/
    );
  }
  console.log('  ✓ Models 12, 19, 20, 21, 22, 24, 25 enforce Specification Review Required');

  // Validation guards
  assert.throws(
    () => evaluateAnalyticalModel('01', { qualifiedOpportunities: 10, winRatePct: 20, avgContractValue: 1000, salesCycleDays: 0 }),
    /greater than zero/
  );
  assert.throws(
    () => evaluateAnalyticalModel('03', { priorWinPct: 50, signalInWonPct: 80, overallSignalPct: 20 }),
    /Inconsistent probabilities/
  );
  assert.throws(
    () => evaluateAnalyticalModel('14', { totalRecords: 100, invalidRecords: 80, departedContacts: 30, staleRecords: 0 }),
    /cannot exceed Total CRM Records/
  );
  console.log('  ✓ Input validation & division-by-zero guards');

  // Zero formula exposure in UI
  const pageSrc = fs.readFileSync('src/app/pages/resources-hub/AnalyticsDecisionSciencePage.tsx', 'utf8');
  assert.ok(
    !pageSrc.includes('m.equation') &&
      !pageSrc.includes('Equation Variables & Units') &&
      !pageSrc.includes('Example Calculation & Operational Step-Through'),
    'User-facing page must not expose equations or calculation walkthroughs'
  );
  console.log('  ✓ Zero formula exposure verified in AnalyticsDecisionSciencePage.tsx');

  console.log('=== ALL 25 MODEL ENGINE TESTS PASSED ===');
}

run();
