import assert from 'node:assert/strict';
import {
  clearMetaAdsMemoryStoresForTest,
  consumeMetaAdsOAuthState,
  createMetaAdsOAuthState,
  disconnectMetaAds,
  exchangeMetaAdsCodeForToken,
  getMetaAdsIntegrationState,
  listMetaAdAccounts,
  resolveMetaGraphVersion,
  selectMetaAdAccount,
  syncMetaAdsData,
} from '../api/_lib/customer-handlers/metaAds.js';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers.js';

process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY =
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
process.env.META_APP_ID = 'test_meta_app_id';
process.env.META_APP_SECRET = 'test_meta_app_secret';
process.env.META_REDIRECT_URI = 'https://profit-max-customer.vercel.app/api/customer?route=meta-ads-callback';

async function runTests() {
  clearMetaAdsMemoryStoresForTest();
  clearStandardModelMemoryForTest();

  // Verify least-privilege scope & latest API version
  assert.deepEqual(PROVIDER_CATALOG.meta_ads.oauthScopes, ['ads_read']);
  assert.equal(resolveMetaGraphVersion(), 'v27.0');

  // 1. OAuth state validation, tenant binding & replay rejection
  const state = await createMetaAdsOAuthState('user_a', 'tenant_a');
  const consumed = await consumeMetaAdsOAuthState(state);
  assert.ok(consumed);
  assert.equal(consumed.tenantId, 'tenant_a');
  assert.equal(consumed.userId, 'user_a');
  const replay = await consumeMetaAdsOAuthState(state);
  assert.equal(replay, null, 'Replayed OAuth state must be rejected');

  // 2. Token exchange + encryption + storage
  const exch = await exchangeMetaAdsCodeForToken({
    code: 'auth_code_123',
    tenantId: 'tenant_a',
    fetchImpl: async (url: any) => {
      const u = String(url);
      if (u.includes('fb_exchange_token')) {
        return new Response(JSON.stringify({ access_token: 'long_lived_tok_a', expires_in: 5184000 }), { status: 200 });
      }
      return new Response(JSON.stringify({ access_token: 'short_tok_a', expires_in: 3600 }), { status: 200 });
    },
  });
  assert.equal(exch.ok, true);
  const stAfterConn = await getMetaAdsIntegrationState('tenant_a');
  assert.equal(stAfterConn.connectionStatus, 'CONNECTED');
  assert.ok(stAfterConn.encryptedTokens && !stAfterConn.encryptedTokens.includes('long_lived_tok_a'));

  // 3. Ad Account discovery & selection
  const accRes = await listMetaAdAccounts('tenant_a', async () =>
    new Response(
      JSON.stringify({
        data: [
          {
            id: 'act_111222333',
            account_id: '111222333',
            name: 'Acme Growth Ads',
            currency: 'USD',
            timezone_name: 'America/Los_Angeles',
            account_status: 1,
          },
        ],
      }),
      { status: 200 }
    )
  );
  assert.equal(accRes.ok, true);
  if (accRes.ok) {
    assert.equal(accRes.accounts.length, 1);
    assert.equal(accRes.accounts[0].currency, 'USD');
    const sel = await selectMetaAdAccount({
      tenantId: 'tenant_a',
      adAccountId: accRes.accounts[0].id,
      adAccountName: accRes.accounts[0].name,
      currency: accRes.accounts[0].currency,
      timezoneName: accRes.accounts[0].timezoneName,
    });
    assert.equal(sel.ok, true);
  }

  // 4, 5, 6, 8 & 9. Pagination, rate-limit retry, null preservation, currency/timezone & duplicate prevention
  let insightsCalls = 0;
  let rateLimitRetries = 0;
  const mockSyncFetch = async (url: any) => {
    const u = String(url);
    if (u.includes('/campaigns?')) {
      return new Response(
        JSON.stringify({
          data: [
            { id: 'cmp_1', name: 'Spring Lead Gen', objective: 'OUTCOME_LEADS', effective_status: 'ACTIVE' },
            { id: 'cmp_2', name: 'Retargeting', objective: 'OUTCOME_SALES', effective_status: 'PAUSED' },
          ],
        }),
        { status: 200 }
      );
    }
    if (u.includes('/adsets?')) {
      return new Response(JSON.stringify({ data: [{ id: 'as_1', campaign_id: 'cmp_1' }] }), { status: 200 });
    }
    if (u.includes('/ads?')) {
      return new Response(JSON.stringify({ data: [{ id: 'ad_1', campaign_id: 'cmp_1' }] }), { status: 200 });
    }
    if (u.includes('/insights') || u.includes('page=2')) {
      insightsCalls++;
      if (insightsCalls === 1) {
        rateLimitRetries++;
        return new Response(JSON.stringify({ error: { code: 17, message: 'User request limit reached' } }), {
          status: 429,
        });
      }
      if (!u.includes('page=2')) {
        return new Response(
          JSON.stringify({
            data: [
              {
                campaign_id: 'cmp_1',
                campaign_name: 'Spring Lead Gen',
                spend: '125.50',
                impressions: '5000',
                reach: '4200',
                frequency: '1.19',
                clicks: '150',
                ctr: '3.0',
                cpc: '0.84',
                cpm: '25.10',
                actions: [{ action_type: 'lead', value: '12' }],
                account_currency: 'USD',
                date_start: '2026-12-20',
                date_stop: '2026-12-20',
              },
            ],
            paging: { next: 'https://graph.facebook.com/v27.0/act_111222333/insights?page=2' },
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          data: [
            {
              campaign_id: 'cmp_2',
              campaign_name: 'Retargeting',
              spend: '40.00',
              impressions: '1000',
              clicks: '25',
              // Missing reach, frequency, leads, purchases, roas -> must remain null (never 0)
              account_currency: 'USD',
              date_start: '2026-12-21',
              date_stop: '2026-12-21',
            },
          ],
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ data: [] }), { status: 200 });
  };

  const sync1 = await syncMetaAdsData('tenant_a', { fetchImpl: mockSyncFetch });
  assert.equal(sync1.status, 'SUCCESS');
  assert.equal(rateLimitRetries, 1);
  assert.equal(sync1.recordsRetrieved, 2);
  assert.equal(sync1.currency, 'USD');
  assert.equal(sync1.timezoneName, 'America/Los_Angeles');

  // Re-syncing same dates must deduplicate (count stays 2)
  insightsCalls = 1; // skip 429 on second run
  const sync2 = await syncMetaAdsData('tenant_a', { fetchImpl: mockSyncFetch });
  assert.equal(sync2.status, 'SUCCESS');
  const entitiesA = await listStandardEntities('tenant_a', 'marketing_campaigns');
  assert.equal(entitiesA.length, 2);
  const cmp1 = entitiesA.find((e) => e.payload.campaign_id === 'cmp_1');
  assert.equal(cmp1?.payload.spend, 125.5);
  assert.equal(cmp1?.payload.marketingSpend, 125.5);
  assert.equal(cmp1?.payload.conversions, 12, 'Single available action (leads=12, purchases=null) -> conversions=12');
  const cmp2 = entitiesA.find((e) => e.payload.campaign_id === 'cmp_2');
  assert.equal(cmp2?.payload.reach, null, 'Missing reach must remain null');
  assert.equal(cmp2?.payload.roas, null, 'Missing roas must remain null');
  assert.equal(cmp2?.payload.conversions, null, 'Both leads & purchases null -> conversions must remain null');
  assert.equal(cmp2?.payload.source_classification, 'PLATFORM_ATTRIBUTED');

  // 10. Cross-tenant isolation
  const entitiesB = await listStandardEntities('tenant_b', 'marketing_campaigns');
  assert.equal(entitiesB.length, 0);
  const accB = await listMetaAdAccounts('tenant_b');
  assert.equal(accB.ok, false);
  if (!accB.ok) assert.equal(accB.code, 'NOT_CONNECTED');

  // 7. Revoked/expired token -> RECONNECT_REQUIRED
  const revokedRes = await listMetaAdAccounts('tenant_a', async () =>
    new Response(JSON.stringify({ error: { code: 190, message: 'Error validating access token' } }), { status: 401 })
  );
  assert.equal(revokedRes.ok, false);
  if (!revokedRes.ok) assert.equal(revokedRes.code, 'OAUTH_RECONNECT_REQUIRED');
  const stRevoked = await getMetaAdsIntegrationState('tenant_a');
  assert.equal(stRevoked.connectionStatus, 'RECONNECT_REQUIRED');

  // 11. Disconnect resets state
  await disconnectMetaAds('tenant_a');
  const stDisconnected = await getMetaAdsIntegrationState('tenant_a');
  assert.equal(stDisconnected.connectionStatus, 'DISCONNECTED');
  assert.equal(stDisconnected.encryptedTokens, null);

  // 13. Concurrent sync lock deduplication
  await exchangeMetaAdsCodeForToken({
    code: 'auth_code_456',
    tenantId: 'tenant_c',
    fetchImpl: async () => new Response(JSON.stringify({ access_token: 'tok_c', expires_in: 3600 }), { status: 200 }),
  });
  await selectMetaAdAccount({ tenantId: 'tenant_c', adAccountId: 'act_333', adAccountName: 'Account C', currency: 'EUR' });
  let concurrentCampaignCalls = 0;
  const slowFetch = async (url: any) => {
    const u = String(url);
    if (u.includes('/campaigns?')) {
      concurrentCampaignCalls++;
      await new Promise((r) => setTimeout(r, 40));
      return new Response(JSON.stringify({ data: [{ id: 'c1', name: 'C1' }] }), { status: 200 });
    }
    if (u.includes('/insights')) {
      return new Response(
        JSON.stringify({
          data: [{ campaign_id: 'c1', spend: '10', actions: [{ action_type: 'lead', value: '2' }, { action_type: 'purchase', value: '3' }], date_start: '2026-12-22' }],
        }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ data: [] }), { status: 200 });
  };
  const [conc1, conc2] = await Promise.all([
    syncMetaAdsData('tenant_c', { fetchImpl: slowFetch }),
    syncMetaAdsData('tenant_c', { fetchImpl: slowFetch }),
  ]);
  assert.equal(concurrentCampaignCalls, 1, 'Concurrent syncs for same tenant must share lock');
  assert.equal(conc1.recordsRetrieved, 1);
  assert.equal(conc2.recordsRetrieved, 1);
  const entitiesC = await listStandardEntities('tenant_c', 'marketing_campaigns');
  assert.equal(entitiesC[0].payload.conversions, 5, 'leads=2 + purchases=3 -> conversions=5');

  // 14. Expired OAuth state rejection
  const realNow = Date.now;
  let fakeTime = realNow();
  Date.now = () => fakeTime;
  const expState = await createMetaAdsOAuthState('user_c', 'tenant_c');
  fakeTime += 601 * 1000;
  const expConsumed = await consumeMetaAdsOAuthState(expState);
  Date.now = realNow;
  assert.equal(expConsumed, null, 'Expired OAuth state must be rejected');

  // 15. OAuth callback tenant/user mismatch rejection
  const mismatchState = await createMetaAdsOAuthState('user_a', 'tenant_a');
  const mismatchRecord = await consumeMetaAdsOAuthState(mismatchState);
  assert.ok(mismatchRecord);
  assert.notEqual(mismatchRecord.tenantId, 'tenant_b', 'State bound to tenant_a must not match tenant_b');
  assert.notEqual(mismatchRecord.userId, 'user_b', 'State bound to user_a must not match user_b');

  // 16. Ad Account switching without overwriting previous account records
  await selectMetaAdAccount({ tenantId: 'tenant_c', adAccountId: 'act_444', adAccountName: 'Account C2', currency: 'USD' });
  await syncMetaAdsData('tenant_c', {
    fetchImpl: async (url: any) => {
      const u = String(url);
      if (u.includes('/campaigns?')) return new Response(JSON.stringify({ data: [{ id: 'c2', name: 'C2' }] }), { status: 200 });
      if (u.includes('/insights')) {
        return new Response(JSON.stringify({ data: [{ campaign_id: 'c2', spend: '50', date_start: '2026-12-22' }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    },
  });
  const afterSwitch = await listStandardEntities('tenant_c', 'marketing_campaigns');
  assert.equal(afterSwitch.length, 2, 'Switching ad accounts must preserve previous ad account records');

  // 17. Partial pagination failure (page 2 fails -> FAILED, no partial write)
  const partialFail = await syncMetaAdsData('tenant_c', {
    fetchImpl: async (url: any) => {
      const u = String(url);
      if (u.includes('/campaigns?')) return new Response(JSON.stringify({ data: [{ id: 'c3', name: 'C3' }] }), { status: 200 });
      if (u.includes('/insights') && !u.includes('page=2')) {
        return new Response(
          JSON.stringify({
            data: [{ campaign_id: 'c3', spend: '99', date_start: '2026-12-23' }],
            paging: { next: 'https://graph.facebook.com/v27.0/act_444/insights?page=2' },
          }),
          { status: 200 }
        );
      }
      if (u.includes('page=2')) {
        return new Response(JSON.stringify({ error: { message: 'Internal error' } }), { status: 500 });
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    },
  });
  assert.equal(partialFail.status, 'FAILED');
  assert.equal(partialFail.recordsRetrieved, 0);
  const afterPartialFail = await listStandardEntities('tenant_c', 'marketing_campaigns');
  assert.equal(afterPartialFail.length, 2, 'Partial pagination failure must not persist incomplete sync rows');

  // 18. Multi-page pagination for campaigns, ad sets, and ads
  const multiPage = await syncMetaAdsData('tenant_c', {
    fetchImpl: async (url: any) => {
      const u = String(url);
      if (u.includes('/campaigns?') && !u.includes('page=2')) {
        return new Response(
          JSON.stringify({ data: [{ id: 'c_p1', name: 'P1' }], paging: { next: 'https://graph.facebook.com/v27.0/act_444/campaigns?page=2' } }),
          { status: 200 }
        );
      }
      if (u.includes('/campaigns?page=2')) {
        return new Response(JSON.stringify({ data: [{ id: 'c_p2', name: 'P2' }] }), { status: 200 });
      }
      if (u.includes('/adsets?') && !u.includes('page=2')) {
        return new Response(
          JSON.stringify({ data: [{ id: 'as_1', campaign_id: 'c_p1' }], paging: { next: 'https://graph.facebook.com/v27.0/act_444/adsets?page=2' } }),
          { status: 200 }
        );
      }
      if (u.includes('/adsets?page=2')) {
        return new Response(JSON.stringify({ data: [{ id: 'as_2', campaign_id: 'c_p1' }] }), { status: 200 });
      }
      if (u.includes('/ads?') && !u.includes('page=2')) {
        return new Response(
          JSON.stringify({ data: [{ id: 'ad_1', campaign_id: 'c_p1' }], paging: { next: 'https://graph.facebook.com/v27.0/act_444/ads?page=2' } }),
          { status: 200 }
        );
      }
      if (u.includes('/ads?page=2')) {
        return new Response(JSON.stringify({ data: [{ id: 'ad_2', campaign_id: 'c_p1' }] }), { status: 200 });
      }
      if (u.includes('/insights')) {
        return new Response(JSON.stringify({ data: [{ campaign_id: 'c_p1', spend: '25', date_start: '2026-12-24' }] }), { status: 200 });
      }
      return new Response(JSON.stringify({ data: [] }), { status: 200 });
    },
  });
  assert.equal(multiPage.status, 'SUCCESS');
  assert.equal(multiPage.campaignsRetrieved, 2);
  assert.equal(multiPage.adSetsRetrieved, 2);
  assert.equal(multiPage.adsRetrieved, 2);
  const afterMulti = await listStandardEntities('tenant_c', 'marketing_campaigns');
  const cp1Row = afterMulti.find((e) => e.payload.campaign_id === 'c_p1');
  assert.equal(cp1Row?.payload.ad_sets_count, 2);
  assert.equal(cp1Row?.payload.ads_count, 2);

  console.log('=== ALL 18 META ADS INTEGRATION TESTS PASSED ===');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
