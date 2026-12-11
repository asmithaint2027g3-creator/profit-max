import assert from 'node:assert/strict';
import {
  clearMultiSheetConnectionsForTest,
  listGoogleSheetConnections,
} from '../api/_lib/customer-handlers/googleSheetsConnections.js';
import {
  autoConnectAndSyncSpreadsheet,
  classifyTabByContent,
  discoverAndAnalyzeSpreadsheet,
  mapColumnsSemantically,
  profileColumns,
} from '../api/_lib/customer-handlers/googleSheetsIntelligence.js';
import {
  clearGoogleSheetsMemoryStoresForTest,
  clearGoogleSheetsSyncJobsForTest,
  saveGoogleSheetsConnection,
} from '../api/_lib/customer-handlers/googleSheetsOAuth.js';
import {
  clearStandardModelMemoryForTest,
  listStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { computeExecutiveOverviewState } from '../apps/customer/src/lib/executiveAnalyticsEngine.js';
import { resolveReportingWindow } from '../apps/customer/src/lib/reportingPeriod.js';

async function run() {
  clearGoogleSheetsMemoryStoresForTest();
  clearGoogleSheetsSyncJobsForTest();
  clearMultiSheetConnectionsForTest();
  clearStandardModelMemoryForTest();

  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const tenantA = 'tenant-auto-a';
  const tenantB = 'tenant-auto-b';

  await saveGoogleSheetsConnection(tenantA, {
    access_token: 'ya29.auto-valid',
    refresh_token: '1//auto-refresh',
    expiry_date: Date.now() + 3600_000,
  });

  // Realistic spreadsheet with unfamiliar tab names, varied column names, ambiguous headers, & an empty/unrecognized tab
  const mockSpreadsheetId = 'auto-sheet-001';
  const tabsData: Record<string, any[][]> = {
    Tab_Alpha_Events: [
      ['Transaction Date', 'Unique Visitors', 'Sessions', 'Page Views', 'Page URL', 'EmptyCol'],
      ['2026-12-08', 1500, 1900, 5400, '/pricing', ''],
      ['2026-12-09', 1800, 2200, 6100, '/demo', ''],
    ],
    Sheet_Beta_Pipeline: [
      ['Lead ID', 'Created Date', 'Lead Name', 'Email', 'Deal Amount', 'Deal Stage', 'Rate'],
      ['L-501', '2026-12-08', 'Acme Labs', 'ops@acme.test', '$45,000', 'Proposal', '0.25'],
    ],
    Ledger_2026: [
      ['Transaction Date', 'Revenue Amount', 'Campaign Cost', 'Gross Margin', 'Sales Rep', 'Region', 'Product'],
      ['2026-12-09', '$120,000', '$15,000', '72%', 'Priya', 'India', 'Motion Studio'],
    ],
    Notes_Unrelated: [
      ['RandomNote', 'OwnerInitials'],
      ['Call back Tuesday', 'JD'],
    ],
  };

  const mockFetch: typeof fetch = async (input) => {
    const url = decodeURIComponent(String(input));
    if (url.includes('fields=spreadsheetId,properties')) {
      return new Response(
        JSON.stringify({
          spreadsheetId: mockSpreadsheetId,
          properties: { title: 'Unified Commercial Workbook' },
          sheets: [
            { properties: { sheetId: 1, title: 'Tab_Alpha_Events', index: 0, gridProperties: { rowCount: 100, columnCount: 6 } } },
            { properties: { sheetId: 2, title: 'Sheet_Beta_Pipeline', index: 1, gridProperties: { rowCount: 100, columnCount: 7 } } },
            { properties: { sheetId: 3, title: 'Ledger_2026', index: 2, gridProperties: { rowCount: 100, columnCount: 7 } } },
            { properties: { sheetId: 4, title: 'Notes_Unrelated', index: 3, gridProperties: { rowCount: 50, columnCount: 2 } } },
          ],
        }),
        { status: 200 }
      );
    }
    for (const [tabName, values] of Object.entries(tabsData)) {
      if (url.includes(`'${tabName}'!`)) {
        return new Response(JSON.stringify({ range: `'${tabName}'!A1:Z25`, values }), { status: 200 });
      }
    }
    return new Response(JSON.stringify({ error: { message: 'Not found' } }), { status: 404 });
  };

  // B, C, D, E: Automatic Discovery, Type Profiling, Semantic Mapping, Ambiguity Detection
  const disc = await discoverAndAnalyzeSpreadsheet({
    tenantId: tenantA,
    spreadsheetId: mockSpreadsheetId,
    fetchImpl: mockFetch,
  });
  assert.equal(disc.ok, true);
  if (disc.ok) {
    assert.equal(disc.report.tabsDiscovered, 4);
    assert.equal(disc.report.classifiedTabsCount, 3); // Notes_Unrelated -> UNCLASSIFIED
    assert.ok(disc.report.detectedCategories.includes('WEBSITE_TRAFFIC_DATA'));
    assert.ok(disc.report.detectedCategories.includes('CRM_DATA'));
    assert.ok(disc.report.detectedCategories.includes('SALES_DATA'));

    const beta = disc.report.tabs.find((t) => t.sheetTitle === 'Sheet_Beta_Pipeline')!;
    assert.equal(beta.category, 'CRM_DATA');
    // Ambiguous "Rate" must NOT be silently mapped
    assert.equal(beta.ambiguousColumns.length, 1);
    assert.equal(beta.ambiguousColumns[0].column, 'Rate');
    assert.equal(beta.mappings.find((m) => m.sourceColumn === 'Rate')?.destinationKey, '__UNMAPPED__');

    const alpha = disc.report.tabs.find((t) => t.sheetTitle === 'Tab_Alpha_Events')!;
    assert.equal(alpha.category, 'WEBSITE_TRAFFIC_DATA');
    assert.equal(alpha.columnProfiles.find((p) => p.header === 'EmptyCol')?.isEmptyColumn, true);

    const notes = disc.report.tabs.find((t) => t.sheetTitle === 'Notes_Unrelated')!;
    assert.equal(notes.category, 'UNCLASSIFIED');
  }
  console.log('PASS B–E: Automatic tab discovery, content classification, type profiling & ambiguity safety verified');

  // A, F, G, H, I: 1-Click Auto-Connect & Sync + Idempotency
  const auto1 = await autoConnectAndSyncSpreadsheet({
    tenantId: tenantA,
    spreadsheetId: mockSpreadsheetId,
    fetchImpl: mockFetch,
  });
  assert.equal(auto1.ok, true);
  if (auto1.ok) {
    assert.equal(auto1.syncedTabs.length, 3);
    assert.equal(auto1.totals.recordsImported, 4); // 2 traffic + 1 CRM + 1 sales
  }

  // Re-running auto-connect on same spreadsheet must be idempotent (0 duplicates)
  const auto2 = await autoConnectAndSyncSpreadsheet({
    tenantId: tenantA,
    spreadsheetId: mockSpreadsheetId,
    fetchImpl: mockFetch,
  });
  assert.equal(auto2.ok, true);
  const connsA = await listGoogleSheetConnections(tenantA);
  assert.equal(connsA.connections.length, 3);
  const entitiesA = await listStandardEntities(tenantA);
  assert.equal(entitiesA.length, 4);

  // J: Tenant isolation
  const connsB = await listGoogleSheetConnections(tenantB);
  const entitiesB = await listStandardEntities(tenantB);
  assert.equal(connsB.connections.length, 0);
  assert.equal(entitiesB.length, 0);
  console.log('PASS F–J: 1-click Auto-Connect, idempotent re-sync, multi-tab connections & tenant isolation verified');

  // K, L, M, N: Executive Overview calculates supported metrics from auto-discovered data & leaves unsupported null
  const win = resolveReportingWindow({ preset: 'last_7_days', customStart: '', customEnd: '' }, new Date(2026, 11, 11));
  const execOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: entitiesA,
    resolvedWindow: win,
    currency: 'USD',
  });
  assert.equal(execOut.current.visitors, 3300); // 1500 + 1800
  assert.equal(execOut.current.sessions, 4100); // 1900 + 2200
  assert.equal(execOut.current.pageViews, 11500);
  assert.equal(execOut.current.totalRevenue, 120000);
  assert.equal(execOut.snapshot.pipelineValue, 45000);
  assert.equal(execOut.revenueByProductSeries[0].name, 'Motion Studio');
  assert.equal(execOut.revenueByRegionSeries[0].name, 'India');
  assert.equal(execOut.revenueBySalespersonSeries[0].name, 'Priya');
  // Customer category was missing in this workbook -> retention/CAC/LTV remain null (never fabricated!)
  assert.equal(execOut.cohort.cac, null);
  assert.equal(execOut.cohort.ltv, null);
  assert.equal(execOut.cohort.retentionPct, null);
  console.log('PASS K–N: Executive Overview KPIs & charts match auto-discovered data; missing categories stay null');

  // Standalone helper unit sanity
  const prof = profileColumns(['Date', 'Email'], [['2026-12-01', 'a@b.com']]);
  assert.equal(prof[0].inferredType, 'date');
  assert.equal(prof[1].inferredType, 'email');
  const mapped = mapColumnsSemantically(['Date', 'Email'], [['2026-12-01', 'a@b.com']], prof);
  const cls = classifyTabByContent('Sheet1', mapped);
  assert.equal(cls.category, 'CRM_DATA');
  console.log('ALL AUTOMATIC GOOGLE SHEETS INTELLIGENCE CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
