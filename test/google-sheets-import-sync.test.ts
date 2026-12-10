import assert from 'node:assert/strict';
import {
  clearGoogleSheetsSyncJobsForTest,
  getGoogleSheetsSyncJobById,
  listGoogleSheetsSyncHistory,
  recordGoogleSheetsSyncJob,
  suggestSheetColumnMappings,
  validateAndPrepareSheetImport,
} from '../api/_lib/customer-handlers/googleSheetsOAuth.js';

async function run() {
  console.log('=== PHASE 2A/2B GOOGLE SHEETS MAPPING & SYNC TEST SUITE ===');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  clearGoogleSheetsSyncJobsForTest();

  // 1. Column mapping suggestions + unmapped columns preserved
  const headers = ['Total Revenue', 'Ad Spend', 'Contract Value', 'Custom Notes', 'Region Code'];
  const sampleRows = [['$250,000', '40000', '25000', 'Enterprise cohort', 'NA']];
  const suggestions = suggestSheetColumnMappings(headers, sampleRows);
  assert.equal(suggestions[0].destinationKey, 'totalRevenue');
  assert.equal(suggestions[0].confidence, 'HIGH');
  assert.equal(suggestions[1].destinationKey, 'marketingSpend');
  assert.equal(suggestions[2].destinationKey, 'acv');
  assert.equal(suggestions[3].destinationKey, '__UNMAPPED__');
  assert.equal(suggestions[3].confidence, 'NONE');
  console.log('PASS: Column mapping suggestions & unmapped column preservation');

  // 2. Canonical metric mapping + empty values never converted to 0 + duplicate detection
  const validation = validateAndPrepareSheetImport({
    headers: ['Revenue', 'Win Rate', 'Custom Notes', 'Record Date', 'Currency'],
    rows: [
      ['150000', '30', 'Q4 row', '2026-12-01', 'USD'],
      ['150000', '30', 'Q4 row', '2026-12-01', 'USD'], // duplicate
      ['', '25', 'Missing rev row', '2026-12-02', 'USD'], // empty revenue must stay missing, not 0
    ],
    columnMappings: {
      Revenue: 'totalRevenue',
      'Win Rate': 'winRate',
      'Custom Notes': '__UNMAPPED__',
      'Record Date': 'record_date',
      Currency: 'currency',
    },
    reportingPeriod: 'Q4 2026',
  });
  assert.equal(validation.readyToConfirm, true);
  assert.equal(validation.recordsProcessed, 3);
  assert.equal(validation.recordsValid, 2);
  assert.equal(validation.duplicateCount, 1);
  assert.equal(validation.recordsSkipped, 1);
  assert.equal(validation.recordsFailed, 0);
  assert.deepEqual(validation.unmappedColumns, ['Custom Notes']);
  assert.equal(validation.mappedMetrics.totalRevenue, 150000); // preserved from row 1, NOT overwritten with 0!
  assert.equal(validation.mappedMetrics.winRate, 25);
  console.log('PASS: Empty values preserved, duplicates skipped, unmapped columns retained');

  // 3. Invalid data detection (bad date, unsupported currency, out-of-range %)
  const invalidValidation = validateAndPrepareSheetImport({
    headers: ['Win Rate', 'Record Date', 'Currency'],
    rows: [['180', 'not-a-date', 'XYZ']],
    columnMappings: {
      'Win Rate': 'winRate',
      'Record Date': 'record_date',
      Currency: 'currency',
    },
  });
  assert.equal(invalidValidation.readyToConfirm, false);
  assert.equal(invalidValidation.recordsFailed, 1);
  assert.ok(invalidValidation.rowIssues.length >= 3);
  console.log('PASS: Invalid data rows rejected with row-level issues');

  // 4. Sync history persistence, failed import, retry metadata, and tenant isolation
  const failedJob = await recordGoogleSheetsSyncJob({
    tenantId: 'tenant-alpha',
    spreadsheetId: 'sheet-123',
    spreadsheetName: 'Alpha Revenue',
    sheetTitle: 'Summary',
    range: 'A1:F25',
    status: 'FAILED',
    recordsProcessed: 10,
    recordsImported: 0,
    recordsSkipped: 0,
    recordsFailed: 10,
    errorMessage: 'Temporary upstream timeout',
    retryPayload: {
      spreadsheetId: 'sheet-123',
      spreadsheetName: 'Alpha Revenue',
      sheetTitle: 'Summary',
      range: 'A1:F25',
      columnMappings: { Revenue: 'totalRevenue' },
      reportingPeriod: 'Q4 2026',
      currency: 'USD',
    },
  });
  assert.equal(failedJob.canRetry, true);

  const successJob = await recordGoogleSheetsSyncJob({
    tenantId: 'tenant-alpha',
    spreadsheetId: 'sheet-123',
    spreadsheetName: 'Alpha Revenue',
    sheetTitle: 'Summary',
    range: 'A1:F25',
    status: 'SUCCESS',
    recordsProcessed: 10,
    recordsImported: 9,
    recordsSkipped: 1,
    recordsFailed: 0,
    unmappedColumns: ['Custom Notes'],
  });
  assert.equal(successJob.canRetry, false);

  const alphaHistory = await listGoogleSheetsSyncHistory('tenant-alpha');
  assert.equal(alphaHistory.length, 2);
  assert.equal(alphaHistory[0].status, 'SUCCESS');
  assert.equal(alphaHistory[1].status, 'FAILED');

  // Tenant isolation check
  const betaHistory = await listGoogleSheetsSyncHistory('tenant-beta');
  assert.equal(betaHistory.length, 0);
  const crossTenantJob = await getGoogleSheetsSyncJobById('tenant-beta', failedJob.id);
  assert.equal(crossTenantJob, null);
  console.log('PASS: Sync history persistence, retry eligibility & tenant isolation');

  console.log('ALL 4 PHASE 2A/2B GOOGLE SHEETS MAPPING & SYNC CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
