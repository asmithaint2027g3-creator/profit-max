import assert from 'node:assert/strict';
import {
  clearZohoMemoryStoresForTest,
  consumeZohoOAuthState,
  createZohoOAuthState,
  deduplicateAndValidateCrmRecords,
  disconnectZohoCrm,
  discoverZohoModuleFields,
  discoverZohoModules,
  exchangeZohoAuthCode,
  fetchZohoModuleRecords,
  getValidZohoAccessToken,
  getZohoIntegrationState,
  mapZohoRecordToCommonModel,
  resolveZohoAccountsServer,
  saveZohoConnection,
  summarizeImportedCrmMetrics,
} from '../api/_lib/customer-handlers/zohoCrmOAuth.js';
import { buildProviderAuthorizeUrl, PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers.js';

function makeJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function run() {
  console.log('=== ZOHO CRM OAUTH & API TEST SUITE ===');

  delete process.env.REDIS_URL;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.ZOHO_CLIENT_ID = 'test-zoho-client-id';
  process.env.ZOHO_CLIENT_SECRET = 'test-zoho-client-secret';
  process.env.ZOHO_REDIRECT_URI = 'https://profit-max-customer.vercel.app/api/customer?route=zoho-crm-callback';

  clearZohoMemoryStoresForTest();

  // 0. Read-only scopes & authorize URL
  assert.deepEqual(PROVIDER_CATALOG.zoho_crm.oauthScopes, [
    'ZohoCRM.modules.READ',
    'ZohoCRM.settings.READ',
  ]);
  const authUrlRes = buildProviderAuthorizeUrl('zoho_crm', 'zoho-state-1');
  assert.ok(authUrlRes.url?.includes('/oauth/v2/auth'));
  assert.ok(authUrlRes.url?.includes('access_type=offline'));
  assert.ok(authUrlRes.url?.includes('ZohoCRM.modules.READ%2CZohoCRM.settings.READ'));

  // 1. Multi-DC allowlist & SSRF guard
  assert.equal(resolveZohoAccountsServer('https://accounts.zoho.in', 'in'), 'https://accounts.zoho.in');
  assert.equal(resolveZohoAccountsServer('https://evil.example.com', 'eu'), 'https://accounts.zoho.eu');
  console.log('PASS: Multi-DC allowlist & untrusted accounts-server blocked');

  // 2. OAuth state validation & replay protection
  const validState = await createZohoOAuthState('user-1', 'tenant-1');
  const consumed = await consumeZohoOAuthState(validState, 'user-1', 'tenant-1');
  assert.equal(consumed.valid, true);
  const replayed = await consumeZohoOAuthState(validState, 'user-1', 'tenant-1');
  assert.equal(replayed.valid, false);
  if (!replayed.valid) assert.equal(replayed.reason, 'state_not_found_or_replayed');
  const invalid = await consumeZohoOAuthState('short', 'user-1', 'tenant-1');
  assert.equal(invalid.valid, false);
  console.log('PASS: OAuth state validation & replay protection');

  // 3. Tenant isolation
  const stateTenant1 = await createZohoOAuthState('user-1', 'tenant-1');
  const crossTenant = await consumeZohoOAuthState(stateTenant1, 'user-2', 'tenant-2');
  assert.equal(crossTenant.valid, false);
  if (!crossTenant.valid) assert.equal(crossTenant.reason, 'tenant_mismatch');
  console.log('PASS: Tenant isolation on OAuth state');

  // 4. Successful callback token exchange (IN data centre) & encrypted persistence
  const exchangeRes = await exchangeZohoAuthCode({
    code: 'zoho-auth-code',
    accountsServer: 'https://accounts.zoho.in',
    location: 'in',
    fetchImpl: async (url) => {
      assert.equal(String(url), 'https://accounts.zoho.in/oauth/v2/token');
      return makeJsonResponse(200, {
        access_token: '1000.zoho-access',
        refresh_token: '1000.zoho-refresh',
        api_domain: 'https://www.zohoapis.in',
        expires_in: 3600,
        token_type: 'Bearer',
      });
    },
  });
  assert.equal(exchangeRes.ok, true);
  if (exchangeRes.ok) {
    assert.equal(exchangeRes.tokens.api_domain, 'https://www.zohoapis.in');
    await saveZohoConnection('tenant-1', exchangeRes.tokens);
  }
  const saved = await getZohoIntegrationState('tenant-1');
  assert.equal(saved.connectionStatus, 'CONNECTED');
  assert.ok(saved.encryptedTokens?.startsWith('enc:v1:'));
  assert.equal((await getZohoIntegrationState('tenant-2')).connectionStatus, 'DISCONNECTED');
  console.log('PASS: Multi-DC token exchange, encrypted storage & tenant isolation');

  // 5. Automatic token refresh on expired token
  if (exchangeRes.ok) {
    await saveZohoConnection('tenant-1', {
      ...exchangeRes.tokens,
      access_token: '1000.expired',
      expiry_date: Date.now() - 10_000,
    });
  }
  const refreshed = await getValidZohoAccessToken('tenant-1', async (url) => {
    assert.equal(String(url), 'https://accounts.zoho.in/oauth/v2/token');
    return makeJsonResponse(200, {
      access_token: '1000.fresh-access',
      api_domain: 'https://www.zohoapis.in',
      expires_in: 3600,
    });
  });
  assert.equal(refreshed.ok, true);
  if (refreshed.ok) {
    assert.equal(refreshed.accessToken, '1000.fresh-access');
    assert.equal(refreshed.apiDomain, 'https://www.zohoapis.in');
  }
  console.log('PASS: Automatic token refresh');

  // 6. Module & field discovery
  const modsRes = await discoverZohoModules({
    tenantId: 'tenant-1',
    fetchImpl: async (url) => {
      assert.equal(String(url), 'https://www.zohoapis.in/crm/v2/settings/modules');
      return makeJsonResponse(200, {
        modules: [
          { api_name: 'Deals', singular_label: 'Deal', plural_label: 'Deals', api_supported: true, viewable: true },
          { api_name: 'Leads', singular_label: 'Lead', plural_label: 'Leads', api_supported: true, viewable: true },
        ],
      });
    },
  });
  assert.equal(modsRes.ok, true);
  if (modsRes.ok) assert.equal(modsRes.modules.length, 2);

  const fieldsRes = await discoverZohoModuleFields({
    tenantId: 'tenant-1',
    moduleApiName: 'Deals',
    fetchImpl: async (url) => {
      assert.equal(String(url), 'https://www.zohoapis.in/crm/v2/settings/fields?module=Deals');
      return makeJsonResponse(200, {
        fields: [
          { api_name: 'Amount', field_label: 'Amount', data_type: 'currency', read_only: false, system_mandatory: false },
          { api_name: 'Stage', field_label: 'Stage', data_type: 'picklist', read_only: false, system_mandatory: true },
        ],
      });
    },
  });
  assert.equal(fieldsRes.ok, true);
  if (fieldsRes.ok) assert.equal(fieldsRes.fields[0].apiName, 'Amount');
  console.log('PASS: Module & field discovery');

  // 7. Pagination & rate-limit handling
  const pageRes = await fetchZohoModuleRecords({
    tenantId: 'tenant-1',
    moduleApiName: 'Deals',
    page: 2,
    perPage: 15,
    fetchImpl: async (url) => {
      assert.ok(String(url).includes('/crm/v2/Deals?page=2&per_page=15'));
      return makeJsonResponse(200, {
        data: [{ id: 'deal-101', Amount: 50000, Stage: 'Closed Won', Currency: 'USD' }],
        info: { page: 2, per_page: 15, more_records: true, count: 1 },
      });
    },
  });
  assert.equal(pageRes.ok, true);
  if (pageRes.ok) assert.equal(pageRes.moreRecords, true);

  const rateLimitRes = await fetchZohoModuleRecords({
    tenantId: 'tenant-1',
    moduleApiName: 'Deals',
    fetchImpl: async () => makeJsonResponse(429, { message: 'Too many requests' }),
  });
  assert.equal(rateLimitRes.ok, false);
  if (!rateLimitRes.ok) assert.equal(rateLimitRes.code, 'ZOHO_RATE_LIMITED');
  console.log('PASS: API pagination & 429 rate-limit handling');

  // 8. Common Data Model mapping (null preserved, never 0), deduplication & import summary
  const r1 = mapZohoRecordToCommonModel('Deals', {
    id: 'deal-1',
    Amount: 40000,
    Currency: 'USD',
    Stage: 'Closed Won',
    Closing_Date: '2026-12-01',
    Lead_Source: 'Organic',
    Account_Name: { id: 'acc-1', name: 'Acme' },
    Owner: { id: 'own-1' },
  });
  const r2MissingAmount = mapZohoRecordToCommonModel('Deals', {
    id: 'deal-2',
    Stage: 'Qualification',
  });
  const r1Dup = mapZohoRecordToCommonModel('Deals', {
    id: 'deal-1',
    Amount: 40000,
    Stage: 'Closed Won',
  });
  assert.equal(r2MissingAmount.deal_value, null);
  const { validRecords, duplicateCount, invalidCount } = deduplicateAndValidateCrmRecords([
    r1,
    r2MissingAmount,
    r1Dup,
    mapZohoRecordToCommonModel('Deals', { Stage: 'No ID' }),
  ]);
  assert.equal(validRecords.length, 2);
  assert.equal(duplicateCount, 1);
  assert.equal(invalidCount, 1);
  const summary = summarizeImportedCrmMetrics(validRecords);
  assert.equal(summary.qualified_opportunities, 2);
  assert.equal(summary.pipeline_value, 40000);
  assert.equal(summary.win_rate_pct, 100);
  console.log('PASS: Common Data Model, null preservation & deduplication');

  // 9. Revoked/invalid credentials mark RECONNECT_REQUIRED
  if (exchangeRes.ok) {
    await saveZohoConnection('tenant-1', {
      ...exchangeRes.tokens,
      access_token: '1000.expired',
      expiry_date: Date.now() - 5_000,
    });
  }
  const revoked = await getValidZohoAccessToken('tenant-1', async () =>
    makeJsonResponse(400, { error: 'invalid_code' })
  );
  assert.equal(revoked.ok, false);
  const afterRevoke = await getZohoIntegrationState('tenant-1');
  assert.equal(afterRevoke.connectionStatus, 'RECONNECT_REQUIRED');
  assert.equal(afterRevoke.encryptedTokens, null);
  console.log('PASS: Invalid/revoked credentials handled');

  // 10. Disconnect & revocation
  if (exchangeRes.ok) {
    await saveZohoConnection('tenant-1', exchangeRes.tokens);
  }
  let revokeCalled = false;
  await disconnectZohoCrm('tenant-1', async (url) => {
    if (String(url).includes('https://accounts.zoho.in/oauth/v2/token/revoke')) revokeCalled = true;
    return makeJsonResponse(200, {});
  });
  assert.equal(revokeCalled, true);
  const afterDisconnect = await getZohoIntegrationState('tenant-1');
  assert.equal(afterDisconnect.connectionStatus, 'DISCONNECTED');
  assert.equal(afterDisconnect.encryptedTokens, null);
  console.log('PASS: Disconnect & token revocation');

  console.log('ALL 11 ZOHO CRM OAUTH & API CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
