import assert from 'node:assert/strict';
import {
  clearGoogleSheetsMemoryStoresForTest,
  consumeGoogleSheetsOAuthState,
  createGoogleSheetsOAuthState,
  disconnectGoogleSheets,
  exchangeGoogleAuthCode,
  extractMetricsFromSheetPreview,
  getGoogleSheetsIntegrationState,
  getGoogleSpreadsheetMetadata,
  getValidGoogleSheetsAccessToken,
  listGoogleSpreadsheets,
  previewGoogleSheetRange,
  saveGoogleSheetsConnection,
} from '../api/_lib/customer-handlers/googleSheetsOAuth.js';
import { decryptTokenPayload, encryptTokenPayload } from '../api/_lib/customer-handlers/tokenCrypto.js';
import { buildProviderAuthorizeUrl, PROVIDER_CATALOG } from '../api/_lib/customer-handlers/providers.js';

function makeJsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function run() {
  console.log('=== GOOGLE SHEETS OAUTH & API TEST SUITE ===');

  // Ensure deterministic test env without hitting live Redis/Supabase/Google
  delete process.env.REDIS_URL;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  process.env.GOOGLE_OAUTH_CLIENT_ID = 'test-google-client-id.apps.googleusercontent.com';
  process.env.GOOGLE_OAUTH_CLIENT_SECRET = 'test-google-client-secret';
  process.env.GOOGLE_OAUTH_REDIRECT_URI =
    'https://profit-max-customer.vercel.app/api/customer?route=google-sheets-callback';

  clearGoogleSheetsMemoryStoresForTest();

  // 0. Minimum scopes & authorize URL check
  assert.deepEqual(PROVIDER_CATALOG.google_sheets.oauthScopes, [
    'https://www.googleapis.com/auth/spreadsheets.readonly',
    'https://www.googleapis.com/auth/drive.metadata.readonly',
  ]);
  const authUrlRes = buildProviderAuthorizeUrl('google_sheets', 'state-123');
  assert.ok(authUrlRes.url?.includes('accounts.google.com/o/oauth2/v2/auth'));
  assert.ok(authUrlRes.url?.includes('access_type=offline'));

  // 1. Token encryption round-trip (AES-256-GCM)
  const encrypted = encryptTokenPayload({ access_token: 'secret-at', refresh_token: 'secret-rt' });
  assert.ok(encrypted.startsWith('enc:v1:'));
  assert.ok(!encrypted.includes('secret-at'));
  assert.ok(!encrypted.includes('secret-rt'));
  const decrypted = decryptTokenPayload<{ access_token: string; refresh_token: string }>(encrypted);
  assert.equal(decrypted.access_token, 'secret-at');
  assert.equal(decrypted.refresh_token, 'secret-rt');
  console.log('PASS: AES-256-GCM token encryption');

  // 2. Valid OAuth state + code exchange + encrypted storage
  const validState = await createGoogleSheetsOAuthState('user-a', 'tenant-a');
  const stateOk = await consumeGoogleSheetsOAuthState(validState, 'user-a', 'tenant-a');
  assert.equal(stateOk.valid, true);

  const exchangeOk = await exchangeGoogleAuthCode('auth-code-123', async () =>
    makeJsonResponse(200, {
      access_token: 'ya29.valid-access',
      refresh_token: '1//valid-refresh',
      expires_in: 3600,
      scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
      token_type: 'Bearer',
    })
  );
  assert.equal(exchangeOk.ok, true);
  if (exchangeOk.ok) {
    await saveGoogleSheetsConnection('tenant-a', exchangeOk.tokens, 'Google Sheets OAuth');
  }
  const savedState = await getGoogleSheetsIntegrationState('tenant-a');
  assert.equal(savedState.connectionStatus, 'CONNECTED');
  assert.ok(savedState.encryptedTokens?.startsWith('enc:v1:'));
  console.log('PASS: Valid OAuth callback & encrypted token persistence');

  // 3. Replayed state rejected
  const replay = await consumeGoogleSheetsOAuthState(validState, 'user-a', 'tenant-a');
  assert.equal(replay.valid, false);
  if (!replay.valid) {
    assert.equal(replay.reason, 'state_not_found_or_replayed');
  }
  console.log('PASS: Replayed state rejected');

  // 4. Invalid state rejected
  const invalid = await consumeGoogleSheetsOAuthState('bad', 'user-a', 'tenant-a');
  assert.equal(invalid.valid, false);
  console.log('PASS: Invalid state rejected');

  // 5. Tenant isolation on OAuth state & connection
  const stateTenantA = await createGoogleSheetsOAuthState('user-a', 'tenant-a');
  const crossTenant = await consumeGoogleSheetsOAuthState(stateTenantA, 'user-b', 'tenant-b');
  assert.equal(crossTenant.valid, false);
  if (!crossTenant.valid) {
    assert.equal(crossTenant.reason, 'tenant_mismatch');
  }
  const tenantBState = await getGoogleSheetsIntegrationState('tenant-b');
  assert.equal(tenantBState.connectionStatus, 'DISCONNECTED');
  console.log('PASS: Tenant isolation enforced');

  // 6. Token exchange failure handled cleanly
  const exchangeFail = await exchangeGoogleAuthCode('bad-code', async () =>
    makeJsonResponse(400, { error: 'invalid_grant', error_description: 'Code was already redeemed.' })
  );
  assert.equal(exchangeFail.ok, false);
  console.log('PASS: Token exchange failure handled');

  // 7. Token refresh on expired access token
  await saveGoogleSheetsConnection(
    'tenant-a',
    {
      access_token: 'ya29.expired',
      refresh_token: '1//valid-refresh',
      expiry_date: Date.now() - 10_000,
    },
    'Google Sheets OAuth'
  );
  const refreshedToken = await getValidGoogleSheetsAccessToken('tenant-a', async (url) => {
    assert.equal(String(url), 'https://oauth2.googleapis.com/token');
    return makeJsonResponse(200, {
      access_token: 'ya29.fresh-access',
      expires_in: 3600,
    });
  });
  assert.equal(refreshedToken.ok, true);
  if (refreshedToken.ok) {
    assert.equal(refreshedToken.accessToken, 'ya29.fresh-access');
  }
  console.log('PASS: Automatic token refresh');

  // 8. Spreadsheet listing with pagination
  const listRes = await listGoogleSpreadsheets({
    tenantId: 'tenant-a',
    pageToken: 'page-2',
    pageSize: 10,
    fetchImpl: async (url) => {
      assert.ok(String(url).includes('https://www.googleapis.com/drive/v3/files'));
      assert.ok(String(url).includes('pageToken=page-2'));
      return makeJsonResponse(200, {
        nextPageToken: 'page-3',
        files: [{ id: 'sheet-abc', name: 'Q4 Revenue Telemetry', modifiedTime: '2026-12-09T10:00:00Z' }],
      });
    },
  });
  assert.equal(listRes.ok, true);
  if (listRes.ok) {
    assert.equal(listRes.spreadsheets.length, 1);
    assert.equal(listRes.nextPageToken, 'page-3');
  }
  console.log('PASS: Spreadsheet listing & pagination');

  // 9. Sheet metadata & tab discovery
  const metaRes = await getGoogleSpreadsheetMetadata({
    tenantId: 'tenant-a',
    spreadsheetId: 'https://docs.google.com/spreadsheets/d/sheet-abc/edit#gid=0',
    fetchImpl: async (url) => {
      assert.ok(String(url).includes('/v4/spreadsheets/sheet-abc'));
      return makeJsonResponse(200, {
        spreadsheetId: 'sheet-abc',
        properties: { title: 'Q4 Revenue Telemetry', locale: 'en_US' },
        sheets: [{ properties: { sheetId: 0, title: 'Summary', index: 0, gridProperties: { rowCount: 100, columnCount: 12 } } }],
      });
    },
  });
  assert.equal(metaRes.ok, true);
  if (metaRes.ok) {
    assert.equal(metaRes.sheets[0].title, 'Summary');
  }
  console.log('PASS: Sheet metadata & tab discovery');

  // 10. Range preview & metric extraction
  const previewRes = await previewGoogleSheetRange({
    tenantId: 'tenant-a',
    spreadsheetId: 'sheet-abc',
    sheetTitle: 'Summary',
    range: 'A1:D5',
    fetchImpl: async () =>
      makeJsonResponse(200, {
        range: 'Summary!A1:D2',
        values: [
          ['Revenue', 'Marketing_Spend', 'Win_Rate'],
          [250000, 40000, 28.5],
        ],
      }),
  });
  assert.equal(previewRes.ok, true);
  if (previewRes.ok) {
    const extracted = extractMetricsFromSheetPreview(previewRes.headers, previewRes.rows);
    assert.equal(extracted.metrics.total_revenue, 250000);
    assert.equal(extracted.metrics.marketing_spend, 40000);
    assert.equal(extracted.metrics.win_rate_pct, 28.5);
  }
  console.log('PASS: Range preview & read-only metric extraction');

  // 11. Revoked access marks RECONNECT_REQUIRED & clears tokens
  await saveGoogleSheetsConnection(
    'tenant-a',
    {
      access_token: 'ya29.revoked',
      refresh_token: '1//revoked-refresh',
      expiry_date: Date.now() - 5_000,
    },
    'Google Sheets OAuth'
  );
  const revokedRes = await getValidGoogleSheetsAccessToken('tenant-a', async () =>
    makeJsonResponse(400, { error: 'invalid_grant', error_description: 'Token has been expired or revoked.' })
  );
  assert.equal(revokedRes.ok, false);
  const afterRevoke = await getGoogleSheetsIntegrationState('tenant-a');
  assert.equal(afterRevoke.connectionStatus, 'RECONNECT_REQUIRED');
  assert.equal(afterRevoke.encryptedTokens, null);
  console.log('PASS: Revoked access handled & tokens cleared');

  // 12. Disconnect clears tokens and calls Google revoke endpoint
  await saveGoogleSheetsConnection('tenant-a', {
    access_token: 'ya29.active',
    refresh_token: '1//active-refresh',
    expiry_date: Date.now() + 3600_000,
  });
  let revokeCalled = false;
  await disconnectGoogleSheets('tenant-a', async (url) => {
    if (String(url).includes('oauth2.googleapis.com/revoke')) revokeCalled = true;
    return makeJsonResponse(200, {});
  });
  assert.equal(revokeCalled, true);
  const afterDisconnect = await getGoogleSheetsIntegrationState('tenant-a');
  assert.equal(afterDisconnect.connectionStatus, 'DISCONNECTED');
  assert.equal(afterDisconnect.encryptedTokens, null);
  console.log('PASS: Disconnect & token revocation');

  console.log('ALL 12 GOOGLE SHEETS OAUTH & API CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
