import assert from 'node:assert/strict';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  buildVihanaDemoAgentEntities,
  VIHANA_DEMO_TENANT_ID,
} from '../api/_lib/customer-handlers/demoDataset.js';
import { loadDemandDiscoveryAgentData } from '../api/_lib/customer-handlers/demandDiscoveryDataAdapter.js';
import { handleDemandDiscoveryAnalyze } from '../api/_lib/customer-handlers/demandDiscoveryHandler.js';
import { clearStandardModelMemoryForTest } from '../api/_lib/customer-handlers/standardBusinessModel.js';
import {
  loadDemandDiscoveryConfig,
  validateSchemaNode,
} from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';

function createMockRes() {
  const state: { statusCode: number; body: any } = { statusCode: 200, body: null };
  const res: any = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: any) {
      state.body = payload;
      return res;
    },
  };
  return { res: res as VercelResponse, state };
}

const VALID_CONFIG = {
  reportingPeriod: {
    preset: 'last_year',
    label: 'Last 12 Months',
    startDate: '2025-12-21',
    endDate: '2026-12-21',
  },
  currency: 'INR',
  inactivityThresholdDays: 90,
};

async function run() {
  console.log('=== DEMAND DISCOVERY VIHANA DEMO DATA INTEGRATION TESTS ===');
  const schemaConfig = loadDemandDiscoveryConfig();
  clearStandardModelMemoryForTest();

  // 1. Direct builder isolation & determinism
  assert.equal(buildVihanaDemoAgentEntities('real_tenant_123'), null);
  assert.equal(buildVihanaDemoAgentEntities('vihaana_v'), null, 'Must match exact Vihaana_V tenant ID');
  const d1 = buildVihanaDemoAgentEntities(VIHANA_DEMO_TENANT_ID, '2026-12-21');
  const d2 = buildVihanaDemoAgentEntities(VIHANA_DEMO_TENANT_ID, '2026-12-21');
  assert.ok(d1 && d2);
  assert.equal(d1.accounts.length, 30);
  assert.equal(d1.opportunities.length, 50);
  assert.deepEqual(d1, d2, 'Vihana demo builder must be deterministic');
  console.log('  ✓ 1. Deterministic Vihana-only builder & strict exact-match isolation');

  // 2. End-to-end handler execution for Vihaana_V with 0 Supabase records
  {
    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, VIHANA_DEMO_TENANT_ID);

    assert.equal(state.statusCode, 200);
    assert.equal(state.body.tenantId, VIHANA_DEMO_TENANT_ID);
    assert.equal(state.body.dataClassification, 'DEMO_DATA');
    assert.equal(state.body.icpProfile.scoringConfigStatus, 'PENDING_BUSINESS_APPROVAL');
    assert.equal(state.body.icpProfile.firmographic.available, true);
    assert.equal(state.body.icpProfile.technographic.available, true);
    assert.equal(state.body.icpProfile.businessPain.available, true);
    assert.equal(state.body.icpProfile.commercialEconomics.available, true);
    assert.equal(state.body.prioritizedAccounts.length, 30);
    assert.ok(state.body.dormantAccounts.length > 0, 'Must detect dormant active accounts');
    assert.ok(state.body.closedLostRevivalCandidates.length > 0, 'Must evaluate closed-lost revival candidates');
    assert.ok(state.body.insights.length > 0, 'Must generate grounded insights');
    validateSchemaNode(state.body, schemaConfig.output_schema, '$');
    console.log(
      `  ✓ 2. Vihaana_V E2E: ${state.body.prioritizedAccounts.length} accounts, ${state.body.dormantAccounts.length} dormant, ${state.body.closedLostRevivalCandidates.length} closed-lost, 4 ICP layers active`
    );
  }

  // 3. Real non-Vihana empty tenant MUST still receive UNAVAILABLE (never Vihana demo data)
  {
    const emptyData = await loadDemandDiscoveryAgentData('real_customer_no_data');
    assert.equal(emptyData.accounts.length, 0);
    assert.equal(emptyData.historicalOpportunities.length, 0);
    assert.equal(emptyData.isDemoMode, false);
    assert.equal(emptyData.dataClassification, 'UNAVAILABLE');

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, 'real_customer_no_data');
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.dataClassification, 'UNAVAILABLE');
    assert.equal(state.body.prioritizedAccounts.length, 0);
    assert.equal(state.body.dormantAccounts.length, 0);
    assert.equal(state.body.closedLostRevivalCandidates.length, 0);
    assert.ok(state.body.dataGaps.length >= 4);
    console.log('  ✓ 3. Non-Vihana empty tenant receives UNAVAILABLE and never Vihana demo data');
  }

  console.log('=== ALL VIHANA DEMO DATA INTEGRATION TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
