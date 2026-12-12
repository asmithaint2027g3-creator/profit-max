import assert from 'node:assert/strict';
import {
  clearCrmConnectorsMemoryForTest,
  consumeCrmOAuthState,
  createCrmOAuthState,
  disconnectCrmProvider,
  exchangeCrmAuthCode,
  getCrmIntegrationState,
  getValidCrmAccessToken,
  saveCrmConnection,
} from '../api/_lib/customer-handlers/crmConnectors';
import {
  clearHubSpotSyncMemoryForTest,
  syncHubSpotAccount,
} from '../api/_lib/customer-handlers/hubspotSync';
import { buildProviderAuthorizeUrl, PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel';
import {
  DEFAULT_SHARED_DOMAIN_FILTERS,
  evaluateDomainIntelligence,
} from '../apps/customer/src/lib/domainFilterEngine';
import { SUBMENU_DASHBOARDS } from '../apps/customer/src/lib/submenuDashboardConfig';

async function runTest(name: string, fn: () => Promise<void> | void) {
  await fn();
  console.log(`PASS: ${name}`);
}

process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY || 'hubspot-test-encryption-key-32-chars!!';
process.env.HUBSPOT_CLIENT_ID = 'hs-test-client-id';
process.env.HUBSPOT_CLIENT_SECRET = 'hs-test-client-secret';
process.env.HUBSPOT_REDIRECT_URI = 'https://profit-max-delta.vercel.app/api/customer?route=hubspot-callback';

function mockJsonResponse(body: any, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

async function main() {
  await runTest('OAuth authorization URL includes all 7 read-only scopes and state', async () => {
    const scopes = PROVIDER_CATALOG.hubspot.oauthScopes;
    for (const s of [
      'crm.objects.contacts.read',
      'crm.objects.companies.read',
      'crm.objects.deals.read',
      'crm.objects.owners.read',
      'crm.schemas.contacts.read',
      'crm.schemas.companies.read',
      'crm.schemas.deals.read',
    ]) {
      assert.ok(scopes.includes(s), `Missing HubSpot scope: ${s}`);
    }
    const auth = buildProviderAuthorizeUrl('hubspot', 'state-1234567890123456');
    assert.ok(auth.url);
    assert.ok(auth.url.includes('https://app.hubspot.com/oauth/authorize'));
    assert.ok(auth.url.includes('crm.objects.owners.read'));
  });

  await runTest('Single-use OAuth state enforces tenant/user binding and replay protection', async () => {
    clearCrmConnectorsMemoryForTest();
    const state = await createCrmOAuthState('hubspot', 'user-a', 'tenant-a');
    const wrongTenant = await consumeCrmOAuthState('hubspot', state, 'user-b', 'tenant-b');
    assert.equal(wrongTenant.valid, false);
    if (!wrongTenant.valid) assert.equal(wrongTenant.reason, 'tenant_mismatch');

    const replay = await consumeCrmOAuthState('hubspot', state, 'user-a', 'tenant-a');
    assert.equal(replay.valid, false);
    assert.equal((replay as any).reason, 'state_not_found_or_replayed');

    const validState = await createCrmOAuthState('hubspot', 'user-a', 'tenant-a');
    const ok = await consumeCrmOAuthState('hubspot', validState, 'user-a', 'tenant-a');
    assert.equal(ok.valid, true);
  });

  await runTest('OAuth token exchange, portal identity, concurrent refresh lock, revoked refresh & disconnect', async () => {
    clearCrmConnectorsMemoryForTest();
    let refreshCalls = 0;
    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url === 'https://api.hubapi.com/oauth/v1/token') {
        refreshCalls++;
        return mockJsonResponse({
          access_token: `hs-access-${refreshCalls}`,
          refresh_token: `hs-refresh-${refreshCalls}`,
          expires_in: 1800,
        });
      }
      if (url.startsWith('https://api.hubapi.com/oauth/v1/access-tokens/')) {
        return mockJsonResponse({
          hub_id: 998877,
          hub_domain: 'acme-corp.com',
          user: 'ops@acme-corp.com',
        });
      }
      if (url.startsWith('https://api.hubapi.com/oauth/v1/refresh-tokens/')) {
        return new Response(null, { status: 204 });
      }
      return mockJsonResponse({}, 404);
    };

    const ex = await exchangeCrmAuthCode({ providerKey: 'hubspot', code: 'auth-code-1', fetchImpl: fetchMock });
    assert.equal(ex.ok, true);
    if (!ex.ok) return;
    assert.equal(ex.accountReference, 'HubSpot Portal #998877 (acme-corp.com)');
    assert.equal(ex.tokens.hub_id, 998877);

    // Save expired token to test concurrent refresh lock
    await saveCrmConnection(
      'tenant-a',
      'hubspot',
      { ...ex.tokens, expiry_date: Date.now() - 10_000 },
      ex.accountReference
    );
    refreshCalls = 0;
    const [r1, r2] = await Promise.all([
      getValidCrmAccessToken('tenant-a', 'hubspot', fetchMock),
      getValidCrmAccessToken('tenant-a', 'hubspot', fetchMock),
    ]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(refreshCalls, 1, 'Concurrent refreshes must share one single token refresh call');

    // Cross-tenant isolation check
    const tenantB = await getCrmIntegrationState('tenant-b', 'hubspot');
    assert.equal(tenantB.connectionStatus, 'DISCONNECTED');

    // Revoked refresh token marks RECONNECT_REQUIRED
    await saveCrmConnection('tenant-a', 'hubspot', { ...ex.tokens, expiry_date: Date.now() - 10_000 }, ex.accountReference);
    const revokedFetch: typeof fetch = async () => mockJsonResponse({ message: 'BAD_REFRESH_TOKEN' }, 400);
    const revRes = await getValidCrmAccessToken('tenant-a', 'hubspot', revokedFetch);
    assert.equal(revRes.ok, false);
    if (!revRes.ok) assert.equal(revRes.code, 'OAUTH_RECONNECT_REQUIRED');
    const stAfterRevoke = await getCrmIntegrationState('tenant-a', 'hubspot');
    assert.equal(stAfterRevoke.connectionStatus, 'RECONNECT_REQUIRED');

    // Disconnect clears tokens & resets status
    await disconnectCrmProvider('tenant-a', 'hubspot', fetchMock);
    const stAfterDisc = await getCrmIntegrationState('tenant-a', 'hubspot');
    assert.equal(stAfterDisc.connectionStatus, 'DISCONNECTED');
    assert.equal(stAfterDisc.encryptedTokens, null);
  });

  await runTest('Initial sync (paginated + 429 retry + schema 403 fallback) & incremental sync + archived records + analytics', async () => {
    clearCrmConnectorsMemoryForTest();
    clearHubSpotSyncMemoryForTest();
    clearStandardModelMemoryForTest();

    await saveCrmConnection(
      'tenant-hs',
      'hubspot',
      { access_token: 'valid-hs-token', refresh_token: 'valid-hs-refresh', expiry_date: Date.now() + 3600_000 },
      'HubSpot Portal #12345 (acme.io)'
    );

    let dealsRateLimitedOnce = false;
    const syncFetchMock: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.startsWith('https://api.hubapi.com/crm/v3/owners')) {
        return mockJsonResponse({
          results: [{ id: 'own-1', firstName: 'Alice', lastName: 'Ng', email: 'alice@acme.io', archived: false }],
        });
      }
      if (url === 'https://api.hubapi.com/crm/v3/pipelines/deals') {
        return mockJsonResponse({
          results: [
            {
              id: 'default',
              label: 'Sales Pipeline',
              stages: [
                { id: 'proposal', label: 'Proposal Sent', displayOrder: 1, metadata: { probability: '0.5', isClosed: 'false' } },
                { id: 'closedwon', label: 'Closed Won', displayOrder: 2, metadata: { probability: '1.0', isClosed: 'true' } },
                { id: 'closedlost', label: 'Closed Lost', displayOrder: 3, metadata: { probability: '0.0', isClosed: 'true' } },
              ],
            },
          ],
        });
      }
      if (url === 'https://api.hubapi.com/crm/v3/properties/contacts') {
        return mockJsonResponse({
          results: [{ name: 'custom_segment', hubspotDefined: false, archived: false }],
        });
      }
      if (url.startsWith('https://api.hubapi.com/crm/v3/properties/')) {
        // Simulate missing optional schema scope gracefully
        return mockJsonResponse({ message: 'Missing crm.schemas scope' }, 403);
      }
      if (url.startsWith('https://api.hubapi.com/crm/v3/objects/contacts?')) {
        if (!url.includes('after=')) {
          return mockJsonResponse({
            results: [
              {
                id: 'c-1',
                properties: {
                  firstname: 'Jane',
                  lastname: 'Doe',
                  email: 'jane@client.com',
                  lifecyclestage: 'marketingqualifiedlead',
                  hs_lead_status: 'OPEN',
                  hs_analytics_source: 'ORGANIC_SEARCH',
                  hubspot_owner_id: 'own-1',
                  createdate: '2026-11-01T10:00:00Z',
                  hs_lastmodifieddate: '2026-11-05T10:00:00Z',
                  custom_segment: 'Enterprise',
                },
                associations: { companies: { results: [{ id: 'co-1' }] } },
              },
            ],
            paging: { next: { after: 'page2' } },
          });
        }
        return mockJsonResponse({
          results: [
            {
              id: 'c-2',
              properties: {
                firstname: 'John',
                lastname: 'Smith',
                email: 'john@client.com',
                lifecyclestage: 'subscriber',
                hs_analytics_source: 'PAID_SEARCH',
                hubspot_owner_id: 'own-1',
                createdate: '2026-11-02T10:00:00Z',
                hs_lastmodifieddate: '2026-11-06T10:00:00Z',
              },
            },
          ],
        });
      }
      if (url.startsWith('https://api.hubapi.com/crm/v3/objects/companies?')) {
        return mockJsonResponse({
          results: [
            {
              id: 'co-1',
              properties: {
                name: 'Client Corp',
                domain: 'client.com',
                industry: 'Software',
                numberofemployees: '250',
                annualrevenue: '5000000',
                hubspot_owner_id: 'own-1',
                createdate: '2026-11-01T09:00:00Z',
              },
            },
          ],
        });
      }
      if (url.startsWith('https://api.hubapi.com/crm/v3/objects/deals?')) {
        if (url.includes('archived=true')) {
          return mockJsonResponse({ results: [{ id: 'd-lost-arch', properties: { hs_lastmodifieddate: '2026-11-20T00:00:00Z' } }] });
        }
        if (!dealsRateLimitedOnce) {
          dealsRateLimitedOnce = true;
          return mockJsonResponse({ message: 'Rate limit' }, 429);
        }
        return mockJsonResponse({
          results: [
            {
              id: 'd-open',
              properties: {
                dealname: 'Client Corp Expansion',
                amount: '40000',
                deal_currency_code: 'USD',
                dealstage: 'proposal',
                pipeline: 'default',
                closedate: '2026-11-28',
                createdate: '2026-11-03T10:00:00Z',
                hubspot_owner_id: 'own-1',
                hs_analytics_source: 'ORGANIC_SEARCH',
              },
              associations: { companies: { results: [{ id: 'co-1' }] }, contacts: { results: [{ id: 'c-1' }] } },
            },
            {
              id: 'd-won',
              properties: {
                dealname: 'Client Corp Core',
                amount: '20000',
                deal_currency_code: 'USD',
                dealstage: 'closedwon',
                pipeline: 'default',
                closedate: '2026-11-15',
                createdate: '2026-11-01T10:00:00Z',
                hubspot_owner_id: 'own-1',
              },
            },
          ],
        });
      }
      if (url.endsWith('/search') && init?.method === 'POST') {
        return mockJsonResponse({ results: [] });
      }
      return mockJsonResponse({}, 404);
    };

    const initial = await syncHubSpotAccount({
      tenantId: 'tenant-hs',
      mode: 'INITIAL',
      reportingPeriod: 'November 2026',
      fetchImpl: syncFetchMock,
      retryOpts: { maxRetries: 2, baseDelayMs: 0 },
    });

    assert.equal(initial.status, 'PARTIAL'); // due to simulated 403 on optional schemas
    assert.equal(initial.objects.contacts.imported, 2);
    assert.equal(initial.objects.companies.imported, 1);
    assert.equal(initial.objects.deals.imported, 2);
    assert.equal(initial.objects.owners.imported, 1);
    assert.equal(dealsRateLimitedOnce, true);

    const stored = await listStandardEntities('tenant-hs');
    assert.ok(stored.some((e) => e.entityType === 'leads' && e.provider === 'hubspot' && e.payload.custom_properties));
    assert.ok(stored.some((e) => e.entityType === 'accounts' && e.provider === 'hubspot' && e.payload.owner_name === 'Alice Ng'));
    assert.ok(stored.some((e) => e.entityType === 'opportunities' && e.provider === 'hubspot' && e.payload.closed_status === 'open' && e.payload.probability === 50));

    // Verify CRM Intelligence dashboards consume the synced HubSpot records accurately
    const evalRes = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: stored,
      domain: 'crm',
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      },
    });
    assert.equal(evalRes.crm.openOpportunities, 1);
    assert.equal(evalRes.crm.openPipelineValue, 40000);
    assert.equal(evalRes.crm.wonDeals, 1);
    assert.equal(evalRes.crm.winRate, 100);
    // Open deals must NEVER be treated as recognized revenue
    assert.equal(evalRes.analytics.current.totalRevenue, null);

    const pipeSpec = SUBMENU_DASHBOARDS['crm/pipeline-management'];
    const ctx = { evaluation: evalRes, currency: 'USD' };
    assert.ok(pipeSpec.kpis[1].getValue(ctx).includes('40,000'));
    assert.ok(pipeSpec.kpis[2].getValue(ctx).includes('20,000')); // weighted: 40000 * 50%

    // Incremental sync marks archived records as is_deleted
    const inc = await syncHubSpotAccount({
      tenantId: 'tenant-hs',
      mode: 'INCREMENTAL',
      reportingPeriod: 'November 2026',
      fetchImpl: syncFetchMock,
      retryOpts: { maxRetries: 1, baseDelayMs: 0 },
    });
    assert.equal(inc.mode, 'INCREMENTAL');
    assert.equal(inc.objects.deals.archived, 1);
  });

  console.log('\nAll HubSpot integration tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
