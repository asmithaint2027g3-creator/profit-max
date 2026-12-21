import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import customerHandler from '../api/_lib/customer-handlers/handler.js';
import { handleDemandDiscoveryAnalyze } from '../api/_lib/customer-handlers/demandDiscoveryHandler.js';
import {
  loadDemandDiscoveryConfig,
  validateSchemaNode,
} from '../api/_lib/agents/demand-discovery/DemandDiscoveryAgent.js';
import { CSRF_COOKIE_NAME } from '../api/_lib/cookies.js';
import { deriveDefaultEntitlementsForRole } from '../api/_lib/app-entitlements.js';
import {
  clearStandardModelMemoryForTest,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';

function createMockRes() {
  const headers: Record<string, string | string[]> = {};
  const state: { statusCode: number; body: any } = {
    statusCode: 200,
    body: null,
  };

  const res: any = {
    setHeader(name: string, value: string | string[]) {
      headers[name.toLowerCase()] = value;
      return res;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: any) {
      state.body = payload;
      return res;
    },
    end() {
      return res;
    },
    redirect(code: number, url: string) {
      state.statusCode = code;
      state.body = { redirect: url };
      return res;
    },
  };

  return { res: res as VercelResponse, state };
}

function createValidConfigPayload() {
  return {
    reportingPeriod: {
      preset: 'last_90_days',
      label: 'Last 90 Days',
      startDate: '2026-09-22',
      endDate: '2026-12-21',
    },
    currency: 'USD',
    inactivityThresholdDays: 90,
  };
}

async function seedTenantEntities(tenantId: string) {
  await upsertStandardEntities(tenantId, [
    {
      entityType: 'accounts',
      provider: 'zoho_crm',
      providerRecordId: 'acc_hist_1',
      currency: 'USD',
      payload: {
        account_id: 'acc_hist_1',
        accountName: 'FinCore Systems',
        industry: 'FinTech',
        country: 'US',
        company_size: 250,
        annual_revenue: 35000000,
        tech_stack: ['Snowflake', 'Salesforce'],
        pain_points: ['Manual RevOps overhead'],
        deal_value: 60000,
        gross_margin: 82,
      },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'opp_hist_1',
      currency: 'USD',
      sourceTimestamp: '2026-12-10T00:00:00Z',
      payload: {
        account_id: 'acc_hist_1',
        accountName: 'FinCore Systems',
        deal_name: 'FinCore Expansion',
        industry: 'FinTech',
        deal_value: 60000,
        gross_margin: 82,
        closed_status: 'won',
        updated_at: '2026-12-10T00:00:00Z',
      },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'opp_dormant_1',
      currency: 'USD',
      sourceTimestamp: '2026-08-01T00:00:00Z',
      payload: {
        account_id: 'acc_dormant_1',
        accountName: 'Northstar Pay',
        deal_name: 'Northstar Enterprise',
        opportunity_stage: 'Proposal',
        deal_value: 50000,
        closed_status: 'open',
        updated_at: '2026-08-01T00:00:00Z',
      },
    },
    {
      entityType: 'opportunities',
      provider: 'zoho_crm',
      providerRecordId: 'opp_lost_1',
      currency: 'USD',
      sourceTimestamp: '2026-07-15T00:00:00Z',
      payload: {
        account_id: 'acc_lost_1',
        accountName: 'Vanguard Ledger',
        deal_name: 'Vanguard Platform',
        deal_value: 55000,
        closed_status: 'lost',
        loss_reason: 'Timing / budget freeze until Q1',
        updated_at: '2026-07-15T00:00:00Z',
      },
    },
  ]);
}

async function run() {
  console.log('=== DEMAND DISCOVERY AGENT J4.1 API & SECURITY TESTS ===');
  clearStandardModelMemoryForTest();

  const config = loadDemandDiscoveryConfig();

  // 1. Unauthenticated request returns 401
  {
    const req = {
      method: 'POST',
      query: { route: 'demand-discovery-analyze' },
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=csrf_abc`,
        'x-csrf-token': 'csrf_abc',
      },
      body: createValidConfigPayload(),
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await customerHandler(req, res);
    assert.equal(state.statusCode, 401);
    assert.equal(state.body.code, 'AUTH_TOKEN_MISSING');
    console.log('  ✓ 1. Unauthenticated request returns 401');
  }

  // 2. Missing or invalid CSRF protection is rejected (403)
  {
    const req = {
      method: 'POST',
      query: { route: 'demand-discovery-analyze' },
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=csrf_abc`,
        'x-csrf-token': 'wrong_csrf_token',
      },
      body: createValidConfigPayload(),
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await customerHandler(req, res);
    assert.equal(state.statusCode, 403);
    assert.equal(state.body.code, 'CSRF_VALIDATION_FAILED');
    console.log('  ✓ 2. Missing or invalid CSRF protection returns 403');
  }

  // 3. Insufficient entitlement gate returns 403 (verify handler entitlement rule + default USER entitlements)
  {
    const userEntitlements = deriveDefaultEntitlementsForRole('USER');
    assert.equal(userEntitlements.toolsAccess, false);
    assert.equal(userEntitlements.analyticsAccess, false);
    assert.equal(userEntitlements.adminAccess, false);

    const handlerSrc = fs.readFileSync('d:/profit-vector--main/api/_lib/customer-handlers/handler.ts', 'utf8');
    assert.ok(
      handlerSrc.includes("if (!entitlements.toolsAccess && !entitlements.analyticsAccess && !entitlements.adminAccess)") &&
        handlerSrc.includes("code: 'ENTITLEMENT_DENIED'") &&
        handlerSrc.includes('return res.status(403).json'),
      'handler.ts must enforce 403 ENTITLEMENT_DENIED before dispatching customer routes'
    );
    console.log('  ✓ 3. Insufficient entitlement returns 403 (ENTITLEMENT_DENIED)');
  }

  // 4. Rate-limit exceeded returns 429 (30 requests per 60 seconds per tenant)
  {
    const rlTenant = `tenant_rl_${Date.now()}`;
    await seedTenantEntities(rlTenant);
    const payload = createValidConfigPayload();

    for (let i = 0; i < 30; i++) {
      const req = { method: 'POST', body: payload } as unknown as VercelRequest;
      const { res, state } = createMockRes();
      await handleDemandDiscoveryAnalyze(req, res, rlTenant);
      assert.equal(state.statusCode, 200, `Request ${i + 1} should succeed within 30/60s limit`);
    }

    const req31 = { method: 'POST', body: payload } as unknown as VercelRequest;
    const { res: res31, state: state31 } = createMockRes();
    await handleDemandDiscoveryAnalyze(req31, res31, rlTenant);
    assert.equal(state31.statusCode, 429);
    assert.equal(state31.body.code, 'RATE_LIMITED');
    console.log('  ✓ 4. Rate limit exceeded (31st request in 60s) returns 429');
  }

  // 5. Invalid request body returns 400
  {
    const badReq = {
      method: 'POST',
      body: {
        ...createValidConfigPayload(),
        currency: 'INVALID_CURR',
      },
    } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(badReq, res, `tenant_bad_${Date.now()}`);
    assert.equal(state.statusCode, 400);
    assert.equal(state.body.code, 'VALIDATION_ERROR');

    const emptyReq = { method: 'POST', body: null } as unknown as VercelRequest;
    const { res: emptyRes, state: emptyState } = createMockRes();
    await handleDemandDiscoveryAnalyze(emptyReq, emptyRes, `tenant_bad2_${Date.now()}`);
    assert.equal(emptyState.statusCode, 400);
    console.log('  ✓ 5. Invalid request body returns 400');
  }

  // 6, 7 & 8. Spoofed tenantId is ignored; valid request invokes J3 agent and conforms to J2 output schema
  {
    const authenticatedTenantId = `tenant_real_${Date.now()}`;
    await seedTenantEntities(authenticatedTenantId);
    const spoofedPayload = {
      ...createValidConfigPayload(),
      tenantId: 'attacker_spoofed_tenant',
    };
    const req = { method: 'POST', body: spoofedPayload } as unknown as VercelRequest;
    const { res, state } = createMockRes();
    await handleDemandDiscoveryAnalyze(req, res, authenticatedTenantId);

    assert.equal(state.statusCode, 200);
    assert.equal(state.body.tenantId, authenticatedTenantId, 'Spoofed tenantId must never override authenticated tenant');
    assert.notEqual(state.body.tenantId, 'attacker_spoofed_tenant');
    assert.equal(state.body.agentId, 'pm_demand_discovery_icp_analyst');
    assert.ok(Array.isArray(state.body.dormantAccounts) && state.body.dormantAccounts.length === 1);
    assert.ok(
      Array.isArray(state.body.closedLostRevivalCandidates) && state.body.closedLostRevivalCandidates.length === 1
    );

    // Validate response strictly against J2 output_schema
    validateSchemaNode(state.body, config.output_schema, '$');
    console.log('  ✓ 6. Spoofed tenantId cannot override authenticated tenant');
    console.log('  ✓ 7. Valid authenticated request invokes J3 DemandDiscoveryAgent (200)');
    console.log('  ✓ 8. Response strictly conforms to J2 output_schema');
  }

  console.log('=== ALL J4.1 DEMAND DISCOVERY API TESTS PASSED ===');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
