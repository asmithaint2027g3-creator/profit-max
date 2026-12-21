import assert from 'node:assert/strict';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { loadDemandDiscoveryAgentData } from '../api/_lib/customer-handlers/demandDiscoveryDataAdapter.js';
import { handleDemandDiscoveryAnalyze } from '../api/_lib/customer-handlers/demandDiscoveryHandler.js';
import { VIHANA_DEMO_TENANT_ID } from '../api/_lib/customer-handlers/demoDataset.js';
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
    preset: 'last_90_days',
    label: 'Last 90 Days',
    startDate: '2026-09-22',
    endDate: '2026-12-21',
  },
  currency: 'USD',
  inactivityThresholdDays: 90,
};

async function run() {
  console.log('=== DEMAND DISCOVERY AGENT J4.2 DATA RETRIEVAL TESTS ===');
  const schemaConfig = loadDemandDiscoveryConfig();

  // 1 & 2. Tenant A and Tenant B isolation
  clearStandardModelMemoryForTest();
  await upsertStandardEntities('tenant_alpha', [
    {
      entityType: 'accounts',
      provider: 'zoho_crm',
      providerRecordId: 'a1',
      currency: 'USD',
      payload: { account_id: 'a1', accountName: 'Alpha Corp', industry: 'SaaS', country: 'US', deal_value: 45000 },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'oa1',
      currency: 'USD',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: { account_id: 'a1', accountName: 'Alpha Corp', deal_value: 45000, closed_status: 'won' },
    },
  ]);
  await upsertStandardEntities('tenant_beta', [
    {
      entityType: 'accounts',
      provider: 'hubspot',
      providerRecordId: 'b1',
      currency: 'USD',
      payload: { account_id: 'b1', accountName: 'Beta Logistics', industry: 'Logistics', country: 'UK', deal_value: 90000 },
    },
  ]);

  const dataA = await loadDemandDiscoveryAgentData('tenant_alpha', { nowIso: '2026-12-21T00:00:00Z' });
  const dataB = await loadDemandDiscoveryAgentData('tenant_beta', { nowIso: '2026-12-21T00:00:00Z' });
  assert.equal(dataA.accounts.length, 1);
  assert.equal(dataA.accounts[0].accountName, 'Alpha Corp');
  assert.equal(dataB.accounts.length, 1);
  assert.equal(dataB.accounts[0].accountName, 'Beta Logistics');
  assert.ok(!dataA.accounts.some((a) => a.accountName === 'Beta Logistics'));
  console.log('  ✓ 1 & 2. Strict tenant isolation between Customer A and Customer B');

  // 3. Empty tenant returns UNAVAILABLE + dataGaps
  {
    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, 'tenant_empty_xyz');
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.dataClassification, 'UNAVAILABLE');
    assert.ok(Array.isArray(state.body.dataGaps) && state.body.dataGaps.length > 0);
    validateSchemaNode(state.body, schemaConfig.output_schema, '$');
    console.log('  ✓ 3. Empty tenant returns UNAVAILABLE with explicit dataGaps');
  }

  // 4. Missing optional fields remain missing (never coerced to 0 or fabricated)
  {
    clearStandardModelMemoryForTest();
    await upsertStandardEntities('tenant_sparse', [
      {
        entityType: 'companies',
        provider: 'google_sheets',
        providerRecordId: 'comp_1',
        currency: 'USD',
        payload: { accountName: 'Sparse Co', industry: 'Healthcare' },
      },
    ]);
    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, 'tenant_sparse');
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.icpProfile.technographic.available, false);
    assert.equal(state.body.icpProfile.businessPain.available, false);
    assert.equal(state.body.prioritizedAccounts[0].dealValue, null);
    assert.ok(!state.body.prioritizedAccounts[0].availableLayersUsed.includes('technographic'));
    console.log('  ✓ 4. Missing optional fields remain null/unavailable and are never fabricated');
  }

  // 5, 6 & 7. Mixed CRM/Sheet/Activities mapping + separate Dormant & Closed-Lost revival
  {
    clearStandardModelMemoryForTest();
    await upsertStandardEntities('tenant_mixed', [
      {
        entityType: 'accounts',
        provider: 'hubspot',
        providerRecordId: 'hm_1',
        currency: 'USD',
        payload: {
          account_id: 'hm_1',
          accountName: 'CloudPeak AI',
          industry: 'SaaS',
          country: 'US',
          tech_stack: ['Snowflake', 'AWS'],
          pain_points: ['Margin pressure'],
          deal_value: 75000,
          gross_margin: 82,
        },
      },
      {
        entityType: 'customers',
        provider: 'salesforce',
        providerRecordId: 'sf_c1',
        currency: 'USD',
        payload: { account_id: 'sf_c1', accountName: 'Apex Retail', industry: 'Retail', country: 'CA' },
      },
      {
        entityType: 'leads',
        provider: 'google_sheets',
        providerRecordId: 'gs_l1',
        currency: 'USD',
        payload: { accountName: 'Nova Health', industry: 'Healthcare', country: 'US' },
      },
      {
        entityType: 'opportunities',
        provider: 'zoho_crm',
        providerRecordId: 'opp_won_1',
        currency: 'USD',
        sourceTimestamp: '2026-12-15T00:00:00Z',
        payload: {
          account_id: 'hm_1',
          accountName: 'CloudPeak AI',
          deal_value: 75000,
          gross_margin: 82,
          closed_status: 'won',
        },
      },
      {
        entityType: 'opportunities',
        provider: 'hubspot',
        providerRecordId: 'opp_dormant_1',
        currency: 'USD',
        sourceTimestamp: '2026-07-01T00:00:00Z',
        payload: {
          account_id: 'sf_c1',
          accountName: 'Apex Retail',
          opportunity_stage: 'Negotiation',
          deal_value: 60000,
          closed_status: 'open',
          last_activity_at: '2026-07-01T00:00:00Z',
        },
      },
      {
        entityType: 'activities',
        provider: 'hubspot',
        providerRecordId: 'act_1',
        sourceTimestamp: '2026-08-01T00:00:00Z',
        payload: { opportunity_id: 'opp_dormant_1', account_id: 'sf_c1', last_activity_at: '2026-08-01T00:00:00Z' },
      },
      {
        entityType: 'opportunities',
        provider: 'salesforce',
        providerRecordId: 'opp_lost_1',
        currency: 'USD',
        sourceTimestamp: '2026-06-20T00:00:00Z',
        payload: {
          accountName: 'Nova Health',
          deal_value: 40000,
          closed_status: 'lost',
          loss_reason: 'Budget freeze until Q1',
          actual_close_date: '2026-06-20',
        },
      },
    ]);

    const req = { method: 'POST', body: VALID_CONFIG } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, 'tenant_mixed');
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.dataClassification, 'PARTIAL_DATA');
    assert.equal(state.body.dormantAccounts.length, 1);
    assert.equal(state.body.dormantAccounts[0].accountName, 'Apex Retail');
    assert.equal(state.body.closedLostRevivalCandidates.length, 1);
    assert.equal(state.body.closedLostRevivalCandidates[0].accountName, 'Nova Health');
    assert.equal(state.body.closedLostRevivalCandidates[0].revivalSuitability, 'HIGH');
    validateSchemaNode(state.body, schemaConfig.output_schema, '$');
    console.log('  ✓ 5, 6 & 7. Mixed CRM/Sheet/Activities mapped; dormant & closed-lost kept separate');
  }

  // 8. Client-supplied accounts, historicalOpportunities, tenantId, and isDemoMode cannot override server data
  {
    const req = {
      method: 'POST',
      body: {
        ...VALID_CONFIG,
        tenantId: 'attacker_id',
        isDemoMode: true,
        dataClassification: 'DEMO_DATA',
        accounts: [{ accountName: 'Injected Fake Corp', industry: 'Crypto', deal_value: 9999999 }],
        historicalOpportunities: [{ accountName: 'Injected Fake Corp', closed_status: 'won', deal_value: 9999999 }],
      },
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, 'tenant_mixed');
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.tenantId, 'tenant_mixed');
    assert.equal(state.body.dataClassification, 'PARTIAL_DATA');
    assert.ok(
      !state.body.prioritizedAccounts.some((a: any) => a.accountName === 'Injected Fake Corp'),
      'Client-supplied accounts must be ignored'
    );
    console.log('  ✓ 8. Client-supplied accounts, opportunities, tenantId & demo flags cannot override server data');
  }

  // 9. Demo data classification for Vihaana_V
  {
    clearStandardModelMemoryForTest();
    await upsertStandardEntities(VIHANA_DEMO_TENANT_ID, [
      {
        entityType: 'accounts',
        provider: 'manual',
        providerRecordId: 'v1',
        currency: 'INR',
        payload: { accountName: 'Vihana Demo Client', industry: 'Manufacturing', dataClassification: 'DEMO_DATA' },
      },
    ]);
    const req = {
      method: 'POST',
      body: { ...VALID_CONFIG, currency: 'INR' },
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, VIHANA_DEMO_TENANT_ID);
    assert.equal(state.statusCode, 200);
    assert.equal(state.body.dataClassification, 'DEMO_DATA');
    console.log('  ✓ 9. Demo data correctly classified as DEMO_DATA');
  }

  console.log('=== ALL J4.2 DEMAND DISCOVERY DATA RETRIEVAL TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
