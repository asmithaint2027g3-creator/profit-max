import assert from 'node:assert/strict';
import {
  clearGa4MemoryStoresForTest,
  consumeGa4OAuthState,
  createGa4OAuthState,
  disconnectGa4,
  exchangeGa4AuthCode,
  getGa4IntegrationState,
  getValidGa4AccessToken,
  listGa4AccountSummaries,
  saveGa4Connection,
  selectGa4PropertyAndTest,
  syncGa4Property,
} from '../api/_lib/customer-handlers/googleAnalytics4';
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

process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY || 'ga4-test-encryption-key-32-chars!!';
process.env.GOOGLE_OAUTH_CLIENT_ID = 'ga4-test-client-id';
process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'ga4-test-client-secret';
process.env.GOOGLE_GA4_REDIRECT_URI = 'https://profit-max-delta.vercel.app/api/customer?route=google-analytics-callback';

function jsonRes(body: any, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function main() {
  await runTest('GA4 OAuth authorize URL requests only analytics.readonly scope and enforces single-use tenant-bound state', async () => {
    clearGa4MemoryStoresForTest();
    assert.deepEqual(PROVIDER_CATALOG.google_analytics_4.oauthScopes, [
      'https://www.googleapis.com/auth/analytics.readonly',
    ]);
    const auth = buildProviderAuthorizeUrl('google_analytics_4', 'ga4-state-12345678901234');
    assert.ok(auth.url);
    assert.ok(auth.url.includes('analytics.readonly'));
    assert.ok(auth.url.includes('access_type=offline'));

    const state = await createGa4OAuthState('user-a', 'tenant-a');
    const wrongTenant = await consumeGa4OAuthState(state, 'user-b', 'tenant-b');
    assert.equal(wrongTenant.valid, false);
    if (!wrongTenant.valid) assert.equal(wrongTenant.reason, 'tenant_mismatch');

    const replay = await consumeGa4OAuthState(state, 'user-a', 'tenant-a');
    assert.equal(replay.valid, false);
    assert.equal((replay as any).reason, 'state_not_found_or_replayed');

    const validState = await createGa4OAuthState('user-a', 'tenant-a');
    const ok = await consumeGa4OAuthState(validState, 'user-a', 'tenant-a');
    assert.equal(ok.valid, true);
  });

  await runTest('GA4 token exchange, concurrent refresh lock, revoked refresh, tenant isolation & disconnect', async () => {
    clearGa4MemoryStoresForTest();
    let tokenCalls = 0;
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url === 'https://oauth2.googleapis.com/token') {
        tokenCalls++;
        return jsonRes({
          access_token: `ga4-access-${tokenCalls}`,
          refresh_token: `ga4-refresh-${tokenCalls}`,
          expires_in: 3600,
        });
      }
      if (url.startsWith('https://oauth2.googleapis.com/revoke')) {
        return new Response(null, { status: 200 });
      }
      return jsonRes({}, 404);
    };

    const ex = await exchangeGa4AuthCode('auth-code-1', mockFetch);
    assert.equal(ex.ok, true);
    if (!ex.ok) return;

    await saveGa4Connection('tenant-a', { ...ex.tokens, expiry_date: Date.now() - 10_000 });
    tokenCalls = 0;
    const [r1, r2] = await Promise.all([
      getValidGa4AccessToken('tenant-a', mockFetch),
      getValidGa4AccessToken('tenant-a', mockFetch),
    ]);
    assert.equal(r1.ok, true);
    assert.equal(r2.ok, true);
    assert.equal(tokenCalls, 1, 'Concurrent refreshes must share one single refresh request');

    // Cross-tenant isolation
    const tenantB = await getGa4IntegrationState('tenant-b');
    assert.equal(tenantB.connectionStatus, 'DISCONNECTED');

    // Revoked refresh token marks RECONNECT_REQUIRED
    await saveGa4Connection('tenant-a', { ...ex.tokens, expiry_date: Date.now() - 10_000 });
    const revokedFetch: typeof fetch = async () => jsonRes({ error: 'invalid_grant' }, 400);
    const revRes = await getValidGa4AccessToken('tenant-a', revokedFetch);
    assert.equal(revRes.ok, false);
    if (!revRes.ok) assert.equal(revRes.code, 'OAUTH_RECONNECT_REQUIRED');
    assert.equal((await getGa4IntegrationState('tenant-a')).connectionStatus, 'RECONNECT_REQUIRED');

    // Disconnect clears tokens
    await disconnectGa4('tenant-a', mockFetch);
    const afterDisc = await getGa4IntegrationState('tenant-a');
    assert.equal(afterDisc.connectionStatus, 'DISCONNECTED');
    assert.equal(afterDisc.encryptedTokens, null);
  });

  await runTest('GA4 Admin discovery, Measurement ID rejection, property verification, paginated sync, 429 retry & Marketing dashboards', async () => {
    clearGa4MemoryStoresForTest();
    clearStandardModelMemoryForTest();

    await saveGa4Connection('tenant-ga4', {
      access_token: 'valid-ga4-token',
      refresh_token: 'valid-ga4-refresh',
      expiry_date: Date.now() + 3600_000,
    });

    let rateLimitedOnce = false;
    const ga4Fetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.startsWith('https://analyticsadmin.googleapis.com/v1beta/accountSummaries')) {
        if (!url.includes('pageToken=')) {
          return jsonRes({
            accountSummaries: [
              {
                account: 'accounts/100',
                displayName: 'Acme Corp',
                propertySummaries: [{ property: 'properties/333444555', displayName: 'Acme Web Prod' }],
              },
            ],
            nextPageToken: 'p2',
          });
        }
        return jsonRes({
          accountSummaries: [
            {
              account: 'accounts/101',
              displayName: 'Acme Marketing',
              propertySummaries: [{ property: 'properties/666777888', displayName: 'Acme Blog' }],
            },
          ],
        });
      }
      if (url === 'https://analyticsadmin.googleapis.com/v1beta/properties/333444555') {
        return jsonRes({
          name: 'properties/333444555',
          displayName: 'Acme Web Prod',
          timeZone: 'Asia/Kolkata',
          currencyCode: 'INR',
        });
      }
      if (url === 'https://analyticsadmin.googleapis.com/v1beta/properties/333444555/dataStreams') {
        return jsonRes({
          dataStreams: [
            {
              name: 'properties/333444555/dataStreams/9001',
              type: 'WEB_DATA_STREAM',
              displayName: 'Main Website',
              webStreamData: { measurementId: 'G-TEST123456', defaultUri: 'https://acme.example.com' },
            },
          ],
        });
      }
      if (url === 'https://analyticsdata.googleapis.com/v1beta/properties/333444555:runReport') {
        const body = JSON.parse(String(init?.body || '{}'));
        const dims = (body.dimensions || []).map((d: any) => d.name);

        if (dims.length === 0) {
          // Test report
          return jsonRes({ rowCount: 1, rows: [{ metricValues: [{ value: '120' }, { value: '150' }] }] });
        }
        if (dims.includes('sessionDefaultChannelGroup')) {
          return jsonRes({
            dimensionHeaders: dims.map((name: string) => ({ name })),
            metricHeaders: (body.metrics || []).map((m: any) => ({ name: m.name })),
            rows: [
              {
                dimensionValues: [
                  { value: '20261115' },
                  { value: 'Organic Search' },
                  { value: 'google' },
                  { value: 'organic' },
                  { value: '(organic)' },
                ],
                metricValues: [{ value: '400' }, { value: '300' }, { value: '450' }, { value: '360' }, { value: '12' }],
              },
            ],
          });
        }
        if (dims.includes('landingPagePlusQueryString')) {
          return jsonRes({
            dimensionHeaders: dims.map((name: string) => ({ name })),
            metricHeaders: (body.metrics || []).map((m: any) => ({ name: m.name })),
            rows: [
              {
                dimensionValues: [{ value: '20261115' }, { value: '/pricing' }],
                metricValues: [{ value: '250' }, { value: '220' }, { value: '310' }, { value: '0.8' }, { value: '8' }],
              },
            ],
          });
        }
        if (dims.includes('deviceCategory')) {
          return jsonRes({
            dimensionHeaders: dims.map((name: string) => ({ name })),
            metricHeaders: (body.metrics || []).map((m: any) => ({ name: m.name })),
            rows: [
              {
                dimensionValues: [{ value: '20261115' }, { value: 'desktop' }, { value: 'India' }, { value: 'Karnataka' }],
                metricValues: [{ value: '380' }, { value: '420' }, { value: '340' }],
              },
            ],
          });
        }
        // Daily traffic report (test 429 retry once)
        if (!rateLimitedOnce) {
          rateLimitedOnce = true;
          return jsonRes({ error: { message: 'Quota exceeded' } }, 429);
        }
        return jsonRes({
          dimensionHeaders: dims.map((name: string) => ({ name })),
          metricHeaders: (body.metrics || []).map((m: any) => ({ name: m.name })),
          rows: [
            {
              dimensionValues: [{ value: '20261115' }],
              metricValues: [
                { value: '500' },
                { value: '480' },
                { value: '350' },
                { value: '600' },
                { value: '480' },
                { value: '1200' },
                { value: '0.2' },
                { value: '0.8' },
                { value: '45000' },
                { value: '3200' },
                { value: '18' },
              ],
            },
          ],
        });
      }
      return jsonRes({}, 404);
    };

    // 1. Account & multi-property discovery
    const propsRes = await listGa4AccountSummaries('tenant-ga4', ga4Fetch, { maxRetries: 1, baseDelayMs: 0 });
    assert.equal(propsRes.ok, true);
    if (!propsRes.ok) return;
    assert.equal(propsRes.properties.length, 2);
    assert.equal(propsRes.properties[0].propertyId, '333444555');
    assert.equal(propsRes.properties[1].propertyId, '666777888');

    // 2. Reject Measurement ID instead of numeric Property ID
    const badSel = await selectGa4PropertyAndTest({ tenantId: 'tenant-ga4', propertyId: 'G-TEST123456', fetchImpl: ga4Fetch });
    assert.equal(badSel.ok, false);

    // 3. Select property, verify web stream & test report, run initial sync
    const selRes = await selectGa4PropertyAndTest({
      tenantId: 'tenant-ga4',
      propertyId: '333444555',
      fetchImpl: ga4Fetch,
      retryOpts: { maxRetries: 2, baseDelayMs: 0 },
    });
    assert.equal(selRes.ok, true);
    if (!selRes.ok) return;
    assert.equal(selRes.timeZone, 'Asia/Kolkata');
    assert.equal(selRes.webStreams[0].measurementId, 'G-TEST123456');
    assert.equal(rateLimitedOnce, true);
    assert.equal(selRes.syncSummary.status, 'SUCCESS');
    assert.equal(selRes.syncSummary.recordsRetrieved, 4); // daily + acq + lp + geo

    // 4. Incremental sync re-fetches cleanly without duplicating IDs
    const incRes = await syncGa4Property({
      tenantId: 'tenant-ga4',
      mode: 'INCREMENTAL',
      fetchImpl: ga4Fetch,
      retryOpts: { maxRetries: 1, baseDelayMs: 0 },
    });
    assert.equal(incRes.mode, 'INCREMENTAL');
    assert.equal(incRes.status, 'SUCCESS');

    const stored = await listStandardEntities('tenant-ga4');
    assert.equal(stored.length, 4, 'Deduplication must prevent duplicate rows across re-sync');

    // 5. Connect to Marketing Intelligence dashboards without double counting
    const evalRes = evaluateDomainIntelligence({
      manualHistory: [],
      velocityHistory: [],
      standardEntities: stored,
      domain: 'marketing',
      filters: {
        ...DEFAULT_SHARED_DOMAIN_FILTERS,
        dateFilter: { preset: 'all_time', customStart: '', customEnd: '' },
      },
    });
    const ctx = { evaluation: evalRes, currency: 'INR' };

    const trafficSpec = SUBMENU_DASHBOARDS['marketing/traffic-acquisition'];
    assert.equal(trafficSpec.kpis[0].getValue(ctx), '500'); // Unique Visitors (from daily only)
    assert.equal(trafficSpec.kpis[1].getValue(ctx), '600'); // Sessions (NOT 4x double counted!)
    assert.equal(trafficSpec.kpis[2].getValue(ctx), '1,200'); // Page Views
    assert.equal(trafficSpec.kpis[3].getValue(ctx), '80.0%'); // Engagement Rate: 480 / 600

    const lpSpec = SUBMENU_DASHBOARDS['marketing/visitor-behaviour-landing'];
    assert.equal(lpSpec.kpis[1].getValue(ctx), '250'); // Landing Page Sessions
  });

  console.log('\nAll GA4 integration tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
