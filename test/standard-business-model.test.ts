import assert from 'node:assert/strict';
import {
  clearStandardModelMemoryForTest,
  deriveCanonicalMetricsFromEntities,
  getStandardModelSummary,
  listStandardEntities,
  mapSheetPreviewRowsToStandardEntities,
  mapZohoRecordsToStandardEntities,
  STANDARD_ENTITY_TYPES,
  upsertStandardEntities,
} from '../api/_lib/customer-handlers/standardBusinessModel.js';
import { mapZohoRecordToCommonModel } from '../api/_lib/customer-handlers/zohoCrmOAuth.js';

async function run() {
  console.log('=== PHASE 3 STANDARDISED BUSINESS DATA MODEL TEST SUITE ===');
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  clearStandardModelMemoryForTest();

  // 1. All 12 entity types are defined
  assert.equal(STANDARD_ENTITY_TYPES.length, 12);

  // 2. Upsert across multiple entity types with provenance + null preservation + deduplication
  const res1 = await upsertStandardEntities('tenant-1', [
    {
      entityType: 'companies',
      provider: 'manual',
      providerRecordId: 'comp-1',
      currency: 'usd',
      reportingPeriod: 'Q4 2026',
      payload: { name: 'Acme Corp', annualRevenue: '' }, // empty string -> null, NOT 0
    },
    {
      entityType: 'customers',
      provider: 'manual',
      providerRecordId: 'cust-1',
      currency: 'USD',
      reportingPeriod: 'Q4 2026',
      payload: { name: 'Acme Corp', arr: 120000 },
    },
    {
      entityType: 'customers',
      provider: 'manual',
      providerRecordId: 'cust-1', // duplicate in batch
      currency: 'USD',
      reportingPeriod: 'Q4 2026',
      payload: { name: 'Acme Corp', arr: 120000 },
    },
  ]);
  assert.equal(res1.upsertedCount, 2);
  assert.equal(res1.duplicateInBatchCount, 1);
  assert.equal(res1.invalidCount, 0);

  const companies = await listStandardEntities('tenant-1', 'companies');
  assert.equal(companies.length, 1);
  assert.equal(companies[0].currency, 'USD');
  assert.equal(companies[0].payload.annualRevenue, null); // never coerced to 0!
  console.log('PASS: Provenance, null preservation & batch deduplication');

  // 3. Zoho CRM StandardizedCrmRecord -> standard_business_entities
  const zohoDeal1 = mapZohoRecordToCommonModel('Deals', {
    id: 'z-deal-1',
    Amount: 50000,
    Currency: 'USD',
    Stage: 'Closed Won',
    Closing_Date: '2026-12-01',
  });
  const zohoDeal2 = mapZohoRecordToCommonModel('Deals', {
    id: 'z-deal-2',
    Stage: 'Qualification',
  });
  await upsertStandardEntities(
    'tenant-1',
    mapZohoRecordsToStandardEntities('Deals', [zohoDeal1, zohoDeal2], 'Q4 2026')
  );

  // 4. Google Sheets preview rows -> standard_business_entities
  await upsertStandardEntities(
    'tenant-1',
    mapSheetPreviewRowsToStandardEntities({
      spreadsheetId: 'sheet-abc',
      sheetTitle: 'Traffic',
      previewRows: [{ visitors: 12000, newLeads: 400 }],
      reportingPeriod: 'Q4 2026',
      currency: 'USD',
    })
  );

  // 5. Summary & derived canonical metrics strictly from non-null entity payloads
  const summary = await getStandardModelSummary('tenant-1');
  assert.equal(summary.totalRecords, 5);
  assert.equal(summary.countsByEntity.opportunities, 2);
  assert.equal(summary.countsByEntity.website_analytics, 1);
  assert.ok(summary.sources.includes('zoho_crm'));
  assert.ok(summary.sources.includes('google_sheets'));

  const derived = await deriveCanonicalMetricsFromEntities('tenant-1');
  assert.equal(derived.opportunities, 2);
  assert.equal(derived.pipelineValue, 50000); // only non-null deal counted
  assert.equal(derived.acv, 50000);
  assert.equal(derived.winRate, 100);
  assert.equal(derived.newCustomers, 1);
  console.log('PASS: Zoho + Google Sheets ingestion & derived canonical metrics');

  // 6. Tenant isolation
  const tenant2Summary = await getStandardModelSummary('tenant-2');
  assert.equal(tenant2Summary.totalRecords, 0);
  console.log('PASS: Tenant isolation enforced');

  console.log('ALL 6 PHASE 3 STANDARDISED BUSINESS MODEL CHECKS PASSED.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
