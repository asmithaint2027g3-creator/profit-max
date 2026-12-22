import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  AgentValidationError,
  DemandDiscoveryAgent,
  validateDemandDiscoveryInput,
} from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';

function makeBaseInput(overrides: Record<string, unknown> = {}) {
  return {
    tenantId: 'tenant_icp_weights',
    currency: 'USD',
    isDemoMode: false,
    inactivityThresholdDays: 90,
    referenceDateIso: '2026-12-22',
    reportingPeriod: {
      preset: 'last_90_days',
      label: 'Last 90 Days',
      startDate: '2026-09-23',
      endDate: '2026-12-22',
    },
    historicalOpportunities: [
      { accountName: 'Won SaaS 1', industry: 'SaaS', country: 'USA', deal_value: 50000, closed_status: 'won' },
      { accountName: 'Won SaaS 2', industry: 'SaaS', country: 'USA', deal_value: 60000, closed_status: 'won' },
      { accountName: 'Lost Fin 1', industry: 'FinTech', country: 'UK', deal_value: 40000, closed_status: 'lost', loss_reason: 'Budget freeze' },
    ],
    accounts: [
      { accountName: 'Target Alpha', industry: 'SaaS', country: 'USA', deal_value: 55000 },
      { accountName: 'Target Beta', industry: 'FinTech', country: 'UK', deal_value: 35000 },
      { accountName: 'Target Empty' },
    ],
    technographicSignals: [
      { accountName: 'Won SaaS 1', tech_stack: ['Snowflake'] },
      { accountName: 'Target Alpha', tech_stack: ['Snowflake'] },
    ],
    painSignals: [
      { accountName: 'Target Alpha', pain_points: ['Budget freeze'] },
      { accountName: 'Target Beta', pain_points: ['Budget freeze'] },
    ],
    ...overrides,
  };
}

async function run() {
  console.log('=== DEMAND DISCOVERY ICP WEIGHT CONFIGURATION TESTS ===');

  const panelSrc = fs.readFileSync(
    'd:/profit-vector--main/apps/customer/src/components/DemandDiscoveryPanel.tsx',
    'utf8'
  );
  const jsonCfg = JSON.parse(
    fs.readFileSync('d:/profit-vector--main/agents/demand-discovery/demand-discovery-agent.json', 'utf8')
  );

  // 1. Default weights are 35/15/20/30 in both JSON and UI
  assert.deepEqual(jsonCfg.context.configurable_parameters.scoringWeights.default_draft_weights, {
    firmographic: 0.35,
    technographic: 0.15,
    business_pain: 0.2,
    commercial_economics: 0.3,
  });
  assert.ok(
    panelSrc.includes('firmographic: 35') &&
      panelSrc.includes('technographic: 15') &&
      panelSrc.includes('business_pain: 20') &&
      panelSrc.includes('commercial_economics: 30'),
    'UI defaults must match 35/15/20/30'
  );
  console.log('  ✓ 1. Default weights aligned to 35/15/20/30');

  // 2. Valid custom weights accepted (including 0% on a dimension when total = 100%, and decimal 1.0)
  validateDemandDiscoveryInput(
    makeBaseInput({ scoringWeights: { firmographic: 50, technographic: 0, business_pain: 25, commercial_economics: 25 } })
  );
  validateDemandDiscoveryInput(
    makeBaseInput({ scoringWeights: { firmographic: 0.4, technographic: 0.2, business_pain: 0.2, commercial_economics: 0.2 } })
  );
  console.log('  ✓ 2. Valid custom percentage (including 0%) and decimal weights accepted');

  // 3. Invalid totals rejected
  assert.throws(
    () =>
      validateDemandDiscoveryInput(
        makeBaseInput({ scoringWeights: { firmographic: 0, technographic: 20, business_pain: 25, commercial_economics: 25 } })
      ),
    (err: any) => err instanceof AgentValidationError && err.status === 400
  );
  console.log('  ✓ 3. Invalid totals (e.g. 70%) rejected with 400');

  // 4. Negative values rejected
  assert.throws(
    () =>
      validateDemandDiscoveryInput(
        makeBaseInput({ scoringWeights: { firmographic: -10, technographic: 40, business_pain: 35, commercial_economics: 35 } })
      ),
    (err: any) => err instanceof AgentValidationError && err.status === 400
  );
  console.log('  ✓ 4. Negative weights rejected with 400');

  // 5. NaN and Infinity rejected
  for (const badVal of [NaN, Infinity, -Infinity]) {
    assert.throws(
      () =>
        validateDemandDiscoveryInput(
          makeBaseInput({ scoringWeights: { firmographic: badVal, technographic: 20, business_pain: 40, commercial_economics: 40 } })
        ),
      (err: any) => err instanceof AgentValidationError && err.status === 400
    );
  }
  console.log('  ✓ 5. NaN and Infinity rejected with 400');

  // 6. Missing or extra dimensions rejected
  assert.throws(
    () =>
      validateDemandDiscoveryInput(
        makeBaseInput({ scoringWeights: { firmographic: 50, technographic: 50 } })
      ),
    (err: any) => err instanceof AgentValidationError && err.status === 400
  );
  assert.throws(
    () =>
      validateDemandDiscoveryInput(
        makeBaseInput({
          scoringWeights: { firmographic: 25, technographic: 25, business_pain: 25, commercial_economics: 25, extra: 0 },
        })
      ),
    (err: any) => err instanceof AgentValidationError && err.status === 400
  );
  console.log('  ✓ 6. Missing or extra dimensions rejected with 400');

  // 7 & 8. UI Reset to Default, dimension explanations, guidance text, and preserved weights when collapsed
  assert.ok(panelSrc.includes('Reset to Default') && panelSrc.includes('DEFAULT_SCORING_WEIGHTS'));
  assert.ok(panelSrc.includes('scoringWeights: weights,'), 'Must always send weights state even when collapsed');
  assert.ok(panelSrc.includes('Industry, company size, revenue and geography.'));
  assert.ok(panelSrc.includes('ICP weights define how important each characteristic is'));
  console.log('  ✓ 7 & 8. Reset to Default, guidance text, and preserved weights on collapse verified');

  // 9 & 10. Customer overrides actually change calculated fitScore; missing evidence remains null / UNSCORED
  const agent = new DemandDiscoveryAgent();
  const firmographicHeavy = await agent.analyze(
    makeBaseInput({
      scoringWeights: { firmographic: 100, technographic: 0, business_pain: 0, commercial_economics: 0 },
    })
  );
  const painHeavy = await agent.analyze(
    makeBaseInput({
      scoringWeights: { firmographic: 0, technographic: 0, business_pain: 100, commercial_economics: 0 },
    })
  );
  const betaFirmo = firmographicHeavy.prioritizedAccounts.find((a: any) => a.accountName === 'Target Beta');
  const betaPain = painHeavy.prioritizedAccounts.find((a: any) => a.accountName === 'Target Beta');
  assert.equal(betaFirmo.fitScore, 0);
  assert.equal(betaPain.fitScore, 100);
  assert.notEqual(betaFirmo.fitScore, betaPain.fitScore);

  const emptyAcc = firmographicHeavy.prioritizedAccounts.find((a: any) => a.accountName === 'Target Empty');
  assert.equal(emptyAcc.fitScore, null);
  assert.equal(emptyAcc.priorityTier, 'UNSCORED');
  console.log('  ✓ 9 & 10. Overrides change fitScore (0 vs 100); missing evidence stays null / UNSCORED');

  console.log('=== ALL ICP WEIGHT CONFIGURATION TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
