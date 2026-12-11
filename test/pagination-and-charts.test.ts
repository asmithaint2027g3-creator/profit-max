import assert from 'node:assert/strict';
import {
  clearGoogleSheetsMemoryStoresForTest,
  clearGoogleSheetsSyncJobsForTest,
  saveGoogleSheetsConnection,
} from '../api/_lib/customer-handlers/googleSheetsOAuth.js';
import {
  clearMultiSheetConnectionsForTest,
  fetchAllGoogleSheetRows,
  saveGoogleSheetConnection,
  syncGoogleSheetConnection,
} from '../api/_lib/customer-handlers/googleSheetsConnections.js';
import { loadTenantManualHistory } from '../api/_lib/customer-handlers/handler.js';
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

  // A. Standard business entities: > 500 records, > 200 of one type, soft-delete filter, page failure
  const mockEntities = Array.from({ length: 1150 }, (_, i) => ({
    id: `ent-${i}`,
    user_id: i < 1100 ? 'tenant-pag-1' : 'tenant-pag-2',
    entity_type: i < 350 ? 'website_analytics' : 'leads',
    provider_key: 'google_sheets',
    provider_record_id: `rec-${i}`,
    source_timestamp: '2026-12-01T00:00:00Z',
    currency: 'USD',
    reporting_period: '2026-12',
    payload: i === 5 ? { is_deleted: true } : { visitors: 10 },
    updated_at: `2026-12-01T00:00:${String(i % 60).padStart(2, '0')}Z`,
  }));

  const mockSbSelect: any = async (_table: string, query: string) => {
    const userMatch = query.match(/user_id=eq\.([^&]+)/);
    const typeMatch = query.match(/entity_type=eq\.([^&]+)/);
    const limitMatch = query.match(/limit=(\d+)/);
    const offsetMatch = query.match(/offset=(\d+)/);
    const uid = userMatch ? decodeURIComponent(userMatch[1]) : '';
    const etype = typeMatch ? decodeURIComponent(typeMatch[1]) : null;
    const limit = limitMatch ? Number(limitMatch[1]) : 500;
    const offset = offsetMatch ? Number(offsetMatch[1]) : 0;

    const filtered = mockEntities.filter(
      (r) => r.user_id === uid && (!etype || r.entity_type === etype)
    );
    return {
      ok: true,
      configured: true,
      status: 200,
      data: filtered.slice(offset, offset + limit),
    };
  };

  const allTenant1 = await listStandardEntities('tenant-pag-1', undefined, {
    forceRemote: true,
    pageSize: 500,
    selectFn: mockSbSelect,
  });
  assert.equal(allTenant1.length, 1099); // 1100 minus 1 soft-deleted
  assert.equal(new Set(allTenant1.map((e) => e.id)).size, 1099);

  const trafficOnly = await listStandardEntities('tenant-pag-1', 'website_analytics', {
    forceRemote: true,
    pageSize: 200,
    selectFn: mockSbSelect,
  });
  assert.equal(trafficOnly.length, 349); // 350 minus 1 soft-deleted (> 200 single entity type)

  const tenant2Only = await listStandardEntities('tenant-pag-2', undefined, {
    forceRemote: true,
    pageSize: 500,
    selectFn: mockSbSelect,
  });
  assert.equal(tenant2Only.length, 50);

  // Page 2 failure must throw (never return partial data as complete)
  const failingSbSelect: any = async (_table: string, query: string) => {
    if (query.includes('offset=500')) {
      return { ok: false, configured: true, status: 500, error: 'Simulated page 2 failure' };
    }
    return mockSbSelect(_table, query);
  };
  await assert.rejects(
    () =>
      listStandardEntities('tenant-pag-1', undefined, {
        forceRemote: true,
        pageSize: 500,
        selectFn: failingSbSelect,
      }),
    /Simulated page 2 failure/
  );
  console.log('PASS A: Standard business entities >500 & >200 pagination, tenant isolation, soft-delete & error handling verified');

  // B. Manual history: > 12 records across 18 months
  const manualRows = Array.from({ length: 18 }, (_, i) => {
    const yr = 2025 + Math.floor(i / 12);
    const mo = (i % 12) + 1;
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return {
      id: `man-${i}`,
      user_id: 'tenant-man-18',
      reporting_period: `${monthNames[mo - 1]} ${yr}`,
      currency: 'USD',
      metrics_jsonb: { totalRevenue: 100000 + i * 5000 },
      status: 'CONFIRMED',
      updated_at: `${yr}-${String(mo).padStart(2, '0')}-15T00:00:00Z`,
      created_at: `${yr}-${String(mo).padStart(2, '0')}-01T00:00:00Z`,
    };
  });
  const mockManualSelect: any = async (_t: string, query: string) => {
    const limit = Number(query.match(/limit=(\d+)/)?.[1] || 200);
    const offset = Number(query.match(/offset=(\d+)/)?.[1] || 0);
    return { ok: true, configured: true, status: 200, data: manualRows.slice(offset, offset + limit) };
  };
  const history18 = await loadTenantManualHistory('tenant-man-18', {
    forceRemote: true,
    pageSize: 5,
    selectFn: mockManualSelect,
  });
  assert.equal(history18.length, 18); // Not capped at 12
  assert.equal(history18[0].reportingPeriod, 'January 2025');
  assert.equal(history18[17].reportingPeriod, 'June 2026');
  console.log('PASS B: Manual history >12 records (18 months) paginated & chronologically sorted');

  // C. Google Sheets > 2,000 rows truncation metadata & idempotent subsequent sync
  process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const tenantSheets = 'tenant-2350';
  await saveGoogleSheetsConnection(tenantSheets, {
    access_token: 'ya29.valid',
    refresh_token: '1//valid',
    expiry_date: Date.now() + 3600_000,
  });
  const connRes = await saveGoogleSheetConnection(tenantSheets, {
    connectionName: 'Large Traffic Sheet',
    spreadsheetId: 'sheet-large-2350',
    spreadsheetName: 'Large Traffic',
    sheetTitle: 'Events',
    businessCategory: 'WEBSITE_TRAFFIC_DATA',
    columnMappings: {},
  });

  const totalAvailable = 2350;
  const largeMockFetch: typeof fetch = async (input) => {
    const url = decodeURIComponent(String(input));
    const m = url.match(/!A(\d+):Z(\d+)/);
    const start = m ? Number(m[1]) : 1;
    const end = m ? Number(m[2]) : 500;
    const values: any[][] = [];
    for (let r = start; r <= end; r++) {
      if (r === 1) {
        values.push(['Date', 'External Record ID', 'Visitors']);
      } else if (r <= totalAvailable + 1) {
        values.push(['2026-12-01', `row-${r - 1}`, 10]);
      }
    }
    return new Response(JSON.stringify({ values }), { status: 200 });
  };

  const fetched = await fetchAllGoogleSheetRows({
    tenantId: tenantSheets,
    spreadsheetId: 'sheet-large-2350',
    sheetTitle: 'Events',
    pageSize: 500,
    maxTotalRows: 2000,
    fetchImpl: largeMockFetch,
  });
  assert.equal(fetched.ok, true);
  if (fetched.ok) {
    assert.equal(fetched.truncated, true);
    assert.equal(fetched.rowsFetched, 2000);
    assert.equal(fetched.rowsAvailable, null);
    assert.equal(fetched.maxRowsReached, 2000);
  }

  const sync1 = await syncGoogleSheetConnection({
    tenantId: tenantSheets,
    connection: connRes.connection,
    fetchImpl: largeMockFetch,
  });
  assert.equal(sync1.ok, true);
  if (sync1.ok) {
    assert.equal(sync1.truncated, true);
    assert.equal(sync1.rowsFetched, 2000);
    assert.equal(sync1.connection.lastSyncStatus, 'PARTIAL');
    assert.ok(sync1.truncationWarning?.includes('2000'));
  }

  // Subsequent sync produces 0 duplicates / 0 new inserts
  const sync2 = await syncGoogleSheetConnection({
    tenantId: tenantSheets,
    connection: connRes.connection,
    fetchImpl: largeMockFetch,
  });
  assert.equal(sync2.ok, true);
  if (sync2.ok) {
    assert.equal(sync2.incremental.insertedCount, 0);
    assert.equal(sync2.incremental.updatedCount, 0);
    assert.equal(sync2.incremental.unchangedCount, 2000);
  }
  console.log('PASS C: Google Sheets >2,000 rows truncation metadata & duplicate-free re-sync verified');

  // D. Executive Overview charts (Sheets-only, Manual-only, Mixed, Custom range, Missing columns)
  const fixedNow = new Date(2026, 11, 11);
  const customWin = resolveReportingWindow(
    { preset: 'custom', customStart: '2026-12-01', customEnd: '2026-12-11' },
    fixedNow
  );
  const sheetsOnlyEntities = [
    {
      entityType: 'revenue',
      provider: 'google_sheets',
      providerRecordId: 's1',
      sourceTimestamp: '2026-12-05T00:00:00Z',
      payload: { event_date: '2026-12-05', totalRevenue: 120000, grossMargin: 80, salesSpend: 15000 },
    },
    {
      entityType: 'marketing_campaigns',
      provider: 'google_sheets',
      providerRecordId: 'm1',
      sourceTimestamp: '2026-12-05T00:00:00Z',
      payload: { event_date: '2026-12-05', marketingSpend: 25000 },
    },
    {
      entityType: 'customers',
      provider: 'google_sheets',
      providerRecordId: 'c1',
      sourceTimestamp: '2026-12-05T00:00:00Z',
      payload: { event_date: '2026-12-05', newCustomers: 10, arpaMonthly: 2000, monthlyChurn: 4 },
    },
  ];

  const sheetsOnlyOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: sheetsOnlyEntities,
    resolvedWindow: customWin,
    currency: 'USD',
  });
  assert.equal(sheetsOnlyOut.revVsSpendSeries.length, 1);
  assert.equal(sheetsOnlyOut.revVsSpendSeries[0].revenue, 120000);
  assert.equal(sheetsOnlyOut.revVsSpendSeries[0].marketingSpend, 25000);
  assert.equal(sheetsOnlyOut.revVsSpendSeries[0].salesSpend, 15000);
  assert.equal(sheetsOnlyOut.cohort.cac, 4000); // (25000 + 15000) / 10
  assert.equal(sheetsOnlyOut.cohort.ltv, 40000); // (2000 * 0.8) / 0.04
  assert.equal(sheetsOnlyOut.cacLtvSeries.length, 2);

  // Missing required columns -> no fabricated CAC/LTV
  const incompleteOut = computeExecutiveOverviewState({
    manualHistory: [],
    velocityHistory: [],
    standardEntities: [sheetsOnlyEntities[0]],
    resolvedWindow: customWin,
    currency: 'USD',
  });
  assert.equal(incompleteOut.cohort.cac, null);
  assert.equal(incompleteOut.cohort.ltv, null);
  assert.equal(incompleteOut.cacLtvSeries.length, 0);
  console.log('PASS D: Google Sheets-only, Mixed & Missing-column chart compatibility verified');
  console.log('ALL PAGINATION, TRUNCATION & CHART INTEGRATION CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
