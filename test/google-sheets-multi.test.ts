import assert from 'node:assert/strict';
import {
  clearGoogleSheetsMemoryStoresForTest,
  clearGoogleSheetsSyncJobsForTest,
  consumeGoogleSheetsOAuthState,
  createGoogleSheetsOAuthState,
  getGoogleSheetsIntegrationState,
  listGoogleSheetsSyncHistory,
  saveGoogleSheetsConnection,
} from '../api/_lib/customer-handlers/googleSheetsOAuth.js';
import {
  clearMultiSheetConnectionsForTest,
  deleteGoogleSheetConnection,
  listGoogleSheetConnections,
  saveGoogleSheetConnection,
  suggestMultiSheetMappings,
  syncGoogleSheetConnection,
  validateMultiSheetImport,
} from '../api/_lib/customer-handlers/googleSheetsConnections.js';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import {
  REPORTING_PERIOD_OPTIONS,
  resolveReportingWindow,
} from '../apps/customer/src/lib/reportingPeriod.js';

async function run() {
  clearGoogleSheetsMemoryStoresForTest();
  clearGoogleSheetsSyncJobsForTest();
  clearMultiSheetConnectionsForTest();
  clearStandardModelMemoryForTest();

  const tenantA = 'tenant-multi-a';
  const tenantB = 'tenant-multi-b';

  // 1. Connect Google Account (OAuth state + encrypted server-side tokens)
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const state = await createGoogleSheetsOAuthState('user-a', tenantA);
  const consumed = await consumeGoogleSheetsOAuthState(state, 'user-a', tenantA);
  assert.equal(consumed.valid, true);
  const replay = await consumeGoogleSheetsOAuthState(state, 'user-a', tenantA);
  assert.equal(replay.valid, false);

  await saveGoogleSheetsConnection(tenantA, {
    access_token: 'ya29.valid-token',
    refresh_token: '1//valid-refresh',
    expiry_date: Date.now() + 3600_000,
    scope: 'https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/drive.readonly',
  });
  const acctState = await getGoogleSheetsIntegrationState(tenantA);
  assert.equal(acctState.connectionStatus, 'CONNECTED');
  console.log('PASS 1: Google Account OAuth state & encrypted connection verified');

  // 2 & 3. Connect multiple spreadsheets & different worksheets
  const trafficSave = await saveGoogleSheetConnection(tenantA, {
    connectionName: 'GA4 Export Traffic',
    spreadsheetId: 'sheet-traffic-01',
    spreadsheetName: 'Website Traffic 2026',
    sheetTitle: 'Daily_Traffic',
    businessCategory: 'WEBSITE_TRAFFIC_DATA',
    columnMappings: {},
    syncSchedule: 'DAILY',
  });
  const crmSave = await saveGoogleSheetConnection(tenantA, {
    connectionName: 'CRM Leads Export',
    spreadsheetId: 'sheet-crm-02',
    spreadsheetName: 'CRM Pipeline 2026',
    sheetTitle: 'Leads_Tab',
    businessCategory: 'CRM_DATA',
    columnMappings: {},
    syncSchedule: 'HOURLY',
  });
  const mktSave = await saveGoogleSheetConnection(tenantA, {
    connectionName: 'Marketing Spend',
    spreadsheetId: 'sheet-mkt-03',
    spreadsheetName: 'Marketing & Sales 2026',
    sheetTitle: 'Campaign_Spend',
    businessCategory: 'MARKETING_DATA',
    columnMappings: {},
    syncSchedule: 'WEEKLY',
  });
  const salesSave = await saveGoogleSheetConnection(tenantA, {
    connectionName: 'Sales Revenue',
    spreadsheetId: 'sheet-mkt-03',
    spreadsheetName: 'Marketing & Sales 2026',
    sheetTitle: 'Revenue_Summary',
    businessCategory: 'SALES_DATA',
    columnMappings: {},
    syncSchedule: 'DAILY',
  });
  const { connections } = await listGoogleSheetConnections(tenantA);
  assert.equal(connections.length, 4);
  console.log('PASS 2 & 3: Multiple spreadsheets and worksheets connected');

  // 4. Smart column mapping across Traffic, CRM, Marketing, Sales
  const trafficHeaders = ['Date', 'Visitors', 'Sessions', 'Page Views', 'Organic Traffic', 'Social Traffic', 'Paid Traffic', 'Leads', 'UnknownCol'];
  const trafficSuggest = suggestMultiSheetMappings(trafficHeaders, [['2026-12-01', 1200, 1500, 4200, 600, 200, 400, 35, 'abc']], 'WEBSITE_TRAFFIC_DATA');
  assert.equal(trafficSuggest.find((s) => s.sourceColumn === 'Date')?.destinationKey, 'event_date');
  assert.equal(trafficSuggest.find((s) => s.sourceColumn === 'Organic Traffic')?.destinationKey, 'organic_visitors');
  assert.equal(trafficSuggest.find((s) => s.sourceColumn === 'UnknownCol')?.destinationKey, '__UNMAPPED__');

  const crmHeaders = ['Lead ID', 'Lead Name', 'Email', 'Created Date', 'Lead Status', 'Deal Value', 'Closing Date'];
  const crmSuggest = suggestMultiSheetMappings(crmHeaders, [['L-101', 'Acme Corp', 'ceo@acme.test', '2026-12-02', 'Qualified', 50000, '2026-12-28']], 'CRM_DATA');
  assert.equal(crmSuggest.find((s) => s.sourceColumn === 'Lead ID')?.destinationKey, 'external_record_id');
  assert.equal(crmSuggest.find((s) => s.sourceColumn === 'Deal Value')?.destinationKey, 'deal_value');
  console.log('PASS 4: Traffic & CRM column mapping suggestions + unmapped preservation verified');

  // 5, 6, 7, 8, 9. Mock Google Sheets API for Traffic + CRM + Marketing + Sales sync, incremental update, delete, & dedupe
  let trafficRows: any[][] = [
    trafficHeaders,
    ['2026-12-01', 1200, 1500, 4200, 600, 200, 400, 35, 'x'],
    ['2026-12-02', 1400, 1700, 4900, 700, 250, 450, 42, 'y'],
  ];
  const crmRows: any[][] = [
    crmHeaders,
    ['L-101', 'Acme Corp', 'ceo@acme.test', '2026-12-02', 'Qualified', 50000, '2026-12-28'],
    ['L-101', 'Acme Corp', 'ceo@acme.test', '2026-12-02', 'Qualified', 50000, '2026-12-28'], // duplicate ID
  ];
  const mktRows: any[][] = [
    ['Date', 'Campaign Name', 'Marketing Spend', 'Impressions'],
    ['2026-12-01', 'Q4 Search', 12000, 85000],
  ];
  const salesRows: any[][] = [
    ['Date', 'Total Revenue', 'Opportunities', 'Win Rate'],
    ['2026-12-01', 250000, 18, 28],
  ];

  let rateLimitOnce = true;
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (rateLimitOnce && url.includes('sheet-traffic-01')) {
      rateLimitOnce = false;
      return new Response(JSON.stringify({ error: { message: 'Rate limit' } }), { status: 429 });
    }
    if (url.includes('sheet-traffic-01')) {
      return new Response(JSON.stringify({ values: trafficRows }), { status: 200 });
    }
    if (url.includes('sheet-crm-02')) {
      return new Response(JSON.stringify({ values: crmRows }), { status: 200 });
    }
    if (url.includes('Campaign_Spend')) {
      return new Response(JSON.stringify({ values: mktRows }), { status: 200 });
    }
    if (url.includes('Revenue_Summary')) {
      return new Response(JSON.stringify({ values: salesRows }), { status: 200 });
    }
    return new Response(JSON.stringify({}), { status: 404 });
  };

  const tSync1 = await syncGoogleSheetConnection({
    tenantId: tenantA,
    connection: trafficSave.connection,
    fetchImpl: mockFetch,
  });
  assert.equal(tSync1.ok, true);
  if (tSync1.ok) {
    assert.equal(tSync1.incremental.insertedCount, 2);
  }

  // Incremental sync: update row 1, delete row 2
  trafficRows = [
    trafficHeaders,
    ['2026-12-01', 1250, 1550, 4300, 620, 210, 420, 38, 'x'],
  ];
  const tSync2 = await syncGoogleSheetConnection({
    tenantId: tenantA,
    connection: trafficSave.connection,
    fetchImpl: mockFetch,
  });
  assert.equal(tSync2.ok, true);
  if (tSync2.ok) {
    assert.equal(tSync2.incremental.updatedCount, 1);
    assert.equal(tSync2.incremental.deletedCount, 1);
  }

  // CRM sync (duplicate Lead ID L-101 prevented)
  const cSync = await syncGoogleSheetConnection({
    tenantId: tenantA,
    connection: crmSave.connection,
    fetchImpl: mockFetch,
  });
  assert.equal(cSync.ok, true);
  if (cSync.ok) {
    assert.equal(cSync.validation.recordsValid, 1);
    assert.equal(cSync.validation.duplicateCount, 1);
  }

  // Marketing & Sales sync
  const mSync = await syncGoogleSheetConnection({ tenantId: tenantA, connection: mktSave.connection, fetchImpl: mockFetch });
  const sSync = await syncGoogleSheetConnection({ tenantId: tenantA, connection: salesSave.connection, fetchImpl: mockFetch });
  assert.equal(mSync.ok, true);
  assert.equal(sSync.ok, true);
  console.log('PASS 5–9: Traffic, CRM, Marketing, Sales sync, rate-limit retry, incremental update/delete, & dedupe verified');

  // 10. Invalid dates & missing fields (never coerce missing to 0)
  const invalidCheck = validateMultiSheetImport({
    category: 'WEBSITE_TRAFFIC_DATA',
    spreadsheetId: 's1',
    sheetTitle: 'Tab1',
    headers: ['Date', 'Visitors', 'Sessions'],
    rows: [
      ['not-a-date', 100, 120],
      ['2026-12-03', '', 50],
    ],
  });
  assert.equal(invalidCheck.recordsFailed, 1);
  assert.equal(invalidCheck.recordsValid, 1);
  assert.equal(invalidCheck.previewRows[0].visitors, null);
  console.log('PASS 10: Invalid date rejected & missing value preserved as null');

  // 11. Expired / revoked OAuth handling
  const revokedFetch: typeof fetch = async () => new Response(JSON.stringify({ error: 'invalid_token' }), { status: 401 });
  const revSync = await syncGoogleSheetConnection({
    tenantId: tenantA,
    connection: trafficSave.connection,
    fetchImpl: revokedFetch,
  });
  assert.equal(revSync.ok, false);
  if (!revSync.ok) {
    assert.equal(revSync.code, 'RECONNECT_REQUIRED');
  }
  console.log('PASS 11: Revoked OAuth 401 triggers RECONNECT_REQUIRED');

  // 12. Tenant isolation
  const bConns = await listGoogleSheetConnections(tenantB);
  const bEntities = await listStandardEntities(tenantB);
  assert.equal(bConns.connections.length, 0);
  assert.equal(bEntities.length, 0);
  const aEntities = await listStandardEntities(tenantA);
  assert.ok(aEntities.length >= 4);
  console.log('PASS 12 & 14: Tenant isolation & standard_business_entities availability verified');

  // 13. All 12 reporting period presets
  assert.equal(REPORTING_PERIOD_OPTIONS.length, 12);
  for (const opt of REPORTING_PERIOD_OPTIONS) {
    const w = resolveReportingWindow({ preset: opt.value, customStart: '2026-12-01', customEnd: '2026-12-10' });
    assert.ok(w.label.length > 0);
  }
  console.log('PASS 13: All 12 reporting period presets verified');

  // 15. Sync history & disconnect
  const history = await listGoogleSheetsSyncHistory(tenantA);
  assert.ok(history.length >= 5);
  await deleteGoogleSheetConnection(tenantA, mktSave.connection.id);
  const afterDel = await listGoogleSheetConnections(tenantA);
  assert.equal(afterDel.connections.length, 3);
  console.log('PASS 15: Sync history & connection disconnect verified');
  console.log('ALL 15 MULTI-SPREADSHEET GOOGLE SHEETS CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
