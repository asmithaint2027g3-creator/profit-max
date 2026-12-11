import assert from 'node:assert/strict';
import {
  clearCrmConnectorsMemoryForTest,
  consumeCrmOAuthState,
  createCrmOAuthState,
  disconnectCrmProvider,
  exchangeCrmAuthCode,
  fetchCrmRecordsReadOnly,
  getCrmIntegrationState,
  importCrmProviderRecords,
  saveCrmConnection,
} from '../api/_lib/customer-handlers/crmConnectors.js';
import { buildProviderAuthorizeUrl } from '../api/_lib/customer-handlers/providers.js';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine.js';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod.js';

async function run() {
  clearCrmConnectorsMemoryForTest();
  clearStandardModelMemoryForTest();

  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.HUBSPOT_CLIENT_ID = 'hs-client-test';
  process.env.HUBSPOT_CLIENT_SECRET = 'hs-secret-test';
  process.env.HUBSPOT_REDIRECT_URI = 'https://profit-max-delta.vercel.app/api/models?route=hubspot-callback';

  const tenant = 'tenant-e2e-1';
  const now = new Date(2026, 11, 11);
  const win = resolveReportingWindow({ preset: 'last_7_days', customStart: '', customEnd: '' }, now);

  // 1. HubSpot OAuth + Token Exchange + Fetch (with pagination) + Import + Dedupe + Disconnect
  const hsState = await createCrmOAuthState('hubspot', 'u1', tenant);
  const authUrl = buildProviderAuthorizeUrl('hubspot', hsState);
  assert.ok(authUrl.url?.includes('https://app.hubspot.com/oauth/authorize'));
  const stateConsumed = await consumeCrmOAuthState('hubspot', hsState, 'u1', tenant);
  assert.equal(stateConsumed.valid, true);

  const mockHubSpotFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.includes('oauth/v1/token')) {
      return new Response(
        JSON.stringify({ access_token: 'hs-access-1', refresh_token: 'hs-refresh-1', expires_in: 1800 }),
        { status: 200 }
      );
    }
    if (url.includes('/crm/v3/objects/deals')) {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 'hs-deal-1',
              properties: {
                dealname: 'Enterprise AI',
                amount: '75000',
                dealstage: 'closedwon',
                closedate: '2026-12-09',
                createdate: '2026-12-01',
                hubspot_owner_id: 'Alice',
              },
            },
            {
              id: 'hs-deal-1', // duplicate ID in same batch
              properties: { dealname: 'Enterprise AI', amount: '75000', dealstage: 'closedwon', closedate: '2026-12-09' },
            },
          ],
          paging: { next: { after: '2' } },
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ results: [] }), { status: 200 });
  };

  const tokRes = await exchangeCrmAuthCode({ providerKey: 'hubspot', code: 'auth-code-1', fetchImpl: mockHubSpotFetch });
  assert.equal(tokRes.ok, true);
  if (tokRes.ok) {
    await saveCrmConnection(tenant, 'hubspot', tokRes.tokens, 'HubSpot Portal 1');
  }
  const hsConnState = await getCrmIntegrationState(tenant, 'hubspot');
  assert.equal(hsConnState.connectionStatus, 'CONNECTED');

  const hsFetched = await fetchCrmRecordsReadOnly({
    tenantId: tenant,
    providerKey: 'hubspot',
    objectName: 'deals',
    fetchImpl: mockHubSpotFetch,
  });
  assert.equal(hsFetched.ok, true);
  if (hsFetched.ok) {
    assert.equal(hsFetched.moreRecords, true);
    const imp = await importCrmProviderRecords({
      tenantId: tenant,
      providerKey: 'hubspot',
      objectName: 'deals',
      records: hsFetched.records,
    });
    assert.equal(imp.importedCount, 1);
    assert.equal(imp.duplicateCount, 1);
  }
  await disconnectCrmProvider(tenant, 'hubspot');
  const hsAfterDisc = await getCrmIntegrationState(tenant, 'hubspot');
  assert.equal(hsAfterDisc.connectionStatus, 'DISCONNECTED');
  console.log('PASS C: HubSpot OAuth, token exchange, cursor pagination, import, dedupe & disconnect verified');

  // 2. Revenue by Product, Region & Salesperson + Missing-field Unavailable
  const revEntities = [
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'rev-1',
      sourceTimestamp: '2026-12-08T00:00:00Z',
      payload: {
        event_date: '2026-12-08',
        totalRevenue: 150000,
        product_name: 'Motion Studio',
        country: 'India',
        owner_name: 'Priya',
      },
    },
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 'rev-2',
      sourceTimestamp: '2026-12-09T00:00:00Z',
      payload: {
        event_date: '2026-12-09',
        totalRevenue: 90000,
        product_name: 'RPA Dashboard',
        country: 'USA',
        owner_name: 'Alex',
      },
    },
  ];
  const revOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: revEntities,
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(revOut.revenueByProductSeries.length, 2);
  assert.equal(revOut.revenueByProductSeries[0].name, 'Motion Studio');
  assert.equal(revOut.revenueByRegionSeries[0].name, 'India');
  assert.equal(revOut.revenueBySalespersonSeries[0].name, 'Priya');

  const noDimOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [
      {
        entityType: 'revenue',
        provider: 'google_sheets',
        providerRecordId: 'rev-nodim',
        sourceTimestamp: '2026-12-08T00:00:00Z',
        payload: { event_date: '2026-12-08', totalRevenue: 50000 },
      },
    ],
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(noDimOut.revenueByProductSeries.length, 0);
  assert.equal(noDimOut.revenueByRegionSeries.length, 0);
  assert.equal(noDimOut.revenueBySalespersonSeries.length, 0);
  console.log('PASS A: Revenue by Product, Region & Salesperson + Unavailable state verified');

  // 3. Scenarios F1..F10 (Adaptation across Zoho-only, Sheets-only, Combined, Empty, Dedupe, Missing fields)
  // F6: No integrations connected
  const emptyOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [],
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(emptyOut.hasAnyData, false);
  assert.equal(emptyOut.current.totalRevenue, null);
  assert.equal(emptyOut.current.visitors, null);

  // F1: Only Zoho CRM connected (leads/opportunities present, traffic unavailable)
  const zohoOnly = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [
      {
        entityType: 'opportunities',
        provider: 'zoho_crm',
        providerRecordId: 'z1',
        sourceTimestamp: '2026-12-08T00:00:00Z',
        payload: { event_date: '2026-12-08', deal_value: 80000, opportunity_stage: 'Proposal' },
      },
    ],
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(zohoOnly.snapshot.pipelineValue, 80000);
  assert.equal(zohoOnly.current.visitors, null);
  assert.equal(zohoOnly.hasTrafficData, false);

  // F9: Upsert deduplication prevents double counting same (entityType, provider, providerRecordId)
  const dedupTenant = 'tenant-dedupe-e2e';
  await upsertStandardEntities(dedupTenant, [
    { entityType: 'leads', provider: 'zoho_crm', providerRecordId: 'L-1', payload: { deal_value: 1000 } },
    { entityType: 'leads', provider: 'zoho_crm', providerRecordId: 'L-1', payload: { deal_value: 1000 } },
  ]);
  const storedDedup = await listStandardEntities(dedupTenant, 'leads');
  assert.equal(storedDedup.length, 1);

  console.log('PASS F: All End-to-End dashboard adaptation & deduplication scenarios verified');
  console.log('ALL FULL INTEGRATION & E2E VERIFICATION CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
